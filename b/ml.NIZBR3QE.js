import {
  dbBump,
  dbHero
} from "./c.QAXUBL3Y.js";
import {
  DS_ICON,
  IQ_ANS,
  IQ_RATE,
  dsAfter,
  dsNarrow,
  dsReduce,
  dsTabKeys,
  iqJ,
  iqSet,
  kitGuessGate,
  kitQuizGuess
} from "./c.RWPEW3MO.js";
import {
  explainError,
  pyIsReady,
  runPy
} from "./c.SFLOBNXF.js";
import "./c.RPUAZKBY.js";
import {
  ML_INTERVIEW
} from "./c.EXOTFOWW.js";
import {
  ML_DATA
} from "./c.BBJ457LQ.js";

// src/js/52-ml-0-engine.js
var ML = (() => {
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 1831565813 >>> 0;
      let t = a;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function gauss(r) {
    let u = 0;
    while (u === 0) u = r();
    const v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const add = (a, b) => a.map((x, i) => x + b[i]);
  const sub = (a, b) => a.map((x, i) => x - b[i]);
  const scale = (a, k) => a.map((x) => x * k);
  const norm = (a) => Math.sqrt(dot(a, a));
  const cosine = (a, b) => {
    const d = norm(a) * norm(b);
    return d ? dot(a, b) / d : 0;
  };
  const angleDeg = (a, b) => Math.acos(Math.max(-1, Math.min(1, cosine(a, b)))) * 180 / Math.PI;
  const transpose = (A) => A[0].map((_, j) => A.map((r) => r[j]));
  function matmul(A, B) {
    if (A[0].length !== B.length) throw new Error(`cannot multiply a ${A.length}×${A[0].length} matrix by a ${B.length}×${B[0].length} one: the inner sizes ${A[0].length} and ${B.length} differ`);
    return A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));
  }
  const matvec = (A, v) => A.map((r) => dot(r, v));
  const det2 = (M) => M[0][0] * M[1][1] - M[0][1] * M[1][0];
  const sum = (a) => a.reduce((s, x) => s + x, 0);
  const mean = (a) => sum(a) / a.length;
  function median(a) {
    const s = [...a].sort((x, y) => x - y), n = s.length;
    return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  }
  function variance(a, ddof = 0) {
    const m = mean(a);
    return sum(a.map((x) => (x - m) ** 2)) / (a.length - ddof);
  }
  const std = (a, ddof = 0) => Math.sqrt(variance(a, ddof));
  function erf(x) {
    const s = Math.sign(x), t = 1 / (1 + 0.3275911 * Math.abs(x));
    const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return s * y;
  }
  const normPdf = (x, mu = 0, sd = 1) => Math.exp(-((x - mu) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));
  const normCdf = (x, mu = 0, sd = 1) => 0.5 * (1 + erf((x - mu) / (sd * Math.SQRT2)));
  function normalSample(n, mu, sd, seed) {
    const r = rng(seed);
    return Array.from({ length: n }, () => mu + sd * gauss(r));
  }
  function histogram(a, lo, hi, bins) {
    const c = new Array(bins).fill(0), w = (hi - lo) / bins;
    a.forEach((x) => {
      c[Math.max(0, Math.min(bins - 1, Math.floor((x - lo) / w)))]++;
    });
    return c;
  }
  const EXPERIMENTS = {
    heads: { name: "a coin lands heads", p: 1 / 2, roll: (r) => r() < 0.5 ? "H" : "T", hit: (o) => o === "H" },
    six: { name: "a die shows 6", p: 1 / 6, roll: (r) => 1 + Math.floor(r() * 6), hit: (o) => o === 6 },
    seven: { name: "two dice add up to 7", p: 6 / 36, roll: (r) => {
      const a = 1 + Math.floor(r() * 6), b = 1 + Math.floor(r() * 6);
      return a + "+" + b;
    }, hit: (o) => {
      const [a, b] = o.split("+").map(Number);
      return a + b === 7;
    } }
  };
  function experiment(kind, n, seed) {
    const E = EXPERIMENTS[kind], r = rng(seed);
    let hits = 0;
    return Array.from({ length: n }, (_, i) => {
      const o = E.roll(r), h = E.hit(o);
      hits += h;
      return { o, h, freq: hits / (i + 1) };
    });
  }
  function bayesCounts(pop, prevalence, sensitivity, falsePos) {
    const ill = Math.round(pop * prevalence), well = pop - ill;
    const tp = Math.round(ill * sensitivity), fn = ill - tp, fp = Math.round(well * falsePos), tn = well - fp;
    return {
      pop,
      ill,
      well,
      tp,
      fn,
      fp,
      tn,
      pos: tp + fp,
      posterior: tp + fp ? tp / (tp + fp) : 0,
      formula: prevalence * sensitivity / (prevalence * sensitivity + (1 - prevalence) * falsePos)
    };
  }
  const FUNCS = {
    square: { name: "x²", tex: "x²", f: (x) => x * x, d: (x) => 2 * x, dtex: "2x", lo: -3, hi: 3 },
    cube: { name: "x³ − 3x", tex: "x³ − 3x", f: (x) => x ** 3 - 3 * x, d: (x) => 3 * x * x - 3, dtex: "3x² − 3", lo: -2.4, hi: 2.4 },
    sine: { name: "sin x", tex: "sin x", f: Math.sin, d: Math.cos, dtex: "cos x", lo: -3.2, hi: 3.2 }
  };
  const secant = (f, x, h) => (f(x + h) - f(x)) / h;
  const BOWL = { f: (x, y) => x * x + 2 * y * y + x * y - 2 * x, dx: (x, y) => 2 * x + y - 2, dy: (x, y) => 4 * y + x, tex: "x² + 2y² + xy − 2x", dxtex: "2x + y − 2", dytex: "4y + x" };
  const HILL = { f: (x, y) => Math.sin(x) * Math.cos(y) + 0.1 * (x * x + y * y), dx: (x, y) => Math.cos(x) * Math.cos(y) + 0.2 * x, dy: (x, y) => -Math.sin(x) * Math.sin(y) + 0.2 * y, tex: "sin x · cos y + 0.1(x² + y²)", dxtex: "cos x · cos y + 0.2x", dytex: "−sin x · sin y + 0.2y" };
  function descend2(S, x, y, rate, steps) {
    const path = [[x, y, S.f(x, y)]];
    for (let i = 0; i < steps; i++) {
      const gx = S.dx(x, y), gy = S.dy(x, y);
      x -= rate * gx;
      y -= rate * gy;
      path.push([x, y, S.f(x, y)]);
      if (!isFinite(x) || Math.abs(x) > 1e6) break;
    }
    return path;
  }
  const predictLine = (w, b, xs) => xs.map((x) => w * x + b);
  const mse = (y, p) => mean(y.map((v, i) => (v - p[i]) ** 2));
  const mae = (y, p) => mean(y.map((v, i) => Math.abs(v - p[i])));
  function lineGrad(xs, ys, w, b) {
    const n = xs.length;
    let gw = 0, gb = 0;
    xs.forEach((x, i) => {
      const e = w * x + b - ys[i];
      gw += 2 * e * x / n;
      gb += 2 * e / n;
    });
    return [gw, gb];
  }
  function fitLine(xs, ys, w, b, rate, steps) {
    const out = [];
    for (let i = 0; i <= steps; i++) {
      const p = predictLine(w, b, xs), loss = mse(ys, p), [gw, gb] = lineGrad(xs, ys, w, b);
      out.push({ i, w, b, loss, gw, gb });
      if (i === steps || !isFinite(loss) || loss > 1e12) break;
      w -= rate * gw;
      b -= rate * gb;
    }
    return out;
  }
  function leastSquares(xs, ys) {
    const mx = mean(xs), my = mean(ys);
    const sxx = sum(xs.map((x) => (x - mx) ** 2)), sxy = sum(xs.map((x, i) => (x - mx) * (ys[i] - my)));
    const w = sxy / sxx;
    return { w, b: my - w * mx };
  }
  function lineData(n, w, b, noise, seed, lo = 0, hi = 10) {
    const r = rng(seed);
    const xs = Array.from({ length: n }, (_, i) => +(lo + (hi - lo) * (i + 0.5) / n + (r() - 0.5) * (hi - lo) / n * 0.8).toFixed(2));
    return { xs, ys: xs.map((x) => +(w * x + b + noise * gauss(r)).toFixed(2)) };
  }
  const logLoss = (y, p) => mean(y.map((v, i) => {
    const q = Math.min(1 - 1e-15, Math.max(1e-15, p[i]));
    return -(v * Math.log(q) + (1 - v) * Math.log(1 - q));
  }));
  const huber = (y, p, d = 1) => mean(y.map((v, i) => {
    const a = Math.abs(v - p[i]);
    return a <= d ? 0.5 * a * a : d * (a - 0.5 * d);
  }));
  function shuffle(n, seed) {
    const r = rng(seed), a = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function split(n, testShare, seed) {
    const s = shuffle(n, seed), t = Math.round(n * testShare);
    return { test: s.slice(0, t).sort((a, b) => a - b), train: s.slice(t).sort((a, b) => a - b) };
  }
  const r2 = (v) => +v.toFixed(2);
  function blobs(centres, per, spread, seed) {
    const r = rng(seed), X = [], y = [];
    centres.forEach((c, k) => {
      for (let i = 0; i < per; i++) {
        X.push([r2(c[0] + spread * gauss(r)), r2(c[1] + spread * gauss(r))]);
        y.push(k);
      }
    });
    return { X, y };
  }
  function rings(per, seed) {
    const r = rng(seed), X = [], y = [];
    [1, 2.6].forEach((rad, k) => {
      for (let i = 0; i < per; i++) {
        const a = 2 * Math.PI * r(), d = rad + 0.3 * gauss(r);
        X.push([r2(d * Math.cos(a)), r2(d * Math.sin(a))]);
        y.push(k);
      }
    });
    return { X, y };
  }
  function moons(per, noise, seed) {
    const r = rng(seed), X = [], y = [];
    for (let k = 0; k < 2; k++) for (let i = 0; i < per; i++) {
      const t = Math.PI * r();
      const x = k ? 1 - Math.cos(t) : Math.cos(t), z = k ? 0.5 - Math.sin(t) : Math.sin(t);
      X.push([r2(x + noise * gauss(r)), r2(z + noise * gauss(r))]);
      y.push(k);
    }
    return { X, y };
  }
  function corr(a, b) {
    const ma = mean(a), mb = mean(b);
    let sab = 0, saa = 0, sbb = 0;
    a.forEach((x, i) => {
      sab += (x - ma) * (b[i] - mb);
      saa += (x - ma) ** 2;
      sbb += (b[i] - mb) ** 2;
    });
    return sab / Math.sqrt(saa * sbb);
  }
  function solve(A, b) {
    const n = b.length, M = A.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      if (Math.abs(M[c][c]) < 1e-300) throw new Error("singular system");
      for (let r = c + 1; r < n; r++) {
        const f = M[r][c] / M[c][c];
        for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
      }
    }
    const x = new Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) {
      let s = M[r][n];
      for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k];
      x[r] = s / M[r][r];
    }
    return x;
  }
  function linearFit(X, y, lam = 0) {
    const n = X.length, A = X.map((r) => [1, ...r]), d = A[0].length;
    const G = Array.from({ length: d }, (_, i) => Array.from({ length: d }, (_2, j) => sum(A.map((r) => r[i] * r[j])) + (i === j && i > 0 ? n * lam : 0)));
    const c = solve(G, Array.from({ length: d }, (_, i) => sum(A.map((r, k) => r[i] * y[k]))));
    return { b: c[0], w: c.slice(1) };
  }
  const linearPredict = (m, X) => X.map((r) => dot(m.w, r) + m.b);
  const powers = (x, deg) => Array.from({ length: deg }, (_, i) => x ** (i + 1));
  const polyFit = (xs, ys, deg, lam = 0) => deg ? linearFit(xs.map((x) => powers(x, deg)), ys, lam) : { b: mean(ys), w: [] };
  const polyAt = (m, x) => m.b + dot(m.w, powers(x, m.w.length));
  function linearGD(X, y, w, b, rate, steps) {
    const n = X.length, out = [];
    w = w.slice();
    for (let i = 0; i <= steps; i++) {
      const e = X.map((r, k) => dot(w, r) + b - y[k]), loss = mean(e.map((v) => v * v));
      const gw = w.map((_, j) => 2 * sum(e.map((v, k) => v * X[k][j])) / n), gb = 2 * mean(e);
      out.push({ i, w: w.slice(), b, loss, gw, gb });
      if (i === steps || !isFinite(loss) || loss > 1e12) break;
      w = w.map((v, j) => v - rate * gw[j]);
      b -= rate * gb;
    }
    return out;
  }
  function lineSGD(xs, ys, w, b, rate, epochs, batch, seed) {
    const n = xs.length, out = [{ u: 0, epoch: 0, w, b, loss: mse(ys, predictLine(w, b, xs)) }];
    for (let e = 0; e < epochs; e++) {
      const ord = shuffle(n, seed * 1e3 + e);
      for (let s = 0; s < n; s += batch) {
        const idx = ord.slice(s, s + batch);
        const [gw, gb] = lineGrad(idx.map((i) => xs[i]), idx.map((i) => ys[i]), w, b);
        w -= rate * gw;
        b -= rate * gb;
        out.push({ u: out.length, epoch: e + 1, w, b, loss: mse(ys, predictLine(w, b, xs)), batch: idx });
      }
    }
    return out;
  }
  function standardize(X) {
    const cols = transpose(X), mu = cols.map((c) => mean(c)), sd = cols.map((c) => std(c));
    return { mu, sd, Z: X.map((r) => r.map((v, j) => (v - mu[j]) / sd[j])) };
  }
  const sigmoid = (z) => 1 / (1 + Math.exp(-z));
  function logisticGD(X, y, w, b, rate, steps) {
    const n = X.length, out = [];
    w = w.slice();
    for (let i = 0; i <= steps; i++) {
      const p = X.map((r) => sigmoid(dot(w, r) + b)), e = p.map((v, k) => v - y[k]);
      const gw = w.map((_, j) => sum(e.map((v, k) => v * X[k][j])) / n), gb = mean(e);
      out.push({ i, w: w.slice(), b, loss: logLoss(y, p), acc: mean(p.map((v, k) => +(v >= 0.5 === (y[k] === 1)))), gw, gb });
      if (i === steps) break;
      w = w.map((v, j) => v - rate * gw[j]);
      b -= rate * gb;
    }
    return out;
  }
  const sqDist = (a, b) => a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0);
  function knn(X, y, q, k) {
    const nb = X.map((r, i) => ({ i, d: Math.sqrt(sqDist(r, q)) })).sort((a, b) => a.d - b.d || a.i - b.i).slice(0, k);
    const votes = {};
    nb.forEach((o) => {
      votes[y[o.i]] = (votes[y[o.i]] || 0) + 1;
    });
    const top = Math.max(...Object.values(votes));
    const label = y[nb.find((o) => votes[y[o.i]] === top).i];
    return { label, nbrs: nb, votes };
  }
  function kmeans(X, k, seed, maxIter = 20) {
    let C = shuffle(X.length, seed).slice(0, k).map((i) => X[i].slice());
    const out = [];
    let prev = null;
    for (let it = 0; it < maxIter; it++) {
      const a = X.map((p) => {
        let best = 0;
        C.forEach((c, j) => {
          if (sqDist(p, c) < sqDist(p, C[best])) best = j;
        });
        return best;
      });
      const inertia = sum(X.map((p, i) => sqDist(p, C[a[i]])));
      out.push({ it, kind: "assign", C: C.map((c) => c.slice()), a, inertia });
      if (prev && prev.every((v, i) => v === a[i])) break;
      prev = a;
      C = C.map((c, j) => {
        const m = X.filter((_, i) => a[i] === j);
        return m.length ? [mean(m.map((p) => p[0])), mean(m.map((p) => p[1]))] : c;
      });
      out.push({ it, kind: "move", C: C.map((c) => c.slice()), a, inertia: sum(X.map((p, i) => sqDist(p, C[a[i]]))) });
    }
    return out;
  }
  const accuracy = (y, p) => mean(y.map((v, i) => +(v === p[i])));
  return {
    rng,
    gauss,
    dot,
    add,
    sub,
    scale,
    norm,
    cosine,
    angleDeg,
    transpose,
    matmul,
    matvec,
    det2,
    sum,
    mean,
    median,
    variance,
    std,
    erf,
    normPdf,
    normCdf,
    normalSample,
    histogram,
    EXPERIMENTS,
    experiment,
    bayesCounts,
    FUNCS,
    secant,
    BOWL,
    HILL,
    descend2,
    predictLine,
    mse,
    mae,
    lineGrad,
    fitLine,
    leastSquares,
    lineData,
    logLoss,
    huber,
    shuffle,
    split,
    blobs,
    rings,
    moons,
    corr,
    solve,
    linearFit,
    linearPredict,
    powers,
    polyFit,
    polyAt,
    linearGD,
    lineSGD,
    standardize,
    sigmoid,
    logisticGD,
    sqDist,
    knn,
    kmeans,
    accuracy
  };
})();

// src/js/52-ml-0b-algo.js
(function(M) {
  const { sum, mean, dot, sqDist, rng, shuffle, transpose } = M;
  const argmax = (a) => a.reduce((b, v, i) => v > a[b] ? i : b, 0);
  const classes = (y) => Math.max(...y) + 1;
  function nbFit(X, y) {
    const K = classes(y), d = X[0].length, n = X.length;
    const eps = 1e-9 * Math.max(...transpose(X).map((c) => M.variance(c)));
    const cls = Array.from({ length: K }, (_, k) => {
      const R = X.filter((_2, i) => y[i] === k);
      const cols = transpose(R);
      return { k, n: R.length, prior: R.length / n, mu: cols.map((c) => mean(c)), v: cols.map((c) => M.variance(c) + eps) };
    });
    return { K, d, cls };
  }
  function nbScores(m, x) {
    return m.cls.map((c) => Math.log(c.prior) + sum(x.map((v, j) => -0.5 * Math.log(2 * Math.PI * c.v[j]) - (v - c.mu[j]) ** 2 / (2 * c.v[j]))));
  }
  function nbProba(m, x) {
    const s = nbScores(m, x), top = Math.max(...s), e = s.map((v) => Math.exp(v - top)), z = sum(e);
    return e.map((v) => v / z);
  }
  const nbPredict = (m, x) => argmax(nbScores(m, x));
  const gini = (c) => {
    const n = sum(c);
    return n ? 1 - sum(c.map((v) => (v / n) ** 2)) : 0;
  };
  const entropy = (c) => {
    const n = sum(c);
    return n ? -sum(c.filter((v) => v).map((v) => v / n * Math.log2(v / n))) : 0;
  };
  const counts = (y, idx, K) => {
    const c = new Array(K).fill(0);
    idx.forEach((i) => c[y[i]]++);
    return c;
  };
  function cuts(X, y, idx, f, K, crit) {
    const I = crit === "entropy" ? entropy : gini, s = idx.slice().sort((a, b) => X[a][f] - X[b][f] || a - b), n = s.length, L = new Array(K).fill(0), R = counts(y, s, K), out = [];
    for (let i = 0; i < n - 1; i++) {
      L[y[s[i]]]++;
      R[y[s[i]]]--;
      const a = X[s[i]][f], b = X[s[i + 1]][f];
      if (a === b) continue;
      out.push({ f, t: (a + b) / 2, nl: i + 1, nr: n - i - 1, il: I(L), ir: I(R), w: ((i + 1) * I(L) + (n - i - 1) * I(R)) / n, L: L.slice(), R: R.slice() });
    }
    return out;
  }
  function treeFit(X, y, o = {}) {
    const K = o.K || classes(y), crit = o.crit || "gini", I = crit === "entropy" ? entropy : gini, maxD = o.depth == null ? 99 : o.depth, minLeaf = o.minLeaf || 1;
    const nodes = [], queue = [{ idx: X.map((_, i) => i), depth: 0, box: o.box || null }];
    while (queue.length) {
      const nd = queue.shift();
      nd.id = nodes.length;
      nodes.push(nd);
      nd.c = counts(y, nd.idx, K);
      nd.imp = I(nd.c);
      nd.label = argmax(nd.c);
      if (nd.imp === 0 || nd.depth >= maxD || nd.idx.length < 2 * minLeaf) continue;
      let best = null;
      for (let f = 0; f < X[0].length; f++) for (const c of cuts(X, y, nd.idx, f, K, crit)) {
        if (c.nl < minLeaf || c.nr < minLeaf) continue;
        if (!best || c.w < best.w - 1e-12) best = c;
      }
      if (!best || best.w >= nd.imp - 1e-12) continue;
      nd.f = best.f;
      nd.t = best.t;
      nd.gain = nd.imp - best.w;
      const l = { idx: nd.idx.filter((i) => X[i][best.f] <= best.t), depth: nd.depth + 1, parent: nd.id, side: "l" }, r = { idx: nd.idx.filter((i) => X[i][best.f] > best.t), depth: nd.depth + 1, parent: nd.id, side: "r" };
      nd.kids = [l, r];
      queue.push(l, r);
    }
    nodes.forEach((nd) => {
      if (nd.kids) {
        nd.l = nd.kids[0].id;
        nd.r = nd.kids[1].id;
        delete nd.kids;
      }
    });
    return { nodes, K, crit };
  }
  function treeLeaf(T, x, upTo = Infinity) {
    let nd = T.nodes[0];
    while (nd.f != null && nd.id < upTo) {
      nd = T.nodes[x[nd.f] <= nd.t ? nd.l : nd.r];
    }
    return nd;
  }
  const treePredict = (T, x, upTo) => treeLeaf(T, x, upTo).label;
  const treeSplits = (T) => T.nodes.filter((nd) => nd.f != null).length;
  function regTreeFit(X, y, depth) {
    const nodes = [], queue = [{ idx: X.map((_, i) => i), depth: 0 }];
    while (queue.length) {
      const nd = queue.shift();
      nd.id = nodes.length;
      nodes.push(nd);
      const v = nd.idx.map((i) => y[i]);
      nd.value = mean(v);
      if (nd.depth >= depth || nd.idx.length < 2) continue;
      let best = null;
      for (let f = 0; f < X[0].length; f++) {
        const s = nd.idx.slice().sort((a, b) => X[a][f] - X[b][f] || a - b), n = s.length, tot = sum(s.map((i) => y[i]));
        let sl = 0;
        for (let i = 0; i < n - 1; i++) {
          sl += y[s[i]];
          const a = X[s[i]][f], b = X[s[i + 1]][f];
          if (a === b) continue;
          const nl = i + 1, nr = n - nl, ml2 = sl / nl, mr = (tot - sl) / nr, gain = nl * nr / n * (ml2 - mr) ** 2;
          if (!best || gain > best.gain + 1e-12) best = { f, t: (a + b) / 2, gain };
        }
      }
      if (!best || best.gain <= 1e-12) continue;
      nd.f = best.f;
      nd.t = best.t;
      const l = { idx: nd.idx.filter((i) => X[i][best.f] <= best.t), depth: nd.depth + 1 }, r = { idx: nd.idx.filter((i) => X[i][best.f] > best.t), depth: nd.depth + 1 };
      nd.kids = [l, r];
      queue.push(l, r);
    }
    nodes.forEach((nd) => {
      if (nd.kids) {
        nd.l = nd.kids[0].id;
        nd.r = nd.kids[1].id;
        delete nd.kids;
      }
    });
    return { nodes };
  }
  const regTreeAt = (T, x) => {
    let nd = T.nodes[0];
    while (nd.f != null) nd = T.nodes[x[nd.f] <= nd.t ? nd.l : nd.r];
    return nd.value;
  };
  function boost(X, y, rounds, rate, depth) {
    const base = mean(y), F = y.map(() => base), trees = [], hist = [{ m: 0, F: F.slice(), loss: M.mse(y, F) }];
    for (let m = 1; m <= rounds; m++) {
      const r = y.map((v, i) => v - F[i]), T = regTreeFit(X, r, depth);
      trees.push(T);
      X.forEach((x, i) => {
        F[i] += rate * regTreeAt(T, x);
      });
      hist.push({ m, F: F.slice(), loss: M.mse(y, F), r });
    }
    return { base, rate, trees, hist, at: (x, upto = trees.length) => base + rate * sum(trees.slice(0, upto).map((T) => regTreeAt(T, x))) };
  }
  function forestFit(X, y, nTrees, depth, seed) {
    const K = classes(y), r = rng(seed), trees = [];
    for (let t = 0; t < nTrees; t++) {
      const pick = X.map(() => Math.floor(r() * X.length)), Xs = pick.map((i) => X[i]), ys = pick.map((i) => y[i]);
      trees.push({ pick, T: treeFit(Xs, ys, { depth, K }) });
    }
    return { K, trees };
  }
  function forestVotes(F, x, upto = F.trees.length) {
    const v = new Array(F.K).fill(0);
    F.trees.slice(0, upto).forEach((t) => v[treePredict(t.T, x)]++);
    return v;
  }
  const forestPredict = (F, x, upto) => argmax(forestVotes(F, x, upto));
  const KERNELS = { linear: () => (a, b) => dot(a, b), rbf: (g) => (a, b) => Math.exp(-g * sqDist(a, b)) };
  function svmFit(X, y01, C, kernel = "linear", gamma = 1, tol = 1e-6, maxIter = 1e5) {
    const y = y01.map((v) => v ? 1 : -1), n = X.length, k = KERNELS[kernel](gamma), Kx = X.map((a2) => X.map((b2) => k(a2, b2)));
    const a = new Array(n).fill(0), G = new Array(n).fill(-1), snaps = [];
    const up = (i) => y[i] > 0 && a[i] < C || y[i] < 0 && a[i] > 0, low = (i) => y[i] > 0 && a[i] > 0 || y[i] < 0 && a[i] < C;
    let it = 0;
    for (; it < maxIter; it++) {
      let i = -1, gmax = -Infinity, gmin = Infinity, j = -1;
      for (let t = 0; t < n; t++) {
        const v = -y[t] * G[t];
        if (up(t) && v > gmax) {
          gmax = v;
          i = t;
        }
      }
      for (let t = 0; t < n; t++) {
        const v = -y[t] * G[t];
        if (low(t) && v < gmin) {
          gmin = v;
          j = t;
        }
      }
      if (i < 0 || j < 0 || gmax - gmin < tol) break;
      const eta = Math.max(Kx[i][i] + Kx[j][j] - 2 * Kx[i][j], 1e-12), step = (gmax - gmin) / eta;
      let di = y[i] * step, dj = -y[j] * step;
      const lim = (v, d) => d > 0 ? (C - v) / d : d < 0 ? -v / d : Infinity, s = Math.min(1, lim(a[i], di), lim(a[j], dj));
      di *= s;
      dj *= s;
      a[i] += di;
      a[j] += dj;
      for (let t = 0; t < n; t++) G[t] += y[t] * (y[i] * Kx[t][i] * di + y[j] * Kx[t][j] * dj);
      if (kernel === "linear" && (it < 8 || it % 4 === 0)) snaps.push({ it, a: a.slice() });
    }
    const free = a.map((v, i) => v > 1e-9 && v < C - 1e-9 ? i : -1).filter((i) => i >= 0);
    let b;
    if (free.length) b = -mean(free.map((i) => y[i] * G[i]));
    else {
      let ub = Infinity, lb = -Infinity;
      a.forEach((_, i) => {
        const v = -y[i] * G[i];
        if (up(i)) ub = Math.min(ub, -v);
        if (low(i)) lb = Math.max(lb, -v);
      });
      b = -(ub + lb) / 2;
    }
    const sv = a.map((v, i) => v > 1e-9 ? i : -1).filter((i) => i >= 0);
    const f = (x) => sum(sv.map((i) => a[i] * y[i] * k(X[i], x))) + b;
    const w = kernel === "linear" ? X[0].map((_, d) => sum(X.map((x, i) => a[i] * y[i] * x[d]))) : null;
    return { a, b, sv, f, w, iters: it, snaps, y, kernel, gamma, C };
  }
  function kmeansBest(X, k, starts, seed) {
    let best = null;
    for (let s = 0; s < starts; s++) {
      const H = M.kmeans(X, k, seed * 100 + s), h = H[H.length - 1];
      if (!best || h.inertia < best.end.inertia - 1e-12) best = { H, end: h, start: seed * 100 + s };
    }
    return best;
  }
  function agglomerate(X, link) {
    const D = X.map((a) => X.map((b) => Math.sqrt(sqDist(a, b)))), groups = X.map((_, i) => ({ id: i, pts: [i] })), merges = [];
    const gd = (A, B) => {
      const ds = [];
      A.pts.forEach((i) => B.pts.forEach((j) => ds.push(D[i][j])));
      return link === "single" ? Math.min(...ds) : link === "complete" ? Math.max(...ds) : mean(ds);
    };
    let next = X.length;
    while (groups.length > 1) {
      let bi = 0, bj = 1, bd = Infinity;
      for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
        const d = gd(groups[i], groups[j]);
        if (d < bd - 1e-12) {
          bd = d;
          bi = i;
          bj = j;
        }
      }
      const A = groups[bi], B = groups[bj], C = { id: next++, pts: A.pts.concat(B.pts) };
      merges.push({ a: A.id, b: B.id, d: bd, size: C.pts.length, pts: C.pts.slice() });
      groups.splice(bj, 1);
      groups.splice(bi, 1, C);
    }
    return merges;
  }
  function cutTree(n, merges, k) {
    const lab = Array.from({ length: n }, (_, i) => i);
    merges.slice(0, n - k).forEach((m) => {
      const keep = Math.min(...m.pts.map((i) => lab[i]));
      m.pts.forEach((i) => lab[i] = keep);
    });
    const ids = [...new Set(lab)].sort((a, b) => a - b);
    return lab.map((v) => ids.indexOf(v));
  }
  function dbscan(X, eps, minPts) {
    const n = X.length, nb = X.map((a) => X.map((b, j) => sqDist(a, b) <= eps * eps ? j : -1).filter((j) => j >= 0)), core = nb.map((v) => v.length >= minPts), lab = new Array(n).fill(-1), order = [];
    let c = 0;
    for (let i = 0; i < n; i++) {
      if (lab[i] !== -1 || !core[i]) continue;
      const stack = [i];
      lab[i] = c;
      order.push(i);
      while (stack.length) {
        const p = stack.pop();
        if (!core[p]) continue;
        nb[p].forEach((q) => {
          if (lab[q] === -1) {
            lab[q] = c;
            order.push(q);
            stack.push(q);
          }
        });
      }
      c++;
    }
    return { lab, core, clusters: c, order, nb };
  }
  function symEigen(A) {
    const n = A.length, S = A.map((r) => r.slice()), V = A.map((_, i) => A.map((_2, j) => +(i === j)));
    for (let sweep = 0; sweep < 100; sweep++) {
      let off = 0;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += S[i][j] ** 2;
      if (off < 1e-30) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
        if (Math.abs(S[p][q]) < 1e-300) continue;
        const th = (S[q][q] - S[p][p]) / (2 * S[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) {
          const a = S[k][p], b = S[k][q];
          S[k][p] = c * a - s * b;
          S[k][q] = s * a + c * b;
        }
        for (let k = 0; k < n; k++) {
          const a = S[p][k], b = S[q][k];
          S[p][k] = c * a - s * b;
          S[q][k] = s * a + c * b;
        }
        for (let k = 0; k < n; k++) {
          const a = V[k][p], b = V[k][q];
          V[k][p] = c * a - s * b;
          V[k][q] = s * a + c * b;
        }
      }
    }
    return S.map((r, i) => ({ value: r[i], vec: V.map((row) => row[i]) })).sort((a, b) => b.value - a.value);
  }
  function pca(X) {
    const n = X.length, mu = transpose(X).map((c) => mean(c)), Z = X.map((r) => r.map((v, j) => v - mu[j]));
    const C = mu.map((_, i) => mu.map((_2, j) => sum(Z.map((r) => r[i] * r[j])) / (n - 1))), E = symEigen(C);
    E.forEach((e) => {
      const big = e.vec.reduce((b, v, i) => Math.abs(v) > Math.abs(e.vec[b]) ? i : b, 0);
      if (e.vec[big] < 0) e.vec = e.vec.map((v) => -v);
    });
    const tot = sum(E.map((e) => e.value));
    return { mu, Z, comps: E.map((e) => e.vec), vars: E.map((e) => e.value), share: E.map((e) => e.value / tot), project: (r, k) => E.slice(0, k).map((e) => dot(e.vec, r.map((v, j) => v - mu[j]))) };
  }
  function lasso(X, y, alpha, tol = 1e-12, maxSweeps = 1e5) {
    const n = X.length, d = X[0].length, mx = transpose(X).map((c) => mean(c)), my = mean(y), Z = X.map((r) => r.map((v, j) => v - mx[j])), t = y.map((v) => v - my);
    const sq = Array.from({ length: d }, (_, j) => sum(Z.map((r) => r[j] * r[j]))), w = new Array(d).fill(0), res = t.slice();
    let sweeps = 0;
    for (; sweeps < maxSweeps; sweeps++) {
      let change = 0;
      for (let j = 0; j < d; j++) {
        if (!sq[j]) continue;
        const old = w[j];
        const rho = sum(Z.map((r, i) => r[j] * (res[i] + r[j] * old)));
        const nw = Math.sign(rho) * Math.max(Math.abs(rho) - n * alpha, 0) / sq[j];
        if (nw !== old) {
          Z.forEach((r, i) => res[i] -= r[j] * (nw - old));
          w[j] = nw;
          change = Math.max(change, Math.abs(nw - old));
        }
      }
      if (change < tol) break;
    }
    return { w, b: my - dot(w, mx), sweeps };
  }
  function gaussFit(X) {
    const n = X.length, mu = transpose(X).map((c) => mean(c)), Z = X.map((r) => r.map((v, j) => v - mu[j])), C = mu.map((_, i) => mu.map((_2, j) => sum(Z.map((r) => r[i] * r[j])) / (n - 1)));
    const det = M.det2(C), inv = [[C[1][1] / det, -C[0][1] / det], [-C[1][0] / det, C[0][0] / det]];
    return { mu, C, inv, dist: (x) => {
      const z = x.map((v, j) => v - mu[j]);
      return Math.sqrt(dot(z, M.matvec(inv, z)));
    } };
  }
  function als(R, k, lam, rounds, seed) {
    const nu = R.length, ni = R[0].length, r = rng(seed), U = Array.from({ length: nu }, () => Array.from({ length: k }, () => +(r() * 0.5 + 0.1).toFixed(3))), V = Array.from({ length: ni }, () => Array.from({ length: k }, () => +(r() * 0.5 + 0.1).toFixed(3)));
    const U0 = U.map((x) => x.slice()), V0 = V.map((x) => x.slice());
    const err = () => {
      let s = 0, c = 0;
      R.forEach((row, u) => row.forEach((v, i) => {
        if (v != null) {
          s += (v - dot(U[u], V[i])) ** 2;
          c++;
        }
      }));
      return Math.sqrt(s / c);
    };
    const solveFor = (A, b) => M.solve(A.map((row, i) => row.map((v, j) => v + (i === j ? lam : 0))), b);
    const hist = [{ round: 0, rmse: err(), U: U.map((x) => x.slice()), V: V.map((x) => x.slice()) }];
    for (let t = 1; t <= rounds; t++) {
      for (let u = 0; u < nu; u++) {
        const items = R[u].map((v, i) => v != null ? i : -1).filter((i) => i >= 0);
        if (!items.length) continue;
        U[u] = solveFor(Array.from({ length: k }, (_, a) => Array.from({ length: k }, (_2, b) => sum(items.map((i) => V[i][a] * V[i][b])))), Array.from({ length: k }, (_, a) => sum(items.map((i) => V[i][a] * R[u][i]))));
      }
      for (let i = 0; i < ni; i++) {
        const users = R.map((row, u) => row[i] != null ? u : -1).filter((u) => u >= 0);
        if (!users.length) continue;
        V[i] = solveFor(Array.from({ length: k }, (_, a) => Array.from({ length: k }, (_2, b) => sum(users.map((u) => U[u][a] * U[u][b])))), Array.from({ length: k }, (_, a) => sum(users.map((u) => U[u][a] * R[u][i]))));
      }
      hist.push({ round: t, rmse: err(), U: U.map((x) => x.slice()), V: V.map((x) => x.slice()) });
    }
    return { U, V, U0, V0, hist, predict: (u, i) => dot(U[u], V[i]) };
  }
  Object.assign(M, {
    argmax,
    nbFit,
    nbScores,
    nbProba,
    nbPredict,
    gini,
    entropy,
    cuts,
    treeFit,
    treeLeaf,
    treePredict,
    treeSplits,
    regTreeFit,
    regTreeAt,
    boost,
    forestFit,
    forestVotes,
    forestPredict,
    svmFit,
    kmeansBest,
    agglomerate,
    cutTree,
    dbscan,
    symEigen,
    pca,
    lasso,
    gaussFit,
    als
  });
})(ML);

// src/js/52-ml-0c-eval.js
(function(M) {
  const { sum, mean, rng, shuffle } = M;
  function confusion(y, pred) {
    const c = { tp: 0, fp: 0, tn: 0, fn: 0 };
    y.forEach((v, i) => {
      const p = pred[i];
      if (v && p) c.tp++;
      else if (!v && p) c.fp++;
      else if (!v && !p) c.tn++;
      else c.fn++;
    });
    return c;
  }
  function rates(c) {
    const n = c.tp + c.fp + c.tn + c.fn, prec = c.tp + c.fp ? c.tp / (c.tp + c.fp) : 0, rec = c.tp + c.fn ? c.tp / (c.tp + c.fn) : 0;
    return { acc: (c.tp + c.tn) / n, prec, rec, f1: prec + rec ? 2 * prec * rec / (prec + rec) : 0, spec: c.tn + c.fp ? c.tn / (c.tn + c.fp) : 0, fpr: c.tn + c.fp ? c.fp / (c.tn + c.fp) : 0 };
  }
  const threshold = (s, t) => s.map((v) => +(v >= t));
  function roc(y, s) {
    const P = sum(y), N = y.length - P, o = s.map((v, i) => i).sort((a, b) => s[b] - s[a]);
    const fpr = [0], tpr = [0], thr = [Infinity];
    let tp = 0, fp = 0;
    o.forEach((i, k) => {
      if (y[i]) tp++;
      else fp++;
      if (k === o.length - 1 || s[o[k + 1]] !== s[i]) {
        fpr.push(fp / N);
        tpr.push(tp / P);
        thr.push(s[i]);
      }
    });
    return { fpr, tpr, thr };
  }
  const trapz = (x, y) => x.reduce((a, _, i) => i ? a + (x[i] - x[i - 1]) * (y[i] + y[i - 1]) / 2 : 0, 0);
  const rocAuc = (y, s) => {
    const R = roc(y, s);
    return trapz(R.fpr, R.tpr);
  };
  function prc(y, s) {
    const R = roc(y, s), P = sum(y), N = y.length - P, prec = [], rec = [];
    R.thr.forEach((t, i) => {
      if (!i) return;
      const tp = R.tpr[i] * P, fp = R.fpr[i] * N;
      prec.push(tp / (tp + fp));
      rec.push(R.tpr[i]);
    });
    return { prec, rec, thr: R.thr.slice(1) };
  }
  function averagePrecision(y, s) {
    const C = prc(y, s);
    let ap = 0, prev = 0;
    C.rec.forEach((r, i) => {
      ap += (r - prev) * C.prec[i];
      prev = r;
    });
    return ap;
  }
  const rmse = (y, p) => Math.sqrt(M.mse(y, p));
  function r2(y, p) {
    const m = mean(y), tot = sum(y.map((v) => (v - m) ** 2));
    return 1 - sum(y.map((v, i) => (v - p[i]) ** 2)) / tot;
  }
  function kfold(n, k, seed) {
    const s = seed == null ? [...Array(n).keys()] : shuffle(n, seed), out = [];
    let at = 0;
    for (let f = 0; f < k; f++) {
      const size = Math.floor(n / k) + (f < n % k ? 1 : 0), test = s.slice(at, at + size).sort((a, b) => a - b);
      at += size;
      const inTest = new Set(test);
      out.push({ test, train: [...Array(n).keys()].filter((i) => !inTest.has(i)) });
    }
    return out;
  }
  function crossVal(n, k, seed, fitScore) {
    const folds = kfold(n, k, seed), scores = folds.map((f) => fitScore(f.train, f.test));
    return { folds, scores, mean: mean(scores), sd: M.std(scores) };
  }
  function centroidFit(X, y) {
    const K = Math.max(...y) + 1;
    return Array.from({ length: K }, (_, c) => {
      const R = X.filter((_2, i) => y[i] === c);
      return R[0].map((_2, j) => mean(R.map((r) => r[j])));
    });
  }
  const centroidPredict = (C, x) => C.reduce((b, c, k) => M.sqDist(x, c) < M.sqDist(x, C[b]) ? k : b, 0);
  function topFeatures(X, y, m) {
    const cols = X[0].length, score = Array.from({ length: cols }, (_, j) => Math.abs(M.corr(X.map((r) => r[j]), y)));
    return score.map((v, j) => j).sort((a, b) => score[b] - score[a] || a - b).slice(0, m).sort((a, b) => a - b);
  }
  function noiseData(n, d, seed) {
    const r = rng(seed);
    return { X: Array.from({ length: n }, () => Array.from({ length: d }, () => +M.gauss(r).toFixed(4))), y: Array.from({ length: n }, (_, i) => i % 2) };
  }
  Object.assign(M, { confusion, rates, threshold, roc, trapz, rocAuc, prc, averagePrecision, rmse, r2, kfold, crossVal, centroidFit, centroidPredict, topFeatures, noiseData });
})(ML);

// src/js/52-ml-0d-deep.js
(function(M) {
  const { rng, gauss } = M;
  const ACT = {
    sigmoid: { f: (z) => 1 / (1 + Math.exp(-z)), d: (z) => {
      const s = 1 / (1 + Math.exp(-z));
      return s * (1 - s);
    } },
    tanh: { f: (z) => Math.tanh(z), d: (z) => {
      const t = Math.tanh(z);
      return 1 - t * t;
    } },
    relu: { f: (z) => z > 0 ? z : 0, d: (z) => z > 0 ? 1 : 0 },
    leaky: { f: (z) => z > 0 ? z : 0.01 * z, d: (z) => z > 0 ? 1 : 0.01 },
    linear: { f: (z) => z, d: () => 1 }
  };
  function mlpInit(sizes, o = {}) {
    const r = rng(o.seed || 1), act = o.act || "tanh", init = o.init || (act === "relu" ? "he" : "xavier"), L = [];
    for (let l = 1; l < sizes.length; l++) {
      const n = sizes[l - 1], m = sizes[l], sd = init === "he" ? Math.sqrt(2 / n) : init === "small" ? 0.01 : init === "large" ? 1.5 : Math.sqrt(1 / n);
      const hidden = l < sizes.length - 1;
      L.push({
        W: Array.from({ length: m }, () => Array.from({ length: n }, () => sd * gauss(r))),
        b: new Array(m).fill(0),
        act: hidden ? act : o.out || "sigmoid",
        bn: !!(o.bn && hidden),
        g: new Array(m).fill(1),
        be: new Array(m).fill(0),
        rm: new Array(m).fill(0),
        rv: new Array(m).fill(1)
      });
    }
    return { sizes, L };
  }
  const clone = (net) => JSON.parse(JSON.stringify(net));
  function mlpForward(net, X, o = {}) {
    let A = X.map((r) => r.slice());
    const cache = [];
    net.L.forEach((Ly, l) => {
      const m = Ly.W.length, Z = A.map((a) => {
        const z = new Array(m);
        for (let j = 0; j < m; j++) {
          const w = Ly.W[j];
          let t = Ly.b[j];
          for (let i = 0; i < w.length; i++) t += w[i] * a[i];
          z[j] = t;
        }
        return z;
      });
      let H = Z, bnc = null;
      if (Ly.bn) {
        const m2 = Z.length, mu = Ly.b.map((_, j) => o.train ? Z.reduce((s, z) => s + z[j], 0) / m2 : Ly.rm[j]), va = Ly.b.map((_, j) => o.train ? Z.reduce((s, z) => s + (z[j] - mu[j]) ** 2, 0) / m2 : Ly.rv[j]);
        const Zh = Z.map((z) => z.map((v, j) => (v - mu[j]) / Math.sqrt(va[j] + 1e-5)));
        H = Zh.map((z) => z.map((v, j) => Ly.g[j] * v + Ly.be[j]));
        bnc = { mu, va, Zh };
      }
      const F = ACT[Ly.act].f;
      let Aout = H.map((h) => h.map(F)), mask = null;
      if (o.train && o.drop && l < net.L.length - 1) {
        const r = o.dropRng, keep = 1 - o.drop;
        mask = Aout.map((a) => a.map(() => r() < keep ? 1 / keep : 0));
        Aout = Aout.map((a, i) => a.map((v, j) => v * mask[i][j]));
      }
      cache.push({ A, Z, H, bnc, mask });
      A = Aout;
    });
    return { out: A, cache };
  }
  const mlpPredict = (net, X) => mlpForward(net, X).out;
  function mlpLoss(net, P, Y) {
    const last = net.L[net.L.length - 1].act, n = P.length;
    return P.reduce((s, p, i) => s + p.reduce((t, v, j) => {
      const y = Y[i][j];
      if (last === "sigmoid") {
        const q = Math.min(1 - 1e-12, Math.max(1e-12, v));
        return t - (y * Math.log(q) + (1 - y) * Math.log(1 - q));
      }
      return t + 0.5 * (v - y) ** 2;
    }, 0), 0) / n;
  }
  function mlpBackward(net, F, Y) {
    const n = Y.length, G = net.L.map((Ly) => ({ W: Ly.W.map((w) => w.map(() => 0)), b: Ly.b.map(() => 0), g: Ly.g.map(() => 0), be: Ly.be.map(() => 0) }));
    let D = F.out.map((p, i) => p.map((v, j) => (v - Y[i][j]) / n)), first = true;
    for (let l = net.L.length - 1; l >= 0; l--) {
      const Ly = net.L[l], C = F.cache[l];
      if (!first) {
        if (C.mask) D = D.map((d, i) => d.map((v, j) => v * C.mask[i][j]));
        D = D.map((d, i) => d.map((v, j) => v * ACT[Ly.act].d(C.H[i][j])));
      }
      first = false;
      if (Ly.bn) {
        const { va, Zh } = C.bnc, m = D.length;
        Ly.b.forEach((_, j) => {
          G[l].g[j] = D.reduce((s, d, i) => s + d[j] * Zh[i][j], 0);
          G[l].be[j] = D.reduce((s, d) => s + d[j], 0);
        });
        const sdj = va.map((v) => Math.sqrt(v + 1e-5)), Dh = D.map((d) => d.map((v, j) => v * Ly.g[j]));
        const s1 = Ly.b.map((_, j) => Dh.reduce((s, d) => s + d[j], 0)), s2 = Ly.b.map((_, j) => Dh.reduce((s, d, i) => s + d[j] * Zh[i][j], 0));
        D = Dh.map((d, i) => d.map((v, j) => (m * v - s1[j] - Zh[i][j] * s2[j]) / (m * sdj[j])));
      }
      D.forEach((d, i) => {
        const a = C.A[i];
        for (let j = 0; j < d.length; j++) {
          const v = d[j];
          if (v === 0) continue;
          G[l].b[j] += v;
          const gw = G[l].W[j];
          for (let k = 0; k < a.length; k++) gw[k] += v * a[k];
        }
      });
      if (l > 0) {
        const nin = Ly.W[0].length;
        D = D.map((d) => {
          const o = new Array(nin).fill(0);
          for (let j = 0; j < d.length; j++) {
            const v = d[j];
            if (v === 0) continue;
            const w = Ly.W[j];
            for (let k = 0; k < nin; k++) o[k] += v * w[k];
          }
          return o;
        });
      }
    }
    return G;
  }
  function optimiser(kind, lr, o = {}) {
    const mu = o.mu == null ? 0.9 : o.mu, b1 = 0.9, b2 = 0.999, eps = 1e-8, st = /* @__PURE__ */ new Map();
    let t = 0;
    return { step(params) {
      t++;
      params.forEach(([key, w, g]) => {
        let s = st.get(key);
        if (!s) {
          s = { v: g.map(() => 0), m: g.map(() => 0) };
          st.set(key, s);
        }
        for (let i = 0; i < w.length; i++) {
          const gi = g[i] + (o.l2 || 0) * w[i];
          if (kind === "sgd") w[i] -= lr * gi;
          else if (kind === "momentum") {
            s.v[i] = mu * s.v[i] + gi;
            w[i] -= lr * s.v[i];
          } else {
            s.m[i] = b1 * s.m[i] + (1 - b1) * gi;
            s.v[i] = b2 * s.v[i] + (1 - b2) * gi * gi;
            w[i] -= lr * (s.m[i] / (1 - b1 ** t)) / (Math.sqrt(s.v[i] / (1 - b2 ** t)) + eps);
          }
        }
      });
    } };
  }
  const mlpParams = (net, G) => net.L.flatMap((Ly, l) => [...Ly.W.map((w, j) => [`W${l}.${j}`, w, G[l].W[j]]), [`b${l}`, Ly.b, G[l].b]].concat(Ly.bn ? [[`g${l}`, Ly.g, G[l].g], [`be${l}`, Ly.be, G[l].be]] : []));
  function mlpTrain(net, X, Y, o = {}) {
    net = clone(net);
    const opt = optimiser(o.opt || "adam", o.lr || 0.01, o), n = X.length, bs = o.batch || n, r = rng(o.seed || 7), dropRng = rng((o.seed || 7) + 99);
    const hist = [], snaps = {}, keep = new Set(o.snaps || []);
    const record = (e) => {
      const P = mlpPredict(net, X);
      hist.push({ epoch: e, loss: mlpLoss(net, P, Y) });
      if (keep.has(e)) snaps[e] = clone(net);
    };
    record(0);
    for (let e = 1; e <= (o.epochs || 100); e++) {
      const order = bs < n ? M.shuffle(n, Math.floor(r() * 1e9)) : [...Array(n).keys()];
      for (let s = 0; s < n; s += bs) {
        const I = order.slice(s, s + bs), Xb = I.map((i) => X[i]), Yb = I.map((i) => Y[i]), F = mlpForward(net, Xb, { train: true, drop: o.drop, dropRng });
        const G = mlpBackward(net, F, Yb);
        if (o.onGrad) o.onGrad(G, e);
        opt.step(mlpParams(net, G));
        net.L.forEach((Ly, l) => {
          if (Ly.bn && F.cache[l].bnc) {
            const { mu, va } = F.cache[l].bnc;
            Ly.rm = Ly.rm.map((v, j) => 0.9 * v + 0.1 * mu[j]);
            Ly.rv = Ly.rv.map((v, j) => 0.9 * v + 0.1 * va[j] * I.length / Math.max(1, I.length - 1));
          }
        });
      }
      record(e);
    }
    return { net, hist, snaps };
  }
  function layerGradNorms(net, X, Y) {
    const G = mlpBackward(net, mlpForward(net, X, { train: true }), Y);
    return G.map((g) => Math.sqrt(g.W.flat().reduce((s, v) => s + v * v, 0)));
  }
  function conv2d(img, k, stride = 1, pad = 0) {
    const H = img.length, W = img[0].length, kh = k.length, kw = k[0].length, at = (i, j) => i < 0 || j < 0 || i >= H || j >= W ? 0 : img[i][j];
    const oh = Math.floor((H + 2 * pad - kh) / stride) + 1, ow = Math.floor((W + 2 * pad - kw) / stride) + 1;
    return Array.from({ length: oh }, (_, i) => Array.from({ length: ow }, (_2, j) => {
      let s = 0;
      for (let a = 0; a < kh; a++) for (let b = 0; b < kw; b++) s += k[a][b] * at(i * stride - pad + a, j * stride - pad + b);
      return s;
    }));
  }
  function maxPool(img, size = 2) {
    const oh = Math.floor(img.length / size), ow = Math.floor(img[0].length / size), arg = [];
    const out = Array.from({ length: oh }, (_, i) => Array.from({ length: ow }, (_2, j) => {
      let best = -Infinity, at = null;
      for (let a = 0; a < size; a++) for (let b = 0; b < size; b++) {
        const v = img[i * size + a][j * size + b];
        if (v > best) {
          best = v;
          at = [i * size + a, j * size + b];
        }
      }
      arg.push(at);
      return best;
    }));
    return { out, arg };
  }
  function cnnInit(K, seed) {
    const r = rng(seed);
    return { F: Array.from({ length: K }, () => Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => 0.4 * gauss(r)))), fb: new Array(K).fill(0), w: Array.from({ length: K }, () => 0.4 * gauss(r)), b: 0 };
  }
  function cnnForward(net, img) {
    const maps = net.F.map((f, k) => conv2d(img, f).map((row) => row.map((v) => v + net.fb[k]))), feats = [], where = [];
    maps.forEach((m) => {
      let best = -Infinity, at = [0, 0];
      m.forEach((row, i) => row.forEach((v, j) => {
        if (v > best) {
          best = v;
          at = [i, j];
        }
      }));
      feats.push(Math.max(0, best));
      where.push(at);
    });
    const z = net.b + feats.reduce((s, v, k) => s + v * net.w[k], 0);
    return { maps, feats, where, p: 1 / (1 + Math.exp(-z)) };
  }
  function cnnGrad(net, imgs, ys) {
    const n = imgs.length, G = { F: net.F.map((f) => f.map((r) => r.map(() => 0))), fb: net.fb.map(() => 0), w: net.w.map(() => 0), b: 0 };
    let loss = 0;
    imgs.forEach((img, s) => {
      const R = cnnForward(net, img), y = ys[s], d = (R.p - y) / n;
      loss -= (y * Math.log(Math.max(1e-12, R.p)) + (1 - y) * Math.log(Math.max(1e-12, 1 - R.p))) / n;
      G.b += d;
      net.F.forEach((f, k) => {
        G.w[k] += d * R.feats[k];
        if (R.feats[k] <= 0) return;
        const dk = d * net.w[k], [i, j] = R.where[k];
        G.fb[k] += dk;
        for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) G.F[k][a][b] += dk * img[i + a][j + b];
      });
    });
    return { G, loss };
  }
  function cnnTrain(net, imgs, ys, epochs, lr, snapsAt = []) {
    net = clone(net);
    const opt = optimiser("adam", lr), hist = [], snaps = {}, bRow = [net.b];
    for (let e = 0; e <= epochs; e++) {
      const { G, loss } = cnnGrad(net, imgs, ys);
      hist.push(loss);
      if (snapsAt.includes(e)) snaps[e] = clone(net);
      if (e === epochs) break;
      opt.step([...net.F.flatMap((f, k) => f.map((row, a) => [`F${k}.${a}`, row, G.F[k][a]])), ["fb", net.fb, G.fb], ["w", net.w, G.w], ["b", bRow, [G.b]]]);
      net.b = bRow[0];
    }
    return { net, hist, snaps };
  }
  function rnnInit(d, h, seed, kind = "rnn", fb = 1) {
    const r = rng(seed), s = 1 / Math.sqrt(h + d), M2 = (a, b) => Array.from({ length: a }, () => Array.from({ length: b }, () => s * gauss(r)));
    return kind === "lstm" ? { kind, d, h, W: M2(4 * h, d + h), b: Array.from({ length: 4 * h }, (_, i) => i >= h && i < 2 * h ? fb : 0), V: M2(1, h)[0], c: 0 } : { kind, d, h, Wx: M2(h, d), Wh: M2(h, h), b: new Array(h).fill(0), V: M2(1, h)[0], c: 0 };
  }
  const sig = (z) => 1 / (1 + Math.exp(-z));
  function rnnRun(P, xs) {
    const h0 = new Array(P.h).fill(0), steps = [];
    let h = h0, c = h0.slice();
    xs.forEach((x) => {
      if (P.kind === "lstm") {
        const v = x.concat(h), H = P.h, z2 = new Array(4 * H);
        for (let i = 0; i < 4 * H; i++) {
          const w = P.W[i];
          let a = P.b[i];
          for (let k = 0; k < v.length; k++) a += w[k] * v[k];
          z2[i] = a;
        }
        const ig = z2.slice(0, H).map(sig), fg = z2.slice(H, 2 * H).map(sig), gg = z2.slice(2 * H, 3 * H).map(Math.tanh), og = z2.slice(3 * H).map(sig), c2 = c.map((cv, j) => fg[j] * cv + ig[j] * gg[j]), h2 = c2.map((cv, j) => og[j] * Math.tanh(cv));
        steps.push({ x, v, hPrev: h, cPrev: c, ig, fg, gg, og, c: c2, h: h2 });
        h = h2;
        c = c2;
      } else {
        const a = P.b.map((bv, j) => bv + P.Wx[j].reduce((s, q, k) => s + q * x[k], 0) + P.Wh[j].reduce((s, q, k) => s + q * h[k], 0)), h2 = a.map(Math.tanh);
        steps.push({ x, hPrev: h, h: h2 });
        h = h2;
      }
    });
    const z = P.c + P.V.reduce((s, q, j) => s + q * h[j], 0);
    return { steps, h, p: sig(z) };
  }
  function rnnGrad(P, xs, y) {
    const R = rnnRun(P, xs), d = R.p - y, H = P.h, G = P.kind === "lstm" ? { W: P.W.map((w) => w.map(() => 0)), b: P.b.map(() => 0) } : { Wx: P.Wx.map((w) => w.map(() => 0)), Wh: P.Wh.map((w) => w.map(() => 0)), b: P.b.map(() => 0) };
    G.V = P.V.map((_, j) => d * R.h[j]);
    G.c = d;
    let dh = P.V.map((v) => d * v), dc = new Array(H).fill(0);
    const norms = [];
    for (let t = R.steps.length - 1; t >= 0; t--) {
      const S = R.steps[t];
      norms[t] = Math.sqrt(dh.reduce((s, v) => s + v * v, 0));
      if (P.kind === "lstm") {
        const tc = S.c.map(Math.tanh), dO = dh.map((v, j) => v * tc[j]), dC = dh.map((v, j) => v * S.og[j] * (1 - tc[j] * tc[j]) + dc[j]);
        const dI = dC.map((v, j) => v * S.gg[j]), dF = dC.map((v, j) => v * S.cPrev[j]), dG = dC.map((v, j) => v * S.ig[j]);
        const dz = [...dI.map((v, j) => v * S.ig[j] * (1 - S.ig[j])), ...dF.map((v, j) => v * S.fg[j] * (1 - S.fg[j])), ...dG.map((v, j) => v * (1 - S.gg[j] * S.gg[j])), ...dO.map((v, j) => v * S.og[j] * (1 - S.og[j]))];
        const nv = S.v.length;
        dh = new Array(H).fill(0);
        for (let i = 0; i < 4 * H; i++) {
          const v = dz[i], gw = G.W[i], w = P.W[i];
          G.b[i] += v;
          for (let k = 0; k < nv; k++) gw[k] += v * S.v[k];
          for (let j = 0; j < H; j++) dh[j] += v * w[P.d + j];
        }
        dc = dC.map((v, j) => v * S.fg[j]);
      } else {
        const da = dh.map((v, j) => v * (1 - S.h[j] * S.h[j]));
        da.forEach((v, j) => {
          G.b[j] += v;
          S.x.forEach((q, k) => G.Wx[j][k] += v * q);
          S.hPrev.forEach((q, k) => G.Wh[j][k] += v * q);
        });
        dh = Array.from({ length: H }, (_, k) => da.reduce((s, v, j) => s + v * P.Wh[j][k], 0));
      }
    }
    const loss = -(y * Math.log(Math.max(1e-12, R.p)) + (1 - y) * Math.log(Math.max(1e-12, 1 - R.p)));
    return { G, loss, norms, p: R.p };
  }
  function rnnParamRows(P, G) {
    const rows = P.kind === "lstm" ? P.W.map((w, i) => [`W${i}`, w, G.W[i]]) : [...P.Wx.map((w, i) => [`Wx${i}`, w, G.Wx[i]]), ...P.Wh.map((w, i) => [`Wh${i}`, w, G.Wh[i]])];
    return rows.concat([["b", P.b, G.b], ["V", P.V, G.V]]);
  }
  function rnnTrain(P, seqs, ys, epochs, lr) {
    P = clone(P);
    const opt = optimiser("adam", lr), hist = [], cRow = [P.c];
    for (let e = 0; e <= epochs; e++) {
      const acc = rnnGradAll(P, seqs, ys);
      hist.push({ loss: acc.loss, acc: acc.acc });
      if (e === epochs) break;
      const rows = rnnParamRows(P, acc.G), norm = Math.sqrt(rows.reduce((s, [, , g]) => s + g.reduce((t, v) => t + v * v, 0), 0) + acc.G.c * acc.G.c), k = norm > 5 ? 5 / norm : 1;
      rows.forEach((r) => r[2] = r[2].map((v) => v * k));
      opt.step(rows.concat([["c", cRow, [acc.G.c * k]]]));
      P.c = cRow[0];
    }
    return { P, hist };
  }
  function rnnGradAll(P, seqs, ys) {
    const n = seqs.length;
    let G = null, loss = 0, acc = 0;
    seqs.forEach((xs, s) => {
      const g = rnnGrad(P, xs, ys[s]);
      loss += g.loss / n;
      acc += +(g.p >= 0.5 === (ys[s] === 1)) / n;
      if (!G) G = JSON.parse(JSON.stringify(g.G));
      else {
        const add = (a, b) => Array.isArray(a) ? a.map((v, i) => add(v, b[i])) : a + b;
        Object.keys(G).forEach((k) => G[k] = add(G[k], g.G[k]));
      }
    });
    const div = (a) => Array.isArray(a) ? a.map(div) : a / n;
    Object.keys(G).forEach((k) => G[k] = div(G[k]));
    return { G, loss, acc };
  }
  const softmax = (a) => {
    const m = Math.max(...a), e = a.map((v) => Math.exp(v - m)), s = e.reduce((x, y) => x + y, 0);
    return e.map((v) => v / s);
  };
  function attend(q, K, V, temp = 1) {
    const d = q.length, scores = K.map((k) => k.reduce((s, v, i) => s + v * q[i], 0) / Math.sqrt(d)), w = softmax(scores.map((v) => v / temp));
    return { scores, w, out: V[0].map((_, j) => V.reduce((s, v, i) => s + w[i] * v[j], 0)) };
  }
  Object.assign(M, {
    ACT,
    mlpInit,
    mlpForward,
    mlpPredict,
    mlpLoss,
    mlpBackward,
    optimiser,
    mlpParams,
    mlpTrain,
    layerGradNorms,
    conv2d,
    maxPool,
    cnnInit,
    cnnForward,
    cnnGrad,
    cnnTrain,
    rnnInit,
    rnnRun,
    rnnGrad,
    rnnGradAll,
    rnnTrain,
    softmax,
    attend,
    deepClone: clone
  });
})(ML);

// src/js/52-ml-1-kit.js
import { esc } from "lr-shell";
var ML_SIMS = {};
var ML_ENGINES = {
  maths: { name: "Live maths", real: "Every number is calculated in your browser from the inputs above, the same way NumPy would (Learners Room tests these calculations against NumPy)." },
  stats: { name: "Seeded data", real: "The data is drawn by a seeded random generator, so the same seed always gives the same data. Every statistic is calculated from those exact values and tested against NumPy." },
  train: { name: "Real training", real: "The model really trains in your browser: each step is one real update of its numbers, calculated from the data shown. Results are tested against NumPy and scikit-learn." }
};
function mlNum(x, d = 2) {
  if (x == null || Number.isNaN(x)) return "—";
  if (!isFinite(x)) return x > 0 ? "∞" : "−∞";
  const a = Math.abs(x);
  if (a >= 1e6 || a > 0 && a < 1e-3) return x.toExponential(2).replace("-", "−");
  return (+x.toFixed(d)).toLocaleString("en-US", { maximumFractionDigits: d }).replace("-", "−");
}
var mlLineTxt = (w, b, d = 2) => `y = ${mlNum(w, d)}x ${b < 0 ? "−" : "+"} ${mlNum(Math.abs(b), d)}`;
var mlPctS = (x, d = 1) => mlNum(100 * x, d) + "%";
var mlE = (s) => esc(String(s));
function mlPlot(o) {
  const W = o.W || 640, H = o.H || 400, [pt, pr, pb, pl] = o.pad || [18, 18, 34, 44];
  const [x0, x1] = o.x, [y0, y1] = o.y;
  const P = { W, H, x0, x1, y0, y1, l: pl, r: W - pr, t: pt, b: H - pb };
  P.X = (v) => pl + (v - x0) / (x1 - x0) * (W - pl - pr);
  P.Y = (v) => H - pb - (v - y0) / (y1 - y0) * (H - pt - pb);
  P.ix = (px) => x0 + (px - pl) / (W - pl - pr) * (x1 - x0);
  P.iy = (py) => y0 + (H - pb - py) / (H - pt - pb) * (y1 - y0);
  const f = (v) => +v.toFixed(2);
  P.clampY = (v) => Math.max(P.t - 40, Math.min(P.b + 40, v));
  P.axes = (opt = {}) => {
    const tick = (lo, hi, n) => {
      const raw = (hi - lo) / n, m = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 2.5, 5, 10].map((k) => k * m).find((k) => k >= raw);
      const out = [];
      for (let v = Math.ceil(lo / s) * s; v <= hi + 1e-9; v += s) out.push(+v.toFixed(10));
      return out;
    };
    const xs = tick(x0, x1, opt.nx || 6), ys = tick(y0, y1, opt.ny || 5);
    let g = `<g class="ml-axes" aria-hidden="true">`;
    if (opt.nox) xs.length = 0;
    if (opt.noy) ys.length = 0;
    xs.forEach((v) => {
      g += `<line class="ml-grid${v === 0 ? " zero" : ""}" x1="${f(P.X(v))}" y1="${P.t}" x2="${f(P.X(v))}" y2="${P.b}"/><text class="ml-tick" x="${f(P.X(v))}" y="${P.b + 16}" text-anchor="middle">${mlNum(v, 2)}</text>`;
    });
    ys.forEach((v) => {
      g += `<line class="ml-grid${v === 0 ? " zero" : ""}" x1="${P.l}" y1="${f(P.Y(v))}" x2="${P.r}" y2="${f(P.Y(v))}"/><text class="ml-tick" x="${P.l - 7}" y="${f(P.Y(v)) + 4}" text-anchor="end">${mlNum(v, 2)}</text>`;
    });
    if (opt.xl) g += `<text class="ml-axl" x="${P.r}" y="${H - 4}" text-anchor="end">${mlE(opt.xl)}</text>`;
    if (opt.yl) g += `<text class="ml-axl" x="${P.l}" y="${P.t - 6}" text-anchor="start">${mlE(opt.yl)}</text>`;
    return g + "</g>";
  };
  P.curve = (fn, k, cls, n = 80, lo = x0, hi = x1) => {
    let d = "";
    for (let i = 0; i <= n; i++) {
      const x = lo + (hi - lo) * i / n, y = fn(x);
      d += (i ? "L" : "M") + f(P.X(x)) + " " + f(P.clampY(P.Y(isFinite(y) ? y : 0)));
    }
    return `<path data-k="${k}" class="${cls || "ml-curve"}" d="${d}"/>`;
  };
  P.line = (k, ax, ay, bx, by, cls) => {
    let x12 = P.X(ax), y12 = P.Y(ay), x2 = P.X(bx), y2 = P.Y(by);
    const lo = P.t - 40, hi = P.b + 40;
    const cut = (xa, ya, xb, yb) => {
      const lim = ya < lo ? lo : ya > hi ? hi : null;
      if (lim === null || yb === ya || (yb - lim) * (ya - lim) > 0 && (yb < lo || yb > hi)) return [xa, P.clampY(ya)];
      const t = (lim - ya) / (yb - ya);
      return [xa + t * (xb - xa), lim];
    };
    [x12, y12] = cut(x12, y12, x2, y2);
    [x2, y2] = cut(x2, y2, x12, y12);
    return `<line data-k="${k}" class="${cls || ""}" x1="${f(x12)}" y1="${f(y12)}" x2="${f(x2)}" y2="${f(y2)}"/>`;
  };
  P.dot = (k, x, y, cls, r = 6) => `<circle data-k="${k}" class="${cls || "ml-pt"}" cx="${f(P.X(x))}" cy="${f(P.Y(y))}" r="${r}"/>`;
  P.text = (k, x, y, s, cls, anchor = "middle") => `<text data-k="${k}" class="${cls || "ml-lab"}" x="${f(P.X(x))}" y="${f(P.Y(y))}" text-anchor="${anchor}">${s}</text>`;
  P.arrow = (k, ax, ay, bx, by, cls) => {
    const X1 = P.X(ax), Y1 = P.Y(ay), X2 = P.X(bx), Y2 = P.Y(by), L = Math.hypot(X2 - X1, Y2 - Y1) || 1, ux = (X2 - X1) / L, uy = (Y2 - Y1) / L, h = Math.min(12, L * 0.45);
    const hx = X2 - ux * h, hy = Y2 - uy * h;
    return `<path data-k="${k}" class="ml-arrow ${cls || ""}" d="M${f(X1)} ${f(Y1)}L${f(hx)} ${f(hy)}M${f(X2)} ${f(Y2)}L${f(hx - uy * h * 0.5)} ${f(hy + ux * h * 0.5)}L${f(hx + uy * h * 0.5)} ${f(hy - ux * h * 0.5)}Z"/>`;
  };
  const cid = "mlc" + ++mlPlot.n;
  P.svg = (inner, label, cls) => {
    let ax = "";
    if (o.clip) inner = inner.replace(/<g class="ml-axes"[^]*?<\/g>/g, (m) => {
      ax += m;
      return "";
    });
    return `<svg class="ml-svg ${cls || ""}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${mlE(label || "")}">${o.clip ? `<defs><clipPath id="${cid}"><rect x="${pl}" y="${pt}" width="${W - pl - pr}" height="${H - pt - pb}"/></clipPath></defs>${ax}<g clip-path="url(#${cid})">${inner}</g>` : inner}</svg>`;
  };
  return P;
}
mlPlot.n = 0;
var mlStage = (panels, cls) => `<div class="ml-sc ${cls || ""}">${panels.map(([h, fl, c]) => `<div class="ml-pane ${c || ""}" style="flex:${fl || 1}">${h}</div>`).join("")}</div>`;
var mlChips = (rows, k) => `<div class="ml-chips">${rows.map(([a, b, t], i) => `<span class="ml-chip${t ? " t-" + t : ""}"><span>${mlE(a)}</span><b class="tnum" data-k="${k || "c"}-${i}">${b}</b></span>`).join("")}</div>`;
function mlMatrix(M, k, o = {}) {
  const cell = (r, c) => (o.cell || []).some(([a, b]) => a === r && b === c), row = (r) => (o.r || []).includes(r), col = (c) => (o.c || []).includes(c);
  return `<div class="ml-mat${o.cls ? " " + o.cls : ""}" style="--cols:${M[0].length}" data-k="${k}">${o.name ? `<span class="ml-mat-n">${o.name}</span>` : ""}<div class="ml-mat-g">${M.map((rw, r) => rw.map((v, c) => `<span class="ml-cell${cell(r, c) ? " on" : row(r) ? " row" : col(c) ? " col" : ""}${v == null ? " empty" : ""}" data-k="${k}-${r}-${c}">${v == null ? "" : mlNum(v, o.d == null ? 2 : o.d)}</span>`).join("")).join("")}</div></div>`;
}
var ML_SIZE = /* @__PURE__ */ new Set(["r", "width", "height", "stroke-width"]);
var ML_TWEEN = ["cx", "cy", "r", "x", "y", "x1", "y1", "x2", "y2", "width", "height", "d", "points", "opacity", "stroke-width"];
var mlNums = (s) => (String(s).match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || []).map(Number);
function mlTween(el, html, ms) {
  ms = ms || 650;
  if (el._mlRaf) {
    cancelAnimationFrame(el._mlRaf);
    el._mlRaf = 0;
  }
  if (dsReduce() || !el.firstElementChild) {
    el.innerHTML = html;
    return;
  }
  const old = {};
  el.querySelectorAll("svg [data-k]").forEach((n) => {
    const a = {};
    ML_TWEEN.forEach((t) => {
      const v = n.getAttribute(t);
      if (v != null) a[t] = v;
    });
    old[n.dataset.k] = { tag: n.tagName, a, txt: n.tagName === "text" ? n.textContent : null };
  });
  const oldCells = {};
  el.querySelectorAll(".ml-cell[data-k], .ml-chip b[data-k], [data-num][data-k]").forEach((n) => {
    oldCells[n.dataset.k] = n.textContent;
  });
  el.innerHTML = html;
  const jobs = [];
  el.querySelectorAll("svg [data-k]").forEach((n) => {
    const o = old[n.dataset.k];
    if (!o || o.tag !== n.tagName) {
      n.animate([{ opacity: 0 }, { opacity: getComputedStyle(n).opacity || 1 }], { duration: Math.min(420, ms), easing: "ease-out" });
      return;
    }
    ML_TWEEN.forEach((t) => {
      const to = n.getAttribute(t), from = o.a[t];
      if (to == null || from == null || to === from) return;
      if (t === "d" || t === "points") {
        const A = mlNums(from), B = mlNums(to);
        if (A.length !== B.length || !A.length) return;
        const parts = to.split(/-?\d*\.?\d+(?:e[-+]?\d+)?/i);
        jobs.push({ n, t, set: (k) => parts.map((s, i) => i < B.length ? s + +(A[i] + (B[i] - A[i]) * k).toFixed(2) : s).join("") });
      } else {
        const a = +from, b = +to;
        if (!isFinite(a) || !isFinite(b)) return;
        const lo = ML_SIZE.has(t) ? 0 : -Infinity;
        jobs.push({ n, t, set: (k) => Math.max(lo, +(a + (b - a) * k).toFixed(2)) });
      }
    });
  });
  el.querySelectorAll(".ml-cell[data-k], .ml-chip b[data-k], [data-num][data-k]").forEach((n) => {
    const was = oldCells[n.dataset.k];
    if (was == null || was === n.textContent) return;
    n.animate([{ color: "var(--ref)", transform: "scale(1.18)" }, { transform: "none" }], { duration: 520, easing: "ease-out" });
  });
  if (!jobs.length) return;
  const t0 = performance.now(), ease = (k) => 1 - Math.pow(1 - k, 3);
  jobs.forEach((j) => j.n.setAttribute(j.t, j.set(0)));
  const tick = (now) => {
    const k = Math.max(0, Math.min(1, (now - t0) / ms)), e = ease(k);
    jobs.forEach((j) => j.n.setAttribute(j.t, j.set(e)));
    el._mlRaf = k < 1 ? requestAnimationFrame(tick) : 0;
  };
  el._mlRaf = requestAnimationFrame(tick);
}

// src/js/52-ml-2-maths.js
var ML_HOUSES = [
  /* invented houses: rooms, floor area in tens of m², age in decades */
  { name: "Fern Cottage", v: [2, 6, 8] },
  { name: "Mill Flat", v: [3, 8, 1] },
  { name: "Hill House", v: [5, 16, 3] },
  { name: "Lane End", v: [4, 11, 5] },
  { name: "Quay Loft", v: [1, 4, 0] }
];
ML_SIMS["linear-algebra"] = {
  title: "Houses as numbers, prices as one multiplication",
  engine: "maths",
  controls: [
    { k: "wr", type: "range", label: "Price per room (thousands)", min: 0, max: 40, step: 5, def: 20 },
    { k: "wa", type: "range", label: "Price per 10 m² (thousands)", min: 0, max: 20, step: 1, def: 8 },
    { k: "wg", type: "range", label: "Price per decade of age (thousands)", min: -12, max: 4, step: 1, def: -5 }
  ],
  run(p) {
    const w = [p.wr, p.wa, p.wg], X = ML_HOUSES.map((h) => h.v), y = ML.matvec(X, w), steps = [];
    const feat = ["rooms", "area (10 m²)", "age (decades)"];
    steps.push({
      note: `One house is a short list of numbers: ${ML_HOUSES[0].name} has ${X[0][0]} rooms, ${X[0][1] * 10} m² and is ${X[0][2] * 10} years old. A list like that is a <b>vector</b>.`,
      why: 'A computer cannot read "a cosy cottage". It can read numbers, so every example a model learns from becomes a vector first.',
      view: { rows: 1, hi: 0, w: null, y: [] },
      calc: [`${ML_HOUSES[0].name} = [${X[0].join(", ")}]`],
      metrics: [["Numbers per house", 3]]
    });
    steps.push({
      note: `Stack every house's vector as one row and you get a table of numbers: a <b>matrix</b>, ${X.length} rows by 3 columns.`,
      why: "Rows are examples, columns are features. Every dataset in machine learning is stored this way.",
      view: { rows: X.length, hi: -1, w: null, y: [] },
      calc: [`X has ${X.length} rows × 3 columns`],
      metrics: [["Houses (rows)", X.length], ["Features (columns)", 3]]
    });
    steps.push({
      note: `A simple price model is one number per feature: ${p.wr} thousand per room, ${p.wa} per 10 m² and ${mlNum(p.wg)} per decade of age. These are the model's <b>weights</b>, another vector.`,
      why: "Training a model means finding good weights. Here you set them by hand with the sliders.",
      view: { rows: X.length, hi: -1, w, y: [] },
      calc: [`w = [${w.join(", ")}]`],
      metrics: [["Weights", 3]]
    });
    const ys = [];
    X.forEach((r, i) => {
      ys.push(y[i]);
      const parts = r.map((x, j) => `${x}×${mlNum(w[j], 0)}`).join(" + ");
      steps.push({
        note: `${ML_HOUSES[i].name}: multiply each feature by its weight and add them up. ${parts} = <b>${mlNum(y[i], 0)}</b> thousand.`,
        why: i === 0 ? "Multiply matching numbers and add: that is a dot product, the most used operation in all of machine learning." : i === X.length - 1 ? "" : "The same weights are used for every house. Only the row changes.",
        view: { rows: X.length, hi: i, w, y: ys.slice() },
        calc: [`row ${i + 1} · w = ${parts}`, `= ${r.map((x, j) => mlNum(x * w[j], 0)).join(" + ")} = ${mlNum(y[i], 0)}`],
        metrics: [["House", ML_HOUSES[i].name], ...feat.map((f, j) => [f + " × weight", mlNum(r[j] * w[j], 0)]), ["Predicted price", mlNum(y[i], 0) + "k"]]
      });
    });
    const best = y.indexOf(Math.max(...y));
    steps.push({
      note: `Doing every row at once is a <b>matrix times a vector</b>: X · w gives all ${X.length} prices in one go. With these weights ${ML_HOUSES[best].name} is the most expensive at ${mlNum(y[best], 0)} thousand.`,
      why: "Graphics cards are built to do exactly this, millions of rows at once. That is why models train on GPUs.",
      view: { rows: X.length, hi: -1, w, y, all: true },
      calc: ["X · w = [" + y.map((v) => mlNum(v, 0)).join(", ") + "]"],
      metrics: [["Multiplications", X.length * 3], ["Additions", X.length * 2], ["Most expensive", ML_HOUSES[best].name]],
      deep: "In NumPy this whole step is one line: <code>X @ w</code>. A real model has thousands of columns and millions of rows, but the operation is the same."
    });
    return { steps };
  },
  draw(v) {
    const X = ML_HOUSES.map((h) => h.v).slice(0, v.rows), lo = Math.min(0, ...v.y), hi = Math.max(10, ...v.y.map((x) => x * 1.1));
    const mats = `<div class="ml-la">
      <div class="ml-la-names">${ML_HOUSES.slice(0, v.rows).map((h, i) => `<span class="${i === v.hi ? "on" : ""}">${mlE(h.name)}</span>`).join("")}</div>
      ${mlMatrix(X, "X", { name: "X", r: v.hi >= 0 ? [v.hi] : [], d: 0 })}
      ${v.w ? `<span class="ml-op">·</span>${mlMatrix(v.w.map((x) => [x]), "w", { name: "w", d: 0, cls: v.hi >= 0 ? "hot" : "" })}<span class="ml-op">=</span>${mlMatrix(ML_HOUSES.slice(0, v.rows).map((_, i) => [v.y[i] == null ? null : v.y[i]]), "y", { name: "price", d: 0, cell: v.hi >= 0 ? [[v.hi, 0]] : [] })}` : ""}</div>`;
    const P = mlPlot({ W: 560, H: 240, x: [-0.5, ML_HOUSES.length - 0.5], y: [lo, hi], pad: [22, 12, 28, 46] });
    let g = P.axes({ nx: 1, ny: 4, nox: true });
    ML_HOUSES.forEach((h, i) => {
      const val = v.y[i] || 0, top = P.Y(Math.max(0, val)), bot = P.Y(Math.min(0, val));
      g += `<rect data-k="bar${i}" class="ml-bar${i === v.hi ? " on" : ""}" x="${(P.X(i) - 26).toFixed(1)}" y="${top.toFixed(1)}" width="52" height="${Math.max(0, bot - top).toFixed(1)}"/>`;
      g += `<text class="ml-tick" x="${P.X(i).toFixed(1)}" y="${P.b + 18}" text-anchor="middle">${mlE(h.name)}</text>`;
      if (v.y[i] != null) g += `<text data-k="bl${i}" class="ml-lab" x="${P.X(i).toFixed(1)}" y="${(top - 6).toFixed(1)}" text-anchor="middle">${mlNum(val, 0)}</text>`;
    });
    return mlStage([[mats, 0, "ml-pane-html"], [P.svg(g, "Predicted prices"), 0, "ml-narrow"]], "col");
  }
};
ML_SIMS["vectors"] = {
  title: "Adding and stretching arrows",
  engine: "maths",
  controls: [
    { k: "a", type: "select", label: "Vector a", opts: [["3,1", "[3, 1]"], ["2,3", "[2, 3]"], ["4,-1", "[4, −1]"], ["1,2", "[1, 2]"]], def: "3,1" },
    { k: "b", type: "select", label: "Vector b", opts: [["1,3", "[1, 3]"], ["-2,2", "[−2, 2]"], ["2,-2", "[2, −2]"], ["3,0", "[3, 0]"]], def: "1,3" },
    { k: "k", type: "range", label: "Scalar k", min: -2, max: 3, step: 0.5, def: 2 }
  ],
  run(p) {
    const a = p.a.split(",").map(Number), b = p.b.split(",").map(Number), k = p.k, s = ML.add(a, b), ka = ML.scale(a, k), steps = [];
    const v = (o) => Object.assign({ a, b, s, ka, k, showB: false, moveB: false, showS: false, showK: false }, o);
    const L = (x) => mlNum(ML.norm(x), 2);
    steps.push({
      note: `A <b>scalar</b> is one number, like ${k}. A <b>vector</b> is a list of numbers, like a = [${a.join(", ")}]. Drawn as an arrow it means "go ${a[0]} right and ${a[1]} ${a[1] < 0 ? "down" : "up"}".`,
      why: "Two numbers make an arrow on a flat page. Three make an arrow in space. A model's data can have thousands, and the rules stay the same.",
      view: v({}),
      calc: [`a = [${a.join(", ")}]`, `length of a = √(${a[0]}² + ${a[1]}²) = ${L(a)}`],
      metrics: [["a", `[${a.join(", ")}]`], ["Length of a", L(a)]]
    });
    steps.push({ note: `Here is a second vector, b = [${b.join(", ")}].`, view: v({ showB: true }), calc: [`b = [${b.join(", ")}]`, `length of b = ${L(b)}`], metrics: [["b", `[${b.join(", ")}]`], ["Length of b", L(b)]] });
    steps.push({ note: "To add them, slide b so it starts where a ends. Walking a then b lands you somewhere new.", why: "Adding vectors means doing one move after the other.", view: v({ showB: true, moveB: true }), calc: ["place b at the tip of a"] });
    steps.push({
      note: `The arrow from the start to where you landed is a + b = [${s.join(", ")}]: add the matching numbers.`,
      why: "Order does not matter: b then a lands in the same place.",
      view: v({ showB: true, moveB: true, showS: true }),
      calc: [`a + b = [${a[0]} + ${b[0]}, ${a[1]} + ${b[1]}] = [${s.join(", ")}]`],
      metrics: [["a + b", `[${s.join(", ")}]`], ["Its length", L(s)]]
    });
    const size = Math.abs(k) > 1 ? "stretches it" : Math.abs(k) < 1 ? "shrinks it" : "keeps its length";
    steps.push({
      note: k === 0 ? "Multiplying by the scalar 0 shrinks a to nothing: [0, 0]." : k < 0 ? `Multiplying by the scalar ${mlNum(k)} turns a around and ${size}: ${mlNum(k)} · a = [${ka.map((x) => mlNum(x)).join(", ")}].` : `Multiplying by the scalar ${mlNum(k)} ${size} without turning it: ${mlNum(k)} · a = [${ka.map((x) => mlNum(x)).join(", ")}].`,
      why: 'A scalar "scales" a vector, which is where the name comes from. In training, the learning rate is a scalar that scales each step.',
      view: v({ showK: true }),
      calc: [`${k} · a = [${k}×${a[0]}, ${k}×${a[1]}] = [${ka.map((x) => mlNum(x)).join(", ")}]`, `length = |${k}| × ${L(a)} = ${L(ka)}`],
      metrics: [["k · a", `[${ka.map((x) => mlNum(x)).join(", ")}]`], ["Its length", L(ka)]]
    });
    return { steps };
  },
  draw(v) {
    const pts = [[0, 0], v.a, v.b, v.s, v.ka, ML.add(v.a, v.b)], xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
    const lo = Math.min(-1, ...xs, ...ys) - 0.5, hi = Math.max(4, ...xs, ...ys) + 0.5;
    const P = mlPlot({ W: 560, H: 420, x: [lo, hi], y: [lo, hi] });
    let g = P.axes({ nx: 8, ny: 8 });
    const bs = v.moveB ? v.a : [0, 0];
    if (v.showK) g += P.arrow("ka", 0, 0, v.ka[0], v.ka[1], "c");
    g += P.arrow("a", 0, 0, v.showK ? v.a[0] : v.a[0], v.showK ? v.a[1] : v.a[1], "a" + (v.showK ? " dim" : ""));
    g += P.text("al", v.a[0] / 2, v.a[1] / 2 + 0.35, "a", "ml-lab a");
    if (v.showB) {
      g += P.arrow("b", bs[0], bs[1], bs[0] + v.b[0], bs[1] + v.b[1], "b");
      g += P.text("bl", bs[0] + v.b[0] / 2 + 0.3, bs[1] + v.b[1] / 2, "b", "ml-lab b");
    }
    if (v.showS) {
      g += P.arrow("s", 0, 0, v.s[0], v.s[1], "c");
      g += P.text("sl", v.s[0] / 2 - 0.5, v.s[1] / 2 + 0.3, "a + b", "ml-lab c");
    }
    if (v.showK) g += P.text("kl", v.ka[0] / 2 + 0.3, v.ka[1] / 2 - 0.4, `${v.k} · a`, "ml-lab c");
    return mlStage([[P.svg(g, "Vectors as arrows"), 1]]);
  }
};
var ML_SHAPE = [[0, 0], [0, 3], [2, 3], [2, 2.4], [0.6, 2.4], [0.6, 1.7], [1.6, 1.7], [1.6, 1.1], [0.6, 1.1], [0.6, 0]];
var ML_MATS = {
  stretch: { name: "Stretch sideways", m: [[2, 0], [0, 1]] },
  rotate: { name: "Turn 30°", m: [[Math.cos(Math.PI / 6), -Math.sin(Math.PI / 6)], [Math.sin(Math.PI / 6), Math.cos(Math.PI / 6)]] },
  shear: { name: "Lean (shear)", m: [[1, 0.8], [0, 1]] },
  flip: { name: "Mirror", m: [[-1, 0], [0, 1]] },
  squash: { name: "Flatten onto a line", m: [[1, 0.5], [2, 1]] }
};
ML_SIMS["matrices"] = {
  title: "A matrix moves every point",
  engine: "maths",
  controls: [{ k: "m", type: "seg", label: "Matrix", opts: Object.entries(ML_MATS).map(([k, x]) => [k, x.name]), def: "shear" }],
  run(p) {
    const M = ML_MATS[p.m].m, steps = [], moved = ML_SHAPE.map((q2) => ML.matvec(M, q2)), det = ML.det2(M), c1 = [M[0][0], M[1][0]], c2 = [M[0][1], M[1][1]];
    const mm = M.map((r) => r.map((x) => +x.toFixed(3)));
    steps.push({
      note: "A matrix is a grid of numbers, and it can be read as a machine that moves points. Here is a picture made of points, plus the two unit arrows <b>i</b> = [1, 0] and <b>j</b> = [0, 1].",
      view: { k: 0, M: mm },
      calc: [`M = [[${mm[0].join(", ")}], [${mm[1].join(", ")}]]`],
      metrics: [["Points in the picture", ML_SHAPE.length]]
    });
    steps.push({
      note: `Where does <b>i</b> go? Multiply: M · [1, 0] is the first column of M, [${c1.map((x) => mlNum(x)).join(", ")}].`,
      why: "The first column of a matrix is simply where the arrow [1, 0] lands.",
      view: { k: 1, M: mm },
      calc: [`M · [1, 0] = [${mlNum(c1[0])}, ${mlNum(c1[1])}]`]
    });
    steps.push({ note: `And <b>j</b> lands on the second column, [${c2.map((x) => mlNum(x)).join(", ")}].`, view: { k: 2, M: mm }, calc: [`M · [0, 1] = [${mlNum(c2[0])}, ${mlNum(c2[1])}]`] });
    const q = ML_SHAPE[2], mq = moved[2];
    steps.push({
      note: `Every other point follows. The corner at [${q.join(", ")}] goes to ${q[0]}·i + ${q[1]}·j = [${mq.map((x) => mlNum(x)).join(", ")}]. Watch the whole picture move.`,
      why: "A matrix keeps straight lines straight and keeps the origin fixed. That is why it is called a linear map.",
      view: { k: 3, M: mm },
      calc: [`M · [${q.join(", ")}] = [${mlNum(M[0][0])}×${q[0]} + ${mlNum(M[0][1])}×${q[1]}, ${mlNum(M[1][0])}×${q[0]} + ${mlNum(M[1][1])}×${q[1]}] = [${mq.map((x) => mlNum(x)).join(", ")}]`],
      metrics: [["Points moved", ML_SHAPE.length]]
    });
    steps.push({
      note: Math.abs(det) < 1e-9 ? "This matrix flattens everything onto one line. The area becomes 0 and you cannot undo it: two different points can land on the same spot." : `The square made by i and j had area 1. Now it has area ${mlNum(Math.abs(det))}${det < 0 ? ", and it is flipped over" : ""}. That number is the matrix's <b>determinant</b>.`,
      why: Math.abs(det) < 1e-9 ? "A determinant of 0 means information is lost. In data, it means one column is a copy of another in disguise." : "The determinant says how much a matrix grows or shrinks areas.",
      view: { k: 4, M: mm },
      calc: [`det M = ${mlNum(M[0][0])}×${mlNum(M[1][1])} − ${mlNum(M[0][1])}×${mlNum(M[1][0])} = ${mlNum(det)}`],
      metrics: [["Determinant", mlNum(det)], ["Area of the unit square", mlNum(Math.abs(det))]],
      deep: "In a neural network every layer starts with a matrix like this one, only much bigger. It moves the data into a new space where the next layer can separate it more easily."
    });
    return { steps };
  },
  draw(v) {
    const M = v.M, P = mlPlot({ W: 560, H: 420, x: [-4, 5], y: [-2.5, 4.5], clip: true });
    const T = (q) => v.k >= 3 ? ML.matvec(M, q) : q;
    let g = P.axes({ nx: 9, ny: 7 });
    for (let i = -3; i <= 4; i++) {
      const A = T([i, -2]), B = T([i, 4]), C = T([-3, i]), D = T([4, i]);
      g += P.line("gx" + i, A[0], A[1], B[0], B[1], "ml-warp") + P.line("gy" + i, C[0], C[1], D[0], D[1], "ml-warp");
    }
    const sq = [[0, 0], [1, 0], [1, 1], [0, 1]].map(T);
    g += `<path data-k="sq" class="ml-area" d="M${sq.map((q) => P.X(q[0]).toFixed(2) + " " + P.Y(q[1]).toFixed(2)).join("L")}Z"/>`;
    const sh = ML_SHAPE.map(T);
    g += `<path data-k="shape" class="ml-shape" d="M${sh.map((q) => P.X(q[0]).toFixed(2) + " " + P.Y(q[1]).toFixed(2)).join("L")}Z"/>`;
    sh.forEach((q, i) => g += P.dot("p" + i, q[0], q[1], "ml-pt" + (i === 2 && v.k === 3 ? " a" : ""), i === 2 && v.k === 3 ? 7 : 4));
    const i1 = v.k >= 1 ? [M[0][0], M[1][0]] : [1, 0], j1 = v.k >= 2 ? [M[0][1], M[1][1]] : [0, 1];
    g += P.arrow("i", 0, 0, i1[0], i1[1], "a") + P.arrow("j", 0, 0, j1[0], j1[1], "b");
    g += P.text("il", i1[0] + 0.25, i1[1] - 0.3, "i", "ml-lab a") + P.text("jl", j1[0] - 0.3, j1[1] + 0.2, "j", "ml-lab b");
    const mat = mlMatrix(M, "M", { name: "M", c: v.k === 1 ? [0] : v.k === 2 ? [1] : [] });
    return mlStage([[P.svg(g, "A picture moved by a matrix"), 3], [`<div class="ml-side-mat">${mat}</div>`, 1, "ml-pane-html"]]);
  }
};
var ML_MM = { "2x3.3x2": [2, 3, 2], "3x2.2x3": [3, 2, 3], "2x2.2x2": [2, 2, 2], "2x3.2x2": [2, 3, 2, 2] };
ML_SIMS["matrix-multiplication"] = {
  title: "Row meets column",
  engine: "maths",
  controls: [
    { k: "shape", type: "seg", label: "Sizes", opts: [["2x3.3x2", "2×3 · 3×2"], ["3x2.2x3", "3×2 · 2×3"], ["2x2.2x2", "2×2 · 2×2"], ["2x3.2x2", "2×3 · 2×2"]], def: "2x3.3x2" },
    { k: "seed", type: "range", label: "Numbers (seed)", min: 1, max: 9, def: 3 }
  ],
  run(p) {
    const sz = ML_MM[p.shape], r = ML.rng(p.seed * 7919), int = () => 1 + Math.floor(r() * 6);
    const A = Array.from({ length: sz[0] }, () => Array.from({ length: sz[1] }, int));
    const brows = sz.length === 4 ? sz[2] : sz[1], bcols = sz.length === 4 ? sz[3] : sz[2];
    const B = Array.from({ length: brows }, () => Array.from({ length: bcols }, int)), steps = [];
    steps.push({
      note: `A is ${A.length}×${A[0].length} (rows × columns) and B is ${B.length}×${B[0].length}. To multiply, each <b>row of A</b> meets each <b>column of B</b>.`,
      why: "The row and the column must be the same length, so A's column count must equal B's row count.",
      view: { A, B, C: null, i: -1, j: -1 },
      calc: [`A: ${A.length}×${A[0].length}`, `B: ${B.length}×${B[0].length}`],
      metrics: [["A", `${A.length}×${A[0].length}`], ["B", `${B.length}×${B[0].length}`]]
    });
    if (A[0].length !== B.length) {
      steps.push({
        note: `They cannot be multiplied: a row of A has ${A[0].length} numbers but a column of B has ${B.length}. There is nothing to pair the last number with.`,
        why: `This "shapes don't match" error is the most common bug in machine learning code. NumPy refuses in the same way.`,
        view: { A, B, C: null, i: 0, j: 0, bad: true },
        calc: [`inner sizes: ${A[0].length} ≠ ${B.length}`],
        metrics: [["Result", "none"], ["Error", "shapes do not match", "bad"]],
        deep: "NumPy says: <code>matmul: Input operand 1 has a mismatch in its core dimension 0 … (size 2 is different from 3)</code>. Transposing one matrix or reshaping the data fixes it."
      });
      return { steps };
    }
    const C = A.map((rw) => B[0].map(() => null)), full = ML.matmul(A, B);
    for (let i = 0; i < A.length; i++) for (let j = 0; j < B[0].length; j++) {
      C[i][j] = full[i][j];
      const pairs = A[i].map((x, k) => `${x}×${B[k][j]}`).join(" + ");
      steps.push({
        note: `Row ${i + 1} of A meets column ${j + 1} of B: multiply the pairs and add. ${pairs} = <b>${full[i][j]}</b>, which goes in row ${i + 1}, column ${j + 1}.`,
        why: i === 0 && j === 0 ? "Each answer cell is one dot product of a row and a column." : "",
        view: { A, B, C: C.map((x) => x.slice()), i, j },
        calc: [`C[${i + 1},${j + 1}] = ${pairs}`, `= ${A[i].map((x, k) => x * B[k][j]).join(" + ")} = ${full[i][j]}`],
        metrics: [["Cell", `row ${i + 1}, column ${j + 1}`], ["Multiplications so far", (i * B[0].length + j + 1) * A[0].length]]
      });
    }
    steps.push({
      note: `Done: a ${A.length}×${A[0].length} times a ${B.length}×${B[0].length} gives a ${C.length}×${C[0].length}. The inner sizes disappear and the outer ones stay.`,
      why: "Order matters: B · A is usually a different size, or not allowed at all.",
      view: { A, B, C: full, i: -1, j: -1 },
      calc: [`(${A.length}×${A[0].length}) · (${B.length}×${B[0].length}) → ${C.length}×${C[0].length}`, `${C.length * C[0].length * A[0].length} multiplications in total`],
      metrics: [["Result", `${C.length}×${C[0].length}`], ["Multiplications", C.length * C[0].length * A[0].length]],
      deep: "Multiplying an n×n matrix by an n×n matrix takes n³ multiplications. A layer of a language model does this with n in the thousands, billions of times a day."
    });
    return { steps };
  },
  draw(v) {
    const A = mlMatrix(v.A, "A", { name: "A", d: 0, r: v.i >= 0 ? [v.i] : [], cls: v.bad ? "bad" : "" });
    const B = mlMatrix(v.B, "B", { name: "B", d: 0, c: v.j >= 0 ? [v.j] : [], cls: v.bad ? "bad" : "" });
    const C = v.C ? mlMatrix(v.C, "C", { name: "A · B", d: 0, cell: v.i >= 0 ? [[v.i, v.j]] : [] }) : `<div class="ml-mat ghost"><span class="ml-mat-n">${v.bad ? "no result" : "A · B"}</span></div>`;
    let pairs = "";
    if (v.i >= 0 && !v.bad) pairs = `<div class="ml-pairs">${v.A[v.i].map((x, k) => `<span class="ml-pair" data-k="pr${k}"><b>${x}</b>×<b>${v.B[k][v.j]}</b><i>${x * v.B[k][v.j]}</i></span>`).join('<span class="ml-plus">+</span>')}<span class="ml-plus">=</span><span class="ml-pair sum"><i>${v.C[v.i][v.j]}</i></span></div>`;
    if (v.bad) pairs = `<div class="ml-pairs bad">${v.A[0].map((x, k) => `<span class="ml-pair"><b>${x}</b>×<b>${v.B[k] ? v.B[k][0] : "?"}</b></span>`).join('<span class="ml-plus">+</span>')}</div>`;
    return mlStage([[`<div class="ml-mm"><div class="ml-mm-row">${A}<span class="ml-op">·</span>${B}<span class="ml-op">=</span>${C}</div>${pairs}</div>`, 1, "ml-pane-html"]]);
  }
};
ML_SIMS["dot-product"] = {
  title: "How much two arrows agree",
  engine: "maths",
  controls: [
    { k: "ang", type: "range", label: "Angle of b (degrees)", min: 0, max: 180, step: 15, def: 45 },
    { k: "lb", type: "range", label: "Length of b", min: 1, max: 4, step: 0.5, def: 3 }
  ],
  run(p) {
    const a = [4, 0], th = p.ang * Math.PI / 180, b = [p.lb * Math.cos(th), p.lb * Math.sin(th)].map((x) => +x.toFixed(4)), d = ML.dot(a, b), steps = [];
    const V = (o) => Object.assign({ a, b, stage: 0 }, o), f = (x) => mlNum(x, 2);
    steps.push({ note: `Two vectors: a = [${a.join(", ")}] and b = [${f(b[0])}, ${f(b[1])}]. Their <b>dot product</b> is one number that says how much they point the same way.`, view: V({}), calc: ["a · b = a₁×b₁ + a₂×b₂"] });
    steps.push({ note: `Multiply the first numbers: ${a[0]} × ${f(b[0])} = ${f(a[0] * b[0])}.`, view: V({ stage: 1 }), calc: [`${a[0]} × ${f(b[0])} = ${f(a[0] * b[0])}`] });
    steps.push({ note: `Multiply the second numbers: ${a[1]} × ${f(b[1])} = ${f(a[1] * b[1])}. Then add: a · b = <b>${f(d)}</b>.`, view: V({ stage: 2 }), calc: [`${a[1]} × ${f(b[1])} = ${f(a[1] * b[1])}`, `a · b = ${f(a[0] * b[0])} + ${f(a[1] * b[1])} = ${f(d)}`], metrics: [["a · b", f(d)]] });
    steps.push({
      note: `The same number has a picture: drop b's shadow onto a. The shadow is ${f(d / ML.norm(a))} long, and ${f(d / ML.norm(a))} × the length of a (${ML.norm(a)}) = ${f(d)}.`,
      why: "So a · b = |a| × |b| × cos(angle). When the arrows agree it is big, at a right angle it is 0, and when they disagree it is negative.",
      view: V({ stage: 3 }),
      calc: [`|a| × |b| × cos ${p.ang}° = ${ML.norm(a)} × ${p.lb} × ${f(Math.cos(th))} = ${f(ML.norm(a) * p.lb * Math.cos(th))}`],
      metrics: [["a · b", f(d)], ["cos(angle)", f(ML.cosine(a, b)), ""]]
    });
    [0, 45, 90, 135, 180].forEach((deg) => {
      const t = deg * Math.PI / 180, bb = [p.lb * Math.cos(t), p.lb * Math.sin(t)].map((x) => +x.toFixed(4)), dd = ML.dot(a, bb);
      steps.push({
        note: deg === 0 ? `Swing b round. Pointing the same way (0°): a · b = ${f(dd)}, the biggest it can be.` : deg === 90 ? `At 90° the shadow vanishes: a · b = ${f(Math.abs(dd) < 1e-9 ? 0 : dd)}. The arrows are unrelated.` : deg === 180 ? `Pointing opposite ways (180°): a · b = ${f(dd)}, as negative as it gets.` : `At ${deg}°: a · b = ${f(dd)}.`,
        why: deg === 180 ? 'Search engines and recommenders use exactly this: two things are "similar" when their vectors have a large dot product.' : "",
        view: V({ b: bb, stage: 3, sweep: deg }),
        calc: [`${a[0]} × ${f(bb[0])} + ${a[1]} × ${f(bb[1])} = ${f(Math.abs(dd) < 1e-9 ? 0 : dd)}`],
        metrics: [["Angle", deg + "°"], ["a · b", f(Math.abs(dd) < 1e-9 ? 0 : dd), dd > 1e-9 ? "ok" : dd < -1e-9 ? "bad" : ""]]
      });
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 560, H: 380, x: [-4.5, 5], y: [-1.2, 4.4] });
    let g = P.axes({ nx: 9, ny: 5 });
    const sh = ML.dot(v.a, v.b) / ML.norm(v.a);
    if (v.stage >= 3) {
      g += P.line("drop", v.b[0], v.b[1], sh, 0, "ml-res") + `<line data-k="shadow" class="ml-shadow${sh < 0 ? " neg" : ""}" x1="${P.X(0)}" y1="${P.Y(0)}" x2="${P.X(sh).toFixed(2)}" y2="${P.Y(0)}"/>`;
    }
    g += P.arrow("a", 0, 0, v.a[0], v.a[1], "a") + P.arrow("b", 0, 0, v.b[0], v.b[1], "b");
    g += P.text("al", v.a[0] - 0.2, -0.45, "a", "ml-lab a") + P.text("bl", v.b[0] * 1.1, v.b[1] * 1.1 + 0.2, "b", "ml-lab b");
    if (v.stage === 1) g += P.text("h1", v.b[0], -0.75, `${v.a[0]} × ${mlNum(v.b[0])}`, "ml-lab c");
    if (v.stage === 2) g += P.text("h1", v.b[0] / 2 + 1, v.b[1] + 0.3, `+ ${v.a[1]} × ${mlNum(v.b[1])}`, "ml-lab c");
    const d = ML.dot(v.a, v.b);
    return mlStage([[P.svg(g, "Dot product"), 1]]) + `<p class="ml-big tnum" data-num="1" data-k="dotv">a · b = ${mlNum(Math.abs(d) < 1e-9 ? 0 : d)}</p>`;
  }
};
ML_SIMS["probability"] = {
  title: "Run the experiment many times",
  engine: "stats",
  controls: [
    { k: "ev", type: "seg", label: "Experiment", opts: [["heads", "Coin: heads"], ["six", "Die: a six"], ["seven", "Two dice: total 7"]], def: "six" },
    { k: "n", type: "select", label: "Trials", opts: [["100", "100"], ["1000", "1,000"], ["5000", "5,000"]], def: "1000" },
    { k: "seed", type: "range", label: "Seed", min: 1, max: 20, def: 4 }
  ],
  run(p) {
    const n = +p.n, E = ML.EXPERIMENTS[p.ev], runs = ML.experiment(p.ev, n, p.seed), steps = [];
    const marks = [1, 2, 3, 5, 10, 20, 50, 100, 200, 500, 1e3, 2e3, 5e3].filter((m) => m <= n);
    const exact = p.ev === "heads" ? "1/2" : p.ev === "six" ? "1/6" : "6/36 = 1/6";
    marks.forEach((m, i) => {
      const r = runs[m - 1], hits = runs.slice(0, m).filter((x) => x.h).length, gap = Math.abs(r.freq - E.p);
      steps.push({
        note: i === 0 ? `The question: how likely is it that ${E.name}? Try it once: ${runs[0].o}. ${runs[0].h ? "A hit." : "Not a hit."} One try says almost nothing.` : m < 20 ? `After ${m} tries: ${hits} hits, so a share of ${mlPctS(r.freq)}. It still jumps about.` : `After ${nqFmtSafe(m)} tries: ${nqFmtSafe(hits)} hits, a share of ${mlPctS(r.freq)}. The true chance is ${exact} ≈ ${mlPctS(E.p)}.`,
        why: i === 0 ? "Probability is the share of times something happens if you could repeat it forever." : m === n ? "The share settles near the true chance as tries pile up: the law of large numbers. It never stops wobbling completely." : m === 100 ? "The gap between the share and the true chance shrinks roughly like 1 ÷ √(tries)." : "",
        view: { m, n, p: E.p, runs: runs.slice(Math.max(0, m - 40), m), path: runs.slice(0, m).map((x) => x.freq), ev: p.ev },
        calc: [`share = hits ÷ tries = ${hits} ÷ ${m} = ${mlNum(r.freq, 4)}`, `true chance = ${exact} = ${mlNum(E.p, 4)}`],
        metrics: [["Tries", nqFmtSafe(m)], ["Hits", nqFmtSafe(hits)], ["Share", mlPctS(r.freq)], ["True chance", mlPctS(E.p)], ["Gap", mlPctS(gap), gap > 0.05 ? "warn" : "ok"]]
      });
    });
    return { steps };
  },
  draw(v) {
    const tiles = `<div class="ml-tiles">${v.runs.map((x, i) => `<span class="ml-tile${x.h ? " hit" : ""}">${mlE(x.o)}</span>`).join("")}</div>`;
    const P = mlPlot({ W: 560, H: 300, x: [1, Math.max(10, v.n)], y: [0, 1], pad: [16, 16, 34, 44] });
    const LX = (x) => P.l + Math.log(x) / Math.log(Math.max(10, v.n)) * (P.r - P.l);
    let g = `<g class="ml-axes">${[0, 0.25, 0.5, 0.75, 1].map((y) => `<line class="ml-grid" x1="${P.l}" x2="${P.r}" y1="${P.Y(y)}" y2="${P.Y(y)}"/><text class="ml-tick" x="${P.l - 6}" y="${P.Y(y) + 4}" text-anchor="end">${y * 100}%</text>`).join("")}
      ${[1, 10, 100, 1e3, 5e3].filter((x) => x <= v.n).map((x) => `<text class="ml-tick" x="${LX(x)}" y="${P.b + 16}" text-anchor="middle">${x.toLocaleString("en-US")}</text>`).join("")}<text class="ml-axl" x="${P.r}" y="${P.H - 2}" text-anchor="end">tries (log scale)</text></g>`;
    g += `<line class="ml-true" x1="${P.l}" x2="${P.r}" y1="${P.Y(v.p)}" y2="${P.Y(v.p)}"/><text class="ml-lab c" x="${P.r - 4}" y="${P.Y(v.p) - 6}" text-anchor="end">true chance</text>`;
    const step = Math.max(1, Math.floor(v.path.length / 300));
    let d = "";
    v.path.forEach((f, i) => {
      if (i % step && i !== v.path.length - 1) return;
      d += (d ? "L" : "M") + LX(i + 1).toFixed(1) + " " + P.Y(f).toFixed(1);
    });
    g += `<path class="ml-curve a" d="${d}"/><circle data-k="head" class="ml-pt a" cx="${LX(v.m).toFixed(1)}" cy="${P.Y(v.path[v.m - 1]).toFixed(1)}" r="6"/>`;
    return mlStage([[tiles, 1, "ml-pane-html"], [P.svg(g, "Running share of hits"), 1.6]], "col");
  }
};
function nqFmtSafe(x) {
  return Math.round(x).toLocaleString("en-US");
}
function mlDays(p) {
  const r = ML.rng(p.seed * 104729);
  return Array.from({ length: 100 }, () => {
    const cloud = r() < p.cloud / 100;
    const rain = r() < (cloud ? p.rc : p.rs) / 100;
    return { cloud, rain };
  });
}
function mlGridPos(i, cols, x0, y0, gap) {
  return [x0 + i % cols * gap, y0 + Math.floor(i / cols) * gap];
}
ML_SIMS["conditional-probability"] = {
  title: "Rain, given clouds",
  engine: "stats",
  controls: [
    { k: "cloud", type: "range", label: "Cloudy mornings (%)", min: 10, max: 90, step: 5, def: 40 },
    { k: "rc", type: "range", label: "Rain on cloudy days (%)", min: 0, max: 100, step: 5, def: 60 },
    { k: "rs", type: "range", label: "Rain on clear days (%)", min: 0, max: 100, step: 5, def: 10 },
    { k: "seed", type: "range", label: "Seed", min: 1, max: 20, def: 2 }
  ],
  run(p) {
    const days = mlDays(p), steps = [], N = days.length;
    const rain = days.filter((d) => d.rain).length, cloud = days.filter((d) => d.cloud).length, both = days.filter((d) => d.cloud && d.rain).length;
    const pr = rain / N, prc = cloud ? both / cloud : 0, pcr = rain ? both / rain : 0;
    steps.push({ note: `A hundred days of weather. Dark tiles had a cloudy morning: ${cloud} of them.`, view: { days, mode: "all" }, calc: [`cloudy mornings: ${cloud} of ${N}`], metrics: [["Days", N], ["Cloudy mornings", cloud]] });
    steps.push({ note: `Drops mark the days it rained: ${rain} of 100. So the chance of rain on a random day is P(rain) = ${rain}/100 = ${mlPctS(pr, 0)}.`, view: { days, mode: "rain" }, calc: [`P(rain) = ${rain} ÷ ${N} = ${mlNum(pr, 2)}`], metrics: [["Rainy days", rain], ["P(rain)", mlPctS(pr, 0)]] });
    steps.push({ note: `Now you look outside and see clouds. Throw away every clear day: only the ${cloud} cloudy days are left to count.`, why: '"Given clouds" means: shrink the world to the cases where clouds happened, then count again.', view: { days, mode: "given-cloud" }, calc: [`new world: ${cloud} cloudy days`] });
    steps.push({
      note: `Among those ${cloud} cloudy days, ${both} had rain. So P(rain | cloudy) = ${both}/${cloud} = <b>${mlPctS(prc, 0)}</b>, against ${mlPctS(pr, 0)} on a random day.`,
      why: 'The bar "|" is read "given". Knowing something changes the chances.',
      view: { days, mode: "given-cloud", count: true },
      calc: [`P(rain | cloudy) = ${both} ÷ ${cloud} = ${mlNum(prc, 2)}`],
      metrics: [["Cloudy days", cloud], ["…that rained", both], ["P(rain | cloudy)", mlPctS(prc, 0)]]
    });
    steps.push({
      note: `Flip it round: of the ${rain} rainy days, ${both} began cloudy, so P(cloudy | rain) = ${both}/${rain} = <b>${mlPctS(pcr, 0)}</b>. Not the same number.`,
      why: "P(A | B) and P(B | A) are different questions. Mixing them up is one of the most common mistakes with chances.",
      view: { days, mode: "given-rain", count: true },
      calc: [`P(cloudy | rain) = ${both} ÷ ${rain} = ${mlNum(pcr, 2)}`, `P(rain | cloudy) = ${mlNum(prc, 2)}`],
      metrics: [["P(cloudy | rain)", mlPctS(pcr, 0)], ["P(rain | cloudy)", mlPctS(prc, 0)]],
      deep: "Both come from the same count of days with clouds and rain: P(A | B) = P(A and B) ÷ P(B). Bayes' theorem, next lesson, turns one into the other."
    });
    return { steps };
  },
  draw(v) {
    const W = 600, H = 380, gap = 34;
    const keep = (d) => v.mode === "given-cloud" ? d.cloud : v.mode === "given-rain" ? d.rain : true;
    let ki = 0, oi = 0, g = "";
    const kept = v.days.filter(keep).length;
    v.days.forEach((d, i) => {
      const k = keep(d);
      let x, y;
      if (v.mode === "all" || v.mode === "rain") {
        [x, y] = mlGridPos(i, 10, 40, 30, gap);
      } else if (k) {
        [x, y] = mlGridPos(ki++, 10, 40, 30, gap);
      } else {
        [x, y] = mlGridPos(oi++, 20, 400, 250, 9);
      }
      const hl = v.count && k && (v.mode === "given-cloud" && d.rain || v.mode === "given-rain" && d.cloud);
      const cls = `ml-day${d.cloud ? " cloud" : ""}${!k ? " gone" : ""}${hl ? " hit" : ""}`;
      const sz = k ? 26 : 7;
      g += `<rect data-k="d${i}" class="${cls}" x="${x}" y="${y}" width="${sz}" height="${sz}" rx="${k ? 5 : 2}"/>`;
      if (d.rain && v.mode !== "all" && k) g += `<path data-k="r${i}" class="ml-drop" d="M${x + 13} ${y + 6}C${x + 13} ${y + 6} ${x + 7} ${y + 14} ${x + 7} ${y + 17}A6 6 0 0 0 ${x + 19} ${y + 17}C${x + 19} ${y + 14} ${x + 13} ${y + 6} ${x + 13} ${y + 6}Z"/>`;
    });
    if (v.mode !== "all" && v.mode !== "rain") g += `<text class="ml-lab" x="400" y="238" text-anchor="start">set aside (${100 - kept} days)</text>`;
    const legend = `<div class="ml-legend"><span><i class="ml-sw cloud"></i>cloudy morning</span><span><i class="ml-sw clear"></i>clear morning</span><span><i class="ml-sw drop"></i>rained</span>${v.count ? '<span><i class="ml-sw hit"></i>counted</span>' : ""}</div>`;
    return mlStage([[`<svg class="ml-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="100 days">${g}</svg>${legend}`, 1, "ml-pane-html"]]);
  }
};
ML_SIMS["bayes"] = {
  title: "A positive test, counted on 1,000 people",
  engine: "maths",
  controls: [
    { k: "prev", type: "range", label: "People who have the illness (%)", min: 0.5, max: 30, step: 0.5, def: 2, fmt: (x) => x + "%" },
    { k: "sens", type: "range", label: "Test catches the illness (%)", min: 50, max: 100, step: 1, def: 95, fmt: (x) => x + "%" },
    { k: "fp", type: "range", label: "Healthy people wrongly flagged (%)", min: 0, max: 20, step: 0.5, def: 5, fmt: (x) => x + "%" }
  ],
  run(p) {
    const B = ML.bayesCounts(1e3, p.prev / 100, p.sens / 100, p.fp / 100), steps = [];
    steps.push({ note: "A town of 1,000 people. A test for an illness comes back <b>positive</b> for you. How worried should you be?", why: 'Most people guess "the test is 95% accurate, so 95%". Counting shows why that is wrong.', view: { B, stage: 0 }, metrics: [["People", "1,000"]] });
    steps.push({ note: `${p.prev}% have the illness: ${B.ill} people.`, view: { B, stage: 1 }, calc: [`1,000 × ${p.prev}% = ${B.ill}`], metrics: [["Ill", B.ill], ["Healthy", B.well]] });
    steps.push({
      note: `Test everyone. It catches ${p.sens}% of the ill (${B.tp} people), but it also wrongly flags ${p.fp}% of the healthy: <b>${B.fp}</b> people.`,
      why: "There are far more healthy people, so even a small false-alarm rate makes a big crowd.",
      view: { B, stage: 2 },
      calc: [`true positives: ${B.ill} × ${p.sens}% = ${B.tp}`, `false positives: ${B.well} × ${p.fp}% = ${B.fp}`],
      metrics: [["Ill and flagged", B.tp, "ok"], ["Healthy but flagged", B.fp, "bad"]]
    });
    steps.push({
      note: `You are one of the ${B.pos} flagged people. Of them only ${B.tp} are ill. So the chance you are ill is ${B.tp}/${B.pos} = <b>${mlPctS(B.posterior)}</b>.`,
      why: B.posterior < 0.5 ? "When an illness is rare, most positives are false alarms. A second, independent test is the usual fix." : "With a common illness or a very clean test, a positive is strong evidence.",
      view: { B, stage: 3 },
      calc: [`P(ill | positive) = ${B.tp} ÷ (${B.tp} + ${B.fp}) = ${mlNum(B.posterior, 3)}`],
      metrics: [["Flagged", B.pos], ["Really ill", B.tp], ["P(ill | positive)", mlPctS(B.posterior), B.posterior < 0.5 ? "warn" : "ok"]]
    });
    steps.push({
      note: `Bayes' theorem is the same count written as a formula: P(ill | +) = P(+ | ill) × P(ill) ÷ P(+). It gives ${mlPctS(B.formula)}${Math.abs(B.formula - B.posterior) > 5e-4 ? " (counting whole people rounds it slightly)" : ""}.`,
      why: "A spam filter does this for every word in an email: how likely is spam, given that this word appeared?",
      view: { B, stage: 3, formula: true },
      calc: [`= ${p.sens / 100} × ${p.prev / 100} ÷ (${p.sens / 100} × ${p.prev / 100} + ${p.fp / 100} × ${mlNum(1 - p.prev / 100, 3)})`, `= ${mlNum(B.formula, 4)}`],
      metrics: [["Bayes formula", mlPctS(B.formula)], ["Counted", mlPctS(B.posterior)]],
      deep: "P(ill) is called the prior (what you believed before the test), P(+ | ill) the likelihood, and P(ill | +) the posterior. Naive Bayes classifiers in the Algorithms track are built on this one formula."
    });
    return { steps };
  },
  draw(v) {
    const { B, stage } = v, W = 640, H = 330, cols = 40, s = 7.4;
    let g = "", iPos = 0, iNeg = 0;
    for (let i = 0; i < B.pop; i++) {
      const ill = i < B.ill, pos = ill ? i < B.tp : i - B.ill < B.fp;
      let x, y, sz = s;
      if (stage < 3) {
        x = 12 + i % cols * (s + 1.4);
        y = 14 + Math.floor(i / cols) * (s + 1.4);
      } else if (pos) {
        const j = iPos++, cols2 = B.pos > 150 ? 16 : 10, big = B.pos > 150 ? 9 : 15;
        x = 410 + j % cols2 * (big + 3);
        y = 14 + Math.floor(j / cols2) * (big + 3);
        sz = big;
      } else {
        const j = iNeg++;
        x = 12 + j % cols * (s + 0.6);
        y = 14 + Math.floor(j / cols) * (s + 0.6);
      }
      const cls = "ml-person" + (stage >= 1 && ill ? " ill" : "") + (stage >= 2 && pos ? " pos" : "") + (stage >= 3 && !pos ? " gone" : "");
      g += `<rect data-k="h${i}" class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${sz}" height="${sz}" rx="${sz > 10 ? 3 : 2}"/>`;
    }
    if (stage >= 3) g += `<text class="ml-lab" x="410" y="${H - 8}" text-anchor="start">flagged: ${B.pos} people</text>`;
    const legend = `<div class="ml-legend"><span><i class="ml-sw ill"></i>ill</span><span><i class="ml-sw well"></i>healthy</span>${stage >= 2 ? '<span><i class="ml-sw pos"></i>test says positive</span>' : ""}</div>`;
    return mlStage([[`<svg class="ml-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="1,000 people">${g}</svg>${legend}`, 1, "ml-pane-html"]]) + (v.formula ? `<p class="ml-big tnum">P(ill | +) = ${mlPctS(B.formula)}</p>` : "");
  }
};
var ML_DELIVERY = [22, 25, 27, 28, 30, 31, 33, 35, 38];
ML_SIMS["mean-median-variance"] = {
  title: "Nine deliveries and one late one",
  engine: "maths",
  controls: [{ k: "late", type: "seg", label: "A tenth delivery", opts: [["0", "None"], ["40", "40 min"], ["75", "75 min"], ["140", "140 min"]], def: "75" }],
  run(p) {
    const late = +p.late, xs = late ? [...ML_DELIVERY.slice(0, 4), late, ...ML_DELIVERY.slice(4)] : ML_DELIVERY.slice(), steps = [];
    const m = ML.mean(xs), md = ML.median(xs), vr = ML.variance(xs), base = ML.mean(ML_DELIVERY), bmd = ML.median(ML_DELIVERY);
    const sorted = [...xs].sort((a, b) => a - b), n = xs.length;
    steps.push({ note: `${n} deliveries, in the order they happened (minutes): ${xs.join(", ")}.`, view: { xs, stage: 0 }, calc: [`n = ${n}`] });
    steps.push({
      note: `The <b>mean</b> (the average) adds them up and divides: ${ML.sum(xs)} ÷ ${n} = <b>${mlNum(m, 1)}</b> minutes. It is the point where the dots would balance on a see-saw.`,
      why: late ? `Without the ${late}-minute delivery the mean was ${mlNum(base, 1)}. One value dragged it.` : "The mean uses every value, so every value pulls on it.",
      view: { xs, stage: 1, m },
      calc: [`mean = (${xs.join(" + ")}) ÷ ${n} = ${mlNum(m, 2)}`],
      metrics: [["Mean", mlNum(m, 1) + " min"]]
    });
    steps.push({
      note: `The <b>median</b> lines them up in order and takes the middle${n % 2 ? "" : " (the average of the two middle values)"}: <b>${mlNum(md, 1)}</b> minutes.`,
      why: late ? `It was ${mlNum(bmd, 1)} without the late delivery. The median barely moves, because the late one only counts as "one more on the right".` : "Half the deliveries were quicker than the median and half slower.",
      view: { xs, stage: 2, m, md, sorted: true },
      calc: [`sorted: ${sorted.join(", ")}`, `middle → ${mlNum(md, 1)}`],
      metrics: [["Mean", mlNum(m, 1) + " min"], ["Median", mlNum(md, 1) + " min"]]
    });
    steps.push({ note: "How spread out are they? Measure how far each delivery is from the mean.", view: { xs, stage: 3, m, md, sorted: true }, calc: sorted.slice(0, 4).map((x) => `${x} − ${mlNum(m, 1)} = ${mlNum(x - m, 1)}`).concat(["…"]) });
    steps.push({
      note: `Square each distance (so minus signs don't cancel) and average the squares: the <b>variance</b> is ${mlNum(vr, 1)} minutes².`,
      why: late >= 75 ? "Squaring makes far-away values count much more: the late delivery's square is bigger than all the others together." : "Big distances count more than small ones because they are squared.",
      view: { xs, stage: 4, m, md, sorted: true },
      calc: [`variance = average of (x − mean)² = ${mlNum(vr, 2)}`, `biggest square: ${mlNum(Math.max(...xs.map((x) => (x - m) ** 2)), 1)}`],
      metrics: [["Mean", mlNum(m, 1)], ["Median", mlNum(md, 1)], ["Variance", mlNum(vr, 1)]],
      deep: 'The units of variance are "minutes squared", which is hard to picture. The next lesson takes the square root to get back to minutes: the standard deviation.'
    });
    return { steps };
  },
  draw(v) {
    const lo = 15, hi = Math.max(45, ...v.xs) + 5, P = mlPlot({ W: 640, H: 330, x: [lo, hi], y: [0, 10], pad: [20, 20, 36, 20] });
    let g = `<g class="ml-axes"><line class="ml-grid zero" x1="${P.l}" x2="${P.r}" y1="${P.Y(2)}" y2="${P.Y(2)}"/>`;
    for (let t = Math.ceil(lo / 10) * 10; t <= hi; t += hi > 100 ? 20 : 10) g += `<text class="ml-tick" x="${P.X(t)}" y="${P.Y(2) + 18}" text-anchor="middle">${t}</text>`;
    g += `<text class="ml-axl" x="${P.r}" y="${P.Y(2) + 34}" text-anchor="end">minutes</text></g>`;
    const order = v.sorted ? [...v.xs.keys()].sort((a, b) => v.xs[a] - v.xs[b]) : [...v.xs.keys()];
    const rank = {};
    order.forEach((ix, r) => rank[ix] = r);
    v.xs.forEach((x, i) => {
      const cy = v.sorted ? 2.6 + rank[i] % 2 * 0 : 2.6;
      const isLate = !ML_DELIVERY.includes(x) || v.xs.length > 9 && i === 4;
      if (v.stage >= 4) {
        const real = Math.abs(P.X(x) - P.X(v.m)), side = Math.min(real, 230), x0 = x < v.m ? P.X(v.m) - side : P.X(v.m);
        g += `<rect data-k="sq${i}" class="ml-sq${isLate ? " late" : ""}" x="${x0.toFixed(1)}" y="${(P.Y(cy) - side).toFixed(1)}" width="${side.toFixed(1)}" height="${side.toFixed(1)}"/>`;
        if (real > 230) g += `<text class="ml-lab b" x="${(x0 + side / 2).toFixed(1)}" y="${(P.Y(cy) - side + 22).toFixed(1)}" text-anchor="middle">${mlNum((x - v.m) ** 2, 0)} min²: too big to draw</text>`;
      }
      if (v.stage >= 3) g += P.line("dv" + i, x, cy + 0.25 * (rank[i] % 3), v.m, cy + 0.25 * (rank[i] % 3), "ml-res");
      g += P.dot("x" + i, x, cy, "ml-pt" + (isLate ? " b" : ""), 7);
      if (v.stage === 0 || v.sorted && v.stage === 2) g += `<text data-k="xl${i}" class="ml-tick" x="${P.X(x).toFixed(1)}" y="${(P.Y(cy) - 12 - (v.sorted ? rank[i] % 2 * 12 : i % 2 * 12)).toFixed(1)}" text-anchor="middle">${x}</text>`;
    });
    if (v.stage >= 1) {
      g += `<path data-k="fulcrum" class="ml-fulcrum" d="M${P.X(v.m).toFixed(1)} ${P.Y(2)}l-9 14h18z"/>` + P.text("ml", v.m, 8.4, `mean ${mlNum(v.m, 1)}`, "ml-lab a");
      g += P.line("mline", v.m, 2, v.m, 8, "ml-mark a");
    }
    if (v.stage >= 2) {
      g += P.line("mdline", v.md, 2, v.md, 7.2, "ml-mark b") + P.text("mdl", v.md, 7.5, `median ${mlNum(v.md, 1)}`, "ml-lab b");
    }
    return mlStage([[P.svg(g, "Delivery times"), 1]]);
  }
};
ML_SIMS["standard-deviation"] = {
  title: "Two cafés, same average, different spread",
  engine: "stats",
  controls: [
    { k: "sb", type: "range", label: "Spread of café B (minutes)", min: 0.5, max: 3.5, step: 0.5, def: 2.5 },
    { k: "n", type: "seg", label: "Orders each", opts: [["12", "12"], ["40", "40"]], def: "12" },
    { k: "seed", type: "range", label: "Seed", min: 1, max: 20, def: 5 }
  ],
  run(p) {
    const wait = (sd, seed) => ML.normalSample(n, 8, sd, seed).map((x) => +Math.max(0.5, x).toFixed(1));
    const n = +p.n, A = wait(0.8, p.seed), Bv = wait(p.sb, p.seed + 100), steps = [];
    const S = (xs) => ({ m: ML.mean(xs), v: ML.variance(xs), s: ML.std(xs), s1: ML.std(xs, 1), in1: xs.filter((x) => Math.abs(x - ML.mean(xs)) <= ML.std(xs)).length });
    const a = S(A), b = S(Bv);
    steps.push({ note: `Two cafés, ${n} coffee orders each, waiting times in minutes. Café A averages ${mlNum(a.m, 1)} min, café B ${mlNum(b.m, 1)} min. ${Math.abs(a.m - b.m) < 0.75 ? "Nearly the same average." : "Close averages."} ${b.s > a.s * 1.5 ? "Yet B feels much less predictable." : b.s < a.s / 1.5 ? "Yet B feels even steadier than A." : "Do their waits feel different?"}`, view: { A, Bv, a, b, stage: 0 }, metrics: [["Mean A", mlNum(a.m, 1)], ["Mean B", mlNum(b.m, 1)]] });
    steps.push({ note: `Variance (last lesson) measures that: average squared distance from the mean. A: ${mlNum(a.v, 2)} min², B: ${mlNum(b.v, 2)} min².`, view: { A, Bv, a, b, stage: 1 }, calc: [`var A = ${mlNum(a.v, 3)}`, `var B = ${mlNum(b.v, 3)}`] });
    steps.push({
      note: `Take the square root to get back to minutes: the <b>standard deviation</b>. A: <b>${mlNum(a.s, 2)}</b> min, B: <b>${mlNum(b.s, 2)}</b> min. Read it as "a typical order is about this far from the average".`,
      why: "Standard deviation has the same units as the data, so you can draw it on the same ruler.",
      view: { A, Bv, a, b, stage: 2 },
      calc: [`σ A = √${mlNum(a.v, 3)} = ${mlNum(a.s, 3)}`, `σ B = √${mlNum(b.v, 3)} = ${mlNum(b.s, 3)}`],
      metrics: [["σ A", mlNum(a.s, 2) + " min"], ["σ B", mlNum(b.s, 2) + " min"]]
    });
    steps.push({
      note: `Shade one standard deviation either side of each mean. ${a.in1} of A's ${n} orders fall inside, and ${b.in1} of B's.`,
      why: "For bell-shaped data about two thirds land within one standard deviation. The next lesson shows why.",
      view: { A, Bv, a, b, stage: 3 },
      calc: [`A within ±1σ: ${a.in1}/${n} = ${mlPctS(a.in1 / n, 0)}`, `B within ±1σ: ${b.in1}/${n} = ${mlPctS(b.in1 / n, 0)}`],
      metrics: [["A within 1σ", mlPctS(a.in1 / n, 0)], ["B within 1σ", mlPctS(b.in1 / n, 0)]]
    });
    steps.push({
      note: `One detail: these ${n} orders are a <b>sample</b>, not every order ever. Dividing by n − 1 instead of n corrects for that: B's sample standard deviation is ${mlNum(b.s1, 2)} instead of ${mlNum(b.s, 2)}.`,
      why: "A sample's own mean sits closer to its points than the true mean does, so dividing by n slightly underestimates the spread.",
      view: { A, Bv, a, b, stage: 3 },
      calc: [`B: √(Σ(x − mean)² ÷ ${n}) = ${mlNum(b.s, 3)}`, `B: √(Σ(x − mean)² ÷ ${n - 1}) = ${mlNum(b.s1, 3)}`],
      metrics: [["σ B (÷ n)", mlNum(b.s, 3)], ["s B (÷ n − 1)", mlNum(b.s1, 3)]],
      deep: "NumPy's <code>np.std(x)</code> divides by n; pandas' <code>Series.std()</code> divides by n − 1. The same data gives two different answers, and both are documented."
    });
    return { steps };
  },
  draw(v) {
    const all = [...v.A, ...v.Bv], lo = Math.min(0, ...all) - 1, hi = Math.max(12, ...all) + 1, P = mlPlot({ W: 640, H: 320, x: [lo, hi], y: [0, 4], pad: [14, 20, 34, 64] });
    let g = P.axes({ nx: 8, ny: 1, xl: "minutes", noy: true });
    [["A", v.A, v.a, 2.9, "a"], ["B", v.Bv, v.b, 1.1, "b"]].forEach(([nm, xs, s, y, c]) => {
      if (v.stage >= 3) g += `<rect data-k="band${nm}" class="ml-band ${c}" x="${P.X(s.m - s.s).toFixed(1)}" y="${P.Y(y + 0.6).toFixed(1)}" width="${(P.X(s.m + s.s) - P.X(s.m - s.s)).toFixed(1)}" height="${(P.Y(y - 0.6) - P.Y(y + 0.6)).toFixed(1)}"/>`;
      g += `<text class="ml-lab ${c}" x="${P.l - 10}" y="${P.Y(y) + 4}" text-anchor="end">café ${nm}</text>`;
      xs.forEach((x, i) => {
        g += P.dot(nm + i, x, y + (i * 7 % 5 - 2) * 0.09, "ml-pt " + c, 5);
        if (v.stage >= 1 && v.stage < 3) g += P.line(nm + "d" + i, x, y + (i * 7 % 5 - 2) * 0.09, s.m, y + (i * 7 % 5 - 2) * 0.09, "ml-res");
      });
      g += P.line(nm + "m", s.m, y - 0.7, s.m, y + 0.7, "ml-mark " + c);
      if (v.stage >= 2) {
        g += P.line(nm + "sL", s.m - s.s, y + 0.75, s.m + s.s, y + 0.75, "ml-span " + c) + P.text(nm + "st", s.m, y + 0.88, `σ = ${mlNum(s.s, 2)}`, "ml-lab " + c);
      }
    });
    return mlStage([[P.svg(g, "Two spreads"), 1]]);
  }
};
ML_SIMS["normal-distribution"] = {
  title: "Heights pile up into a bell",
  engine: "stats",
  controls: [
    { k: "mu", type: "range", label: "Average height (cm)", min: 150, max: 185, step: 1, def: 170 },
    { k: "sd", type: "range", label: "Standard deviation (cm)", min: 3, max: 12, step: 1, def: 7 },
    { k: "n", type: "select", label: "People", opts: [["500", "500"], ["2000", "2,000"], ["10000", "10,000"]], def: "2000" },
    { k: "seed", type: "range", label: "Seed", min: 1, max: 20, def: 1 }
  ],
  run(p) {
    const n = +p.n, xs = ML.normalSample(n, p.mu, p.sd, p.seed), lo = p.mu - 4 * p.sd, hi = p.mu + 4 * p.sd, bins = 32, w = (hi - lo) / bins, steps = [];
    const marks = [10, 50, 200, 1e3, n].filter((m, i, a) => m <= n && a.indexOf(m) === i);
    marks.forEach((m, i) => {
      const part = xs.slice(0, m), h = ML.histogram(part, lo, hi, bins), mm = ML.mean(part), ss = ML.std(part);
      steps.push({
        note: i === 0 ? `Measure people one by one and drop each height into a bin ${mlNum(w, 1)} cm wide. After ${m} people the pile is lumpy.` : m === n ? `All ${nqFmtSafe(n)} people. The pile has taken the famous <b>bell shape</b>, centred on the average.` : `${nqFmtSafe(m)} people. A shape is appearing: most heights sit near the middle, few at the edges.`,
        why: i === 0 ? "Many small, independent causes added together (genes, food, sleep…) tend to make this bell shape." : m === n ? "That bell is the normal distribution. Two numbers describe it fully: its mean and its standard deviation." : "",
        view: { h, m, lo, hi, w, mu: p.mu, sd: p.sd, stage: m === n ? 1 : 0 },
        calc: [`mean so far = ${mlNum(mm, 2)} cm`, `standard deviation so far = ${mlNum(ss, 2)} cm`],
        metrics: [["People", nqFmtSafe(m)], ["Mean", mlNum(mm, 1) + " cm"], ["Std dev", mlNum(ss, 1) + " cm"]]
      });
    });
    const within = (k) => xs.filter((x) => Math.abs(x - p.mu) <= k * p.sd).length / n;
    [1, 2, 3].forEach((k) => {
      const share = within(k), exact = ML.normCdf(k) - ML.normCdf(-k);
      steps.push({
        note: `Within ${k} standard deviation${k > 1 ? "s" : ""} of the average (${p.mu - k * p.sd} to ${p.mu + k * p.sd} cm): <b>${mlPctS(share)}</b> of these people. The perfect bell says ${mlPctS(exact)}.`,
        why: k === 1 ? "About 68% within one, 95% within two, 99.7% within three: the 68-95-99.7 rule." : k === 3 ? "So a value more than three standard deviations away is rare. Anomaly detectors use exactly this test." : "",
        view: { h: ML.histogram(xs, lo, hi, bins), m: n, lo, hi, w, mu: p.mu, sd: p.sd, stage: 1, band: k },
        calc: [`counted: ${nqFmtSafe(Math.round(share * n))} ÷ ${nqFmtSafe(n)} = ${mlNum(share, 4)}`, `normal curve: ${mlNum(exact, 4)}`],
        metrics: [[`Within ${k}σ (counted)`, mlPctS(share)], [`Within ${k}σ (bell)`, mlPctS(exact)]]
      });
    });
    return { steps };
  },
  draw(v) {
    const ymax = Math.max(...v.h, 1, v.m * v.w * ML.normPdf(v.mu, v.mu, v.sd)) * 1.1, P = mlPlot({ W: 640, H: 340, x: [v.lo, v.hi], y: [0, ymax], pad: [16, 16, 36, 50] });
    let g = P.axes({ nx: 8, ny: 4, xl: "height (cm)", yl: "people" });
    if (v.band) g += `<rect data-k="band" class="ml-band a" x="${P.X(v.mu - v.band * v.sd).toFixed(1)}" y="${P.t}" width="${(P.X(v.mu + v.band * v.sd) - P.X(v.mu - v.band * v.sd)).toFixed(1)}" height="${P.b - P.t}"/>`;
    v.h.forEach((c, i) => {
      const x0 = v.lo + i * v.w, mid = x0 + v.w / 2, inBand = v.band && Math.abs(mid - v.mu) <= v.band * v.sd;
      g += `<rect data-k="b${i}" class="ml-bar${inBand ? " on" : ""}" x="${(P.X(x0) + 1).toFixed(1)}" y="${P.Y(c).toFixed(1)}" width="${(P.X(x0 + v.w) - P.X(x0) - 2).toFixed(1)}" height="${(P.b - P.Y(c)).toFixed(1)}"/>`;
    });
    if (v.stage >= 1) g += P.curve((x) => v.m * v.w * ML.normPdf(x, v.mu, v.sd), "bell", "ml-curve a", 120);
    return mlStage([[P.svg(g, "Histogram of heights"), 1]]);
  }
};
ML_SIMS["derivatives"] = {
  title: "Zoom in until the curve is straight",
  engine: "maths",
  controls: [
    { k: "fn", type: "seg", label: "Curve", opts: Object.entries(ML.FUNCS).map(([k, F]) => [k, F.name]), def: "square" },
    { k: "x", type: "range", label: "Point x", min: -2, max: 2, step: 0.25, def: 1 }
  ],
  run(p) {
    const F = ML.FUNCS[p.fn], x = p.x, d = F.d(x), steps = [];
    steps.push({ note: `The curve y = ${F.tex}. At x = ${x} it is at height ${mlNum(F.f(x), 3)}. How steep is it right there?`, why: "A straight line has one slope everywhere. A curve has a different steepness at every point.", view: { x, h: null, fn: p.fn }, metrics: [["x", x], ["y", mlNum(F.f(x), 3)]] });
    [2, 1, 0.5, 0.1, 0.01].forEach((h, i) => {
      const s = ML.secant(F.f, x, h);
      steps.push({
        note: `Draw a straight line to a second point ${h} further along. Its slope is rise ÷ run = ${mlNum(F.f(x + h) - F.f(x), 4)} ÷ ${h} = <b>${mlNum(s, 4)}</b>.`,
        why: i === 0 ? "Two points far apart give only the average steepness between them." : i === 4 ? "As the gap shrinks, the slope stops changing: it settles on one number." : "",
        view: { x, h, fn: p.fn },
        calc: [`slope = (f(${mlNum(x + h, 3)}) − f(${x})) ÷ ${h}`, `= (${mlNum(F.f(x + h), 4)} − ${mlNum(F.f(x), 4)}) ÷ ${h} = ${mlNum(s, 4)}`],
        metrics: [["Gap h", h], ["Slope of the line", mlNum(s, 4)], ["Exact slope", mlNum(d, 4)], ["Difference", mlNum(Math.abs(s - d), 4)]]
      });
    });
    steps.push({
      note: `That number is the <b>derivative</b>: the slope at exactly x = ${x}. For y = ${F.tex} the rule is ${F.dtex}, which gives <b>${mlNum(d, 4)}</b> here.`,
      why: Math.abs(d) < 1e-9 ? "A slope of 0 means flat: a top or a bottom. Training a model is a hunt for the flat bottom of a curve." : d > 0 ? "Positive: going right, the curve climbs." : "Negative: going right, the curve falls.",
      view: { x, h: 0, fn: p.fn },
      calc: [`f'(x) = ${F.dtex}`, `f'(${x}) = ${mlNum(d, 4)}`],
      metrics: [["Derivative", mlNum(d, 4)]]
    });
    const xs = [F.lo * 0.8, F.lo * 0.4, 0, F.hi * 0.4, F.hi * 0.8].map((t) => +t.toFixed(2));
    xs.forEach((t) => {
      const dd = F.d(t);
      steps.push({ note: `Slide along the curve. At x = ${t} the slope is ${mlNum(dd, 3)}: ${Math.abs(dd) < 0.05 ? "flat" : dd > 0 ? "uphill" : "downhill"}.`, view: { x: t, h: 0, fn: p.fn }, calc: [`f'(${t}) = ${mlNum(dd, 4)}`], metrics: [["x", t], ["Slope", mlNum(dd, 3), Math.abs(dd) < 0.05 ? "ok" : ""]] });
    });
    return { steps };
  },
  draw(v) {
    const F = ML.FUNCS[v.fn], ys = [];
    for (let i = 0; i <= 60; i++) ys.push(F.f(F.lo + (F.hi - F.lo) * i / 60));
    const P = mlPlot({ W: 600, H: 380, x: [F.lo, F.hi], y: [Math.min(...ys) - 0.8, Math.max(...ys) + 0.8], clip: true });
    let g = P.axes({ nx: 7, ny: 6 }) + P.curve(F.f, "f", "ml-curve");
    const x = v.x, y = F.f(x);
    if (v.h) {
      const x2 = x + v.h, y2 = F.f(x2), s = (y2 - y) / v.h, span = F.hi - F.lo;
      g += P.line("sec", x - span, y - span * s, x + span, y + span * s, "ml-fit b") + P.dot("q", x2, y2, "ml-pt b", 6) + P.line("run", x, y, x2, y, "ml-res") + P.line("rise", x2, y, x2, y2, "ml-res");
    } else {
      const s = F.d(x), span = F.hi - F.lo;
      g += P.line("sec", x - span, y - span * s, x + span, y + span * s, "ml-fit a") + P.dot("q", x, y, "ml-pt b", 0);
      g += P.line("run", x, y, x, y, "ml-res") + P.line("rise", x, y, x, y, "ml-res");
    }
    g += P.dot("p", x, y, "ml-pt a", 7);
    return mlStage([[P.svg(g, "A curve and a slope"), 1]]);
  }
};
function mlHeat(P, S, k, n = 36) {
  let g = "", lo = Infinity, hi = -Infinity;
  const v = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = P.x0 + (i + 0.5) * (P.x1 - P.x0) / n, y = P.y0 + (j + 0.5) * (P.y1 - P.y0) / n, z = S.f(x, y);
    v.push([i, j, z]);
    lo = Math.min(lo, z);
    hi = Math.max(hi, z);
  }
  const cw = (P.r - P.l) / n, ch = (P.b - P.t) / n, sorted = v.map((x) => x[2]).sort((a, b) => a - b), rank = (z) => {
    let a = 0, b = sorted.length;
    while (a < b) {
      const m = a + b >> 1;
      if (sorted[m] < z) a = m + 1;
      else b = m;
    }
    return a / sorted.length;
  };
  v.forEach(([i, j, z]) => {
    const t = rank(z);
    g += `<rect class="ml-heat" x="${(P.l + i * cw).toFixed(1)}" y="${(P.b - (j + 1) * ch).toFixed(1)}" width="${(cw + 0.4).toFixed(1)}" height="${(ch + 0.4).toFixed(1)}" style="opacity:${(0.04 + 0.5 * (1 - t) ** 1.6).toFixed(3)}"/>`;
  });
  return `<g data-k="${k}" class="ml-heatmap">${g}</g>`;
}
ML_SIMS["partial-derivatives"] = {
  title: "One slope per direction",
  engine: "maths",
  controls: [
    { k: "x", type: "range", label: "Point x", min: -1.5, max: 2.5, step: 0.5, def: 2 },
    { k: "y", type: "range", label: "Point y", min: -1.5, max: 1.5, step: 0.5, def: 1 }
  ],
  run(p) {
    const S = ML.BOWL, x = p.x, y = p.y, fx = S.dx(x, y), fy = S.dy(x, y), h = 1e-4, nx = (S.f(x + h, y) - S.f(x - h, y)) / (2 * h), ny = (S.f(x, y + h) - S.f(x, y - h)) / (2 * h), steps = [];
    steps.push({ note: `A surface with two inputs: f(x, y) = ${S.tex}. Seen from above, darker means lower. We stand at (${mlNum(x)}, ${mlNum(y)}), height ${mlNum(S.f(x, y), 3)}.`, why: `A model's error depends on many numbers at once, so its "curve" is really a surface like this one, in many directions.`, view: { x, y, cut: null }, metrics: [["Height", mlNum(S.f(x, y), 3)]] });
    steps.push({ note: `Freeze y at ${mlNum(y)} and walk only in the x direction. The surface becomes an ordinary curve, f(x, ${mlNum(y)}).`, view: { x, y, cut: "x" }, calc: [`f(x, ${y}) = x² + ${mlNum(2 * y * y)} + ${y}x − 2x`] });
    steps.push({
      note: `Its slope at x = ${mlNum(x)} is the <b>partial derivative</b> ∂f/∂x = ${S.dxtex} = <b>${mlNum(fx, 3)}</b>.`,
      why: '"Partial" because only one input moves; the others are held still.',
      view: { x, y, cut: "x", tan: true },
      calc: [`∂f/∂x = ${S.dxtex} = 2×${x} + ${y} − 2 = ${mlNum(fx, 4)}`, `check, tiny step: ${mlNum(nx, 4)}`],
      metrics: [["∂f/∂x", mlNum(fx, 3)]]
    });
    steps.push({ note: `Now freeze x at ${mlNum(x)} and walk in the y direction: another curve, f(${mlNum(x)}, y).`, view: { x, y, cut: "y" }, calc: [`f(${x}, y) = ${mlNum(x * x - 2 * x)} + 2y² + ${x}y`] });
    steps.push({
      note: `Its slope is ∂f/∂y = ${S.dytex} = <b>${mlNum(fy, 3)}</b>.`,
      why: "One partial derivative per input. A model with a million weights has a million of them, and backpropagation computes them all in one pass.",
      view: { x, y, cut: "y", tan: true },
      calc: [`∂f/∂y = ${S.dytex} = 4×${y} + ${x} = ${mlNum(fy, 4)}`, `check, tiny step: ${mlNum(ny, 4)}`],
      metrics: [["∂f/∂x", mlNum(fx, 3)], ["∂f/∂y", mlNum(fy, 3)]],
      deep: '"Check, tiny step" nudges x (or y) by 0.0001 each way and measures the change. It matches the rule, which is how libraries test their derivative code (a "gradient check").'
    });
    return { steps };
  },
  draw(v) {
    const S = ML.BOWL, P = mlPlot({ W: 400, H: 380, x: [-2.5, 3], y: [-2, 2], clip: true });
    let g = mlHeat(P, S, "heat") + P.axes({ nx: 5, ny: 4, xl: "x", yl: "y" });
    if (v.cut === "x") g += P.line("cut", -2.5, v.y, 3, v.y, "ml-cut");
    else if (v.cut === "y") g += P.line("cut", v.x, -2, v.x, 2, "ml-cut");
    else g += P.line("cut", v.x, v.y, v.x, v.y, "ml-cut");
    g += P.dot("p", v.x, v.y, "ml-pt a", 7);
    let side = "";
    if (v.cut) {
      const along = v.cut === "x", fn = (t) => along ? S.f(t, v.y) : S.f(v.x, t), lo = along ? -2.5 : -2, hi = along ? 3 : 2, at = along ? v.x : v.y;
      const ys = [];
      for (let i = 0; i <= 40; i++) ys.push(fn(lo + (hi - lo) * i / 40));
      const Q = mlPlot({ W: 360, H: 380, x: [lo, hi], y: [Math.min(...ys) - 1, Math.max(...ys) + 1], clip: true });
      let q = Q.axes({ nx: 5, ny: 5, xl: along ? "x" : "y", yl: "f" }) + Q.curve(fn, "slice", "ml-curve");
      const s = along ? S.dx(v.x, v.y) : S.dy(v.x, v.y), y0 = fn(at), span = hi - lo;
      if (v.tan) q += Q.line("tan", at - span, y0 - span * s, at + span, y0 + span * s, "ml-fit a");
      q += Q.dot("sp", at, y0, "ml-pt a", 7);
      side = Q.svg(q, along ? "Slice along x" : "Slice along y");
    }
    return mlStage([[P.svg(g, "Surface from above"), 1], [side || '<p class="ml-hint">Pick a direction to slice.</p>', 1]]);
  }
};
ML_SIMS["gradients"] = {
  title: "The arrow that points uphill",
  engine: "maths",
  controls: [
    { k: "surf", type: "seg", label: "Surface", opts: [["bowl", "A bowl"], ["hill", "Hills and valleys"]], def: "bowl" },
    { k: "x", type: "range", label: "Point x", min: -2, max: 2.5, step: 0.5, def: -1.5 },
    { k: "y", type: "range", label: "Point y", min: -1.5, max: 1.5, step: 0.5, def: 1.5 }
  ],
  run(p) {
    const S = p.surf === "bowl" ? ML.BOWL : ML.HILL, x = p.x, y = p.y, gx = S.dx(x, y), gy = S.dy(x, y), L = Math.hypot(gx, gy), steps = [];
    steps.push({ note: `Standing at (${mlNum(x)}, ${mlNum(y)}) on f = ${S.tex}. Which way is steepest?`, view: { surf: p.surf, x, y, stage: 0 }, metrics: [["Height here", mlNum(S.f(x, y), 3)]] });
    steps.push({
      note: `Put the two partial derivatives side by side: [∂f/∂x, ∂f/∂y] = [${mlNum(gx, 2)}, ${mlNum(gy, 2)}]. That vector is the <b>gradient</b>, and as an arrow it points straight uphill.`,
      why: "No other direction climbs faster. Its length says how steep the climb is.",
      view: { surf: p.surf, x, y, stage: 1 },
      calc: [`∂f/∂x = ${S.dxtex} = ${mlNum(gx, 3)}`, `∂f/∂y = ${S.dytex} = ${mlNum(gy, 3)}`, `steepness = √(${mlNum(gx, 2)}² + ${mlNum(gy, 2)}²) = ${mlNum(L, 3)}`],
      metrics: [["Gradient", `[${mlNum(gx, 2)}, ${mlNum(gy, 2)}]`], ["Steepness", mlNum(L, 3)]]
    });
    steps.push({ note: "Every point has its own gradient. Here are the arrows across the whole map: long where it is steep, tiny near the flat bottom.", view: { surf: p.surf, x, y, stage: 2 }, calc: ["arrows drawn at a 7 × 7 grid, each scaled by the same factor"] });
    steps.push({ note: `To go <b>down</b>, walk the opposite way: −gradient = [${mlNum(-gx, 2)}, ${mlNum(-gy, 2)}].`, why: "Downhill is what training wants: the height is the model's error, and lower is better.", view: { surf: p.surf, x, y, stage: 3 }, calc: [`−∇f = [${mlNum(-gx, 3)}, ${mlNum(-gy, 3)}]`] });
    const path = ML.descend2(S, x, y, 0.1, 12);
    [1, 3, 6, 12].forEach((k) => {
      const q = path[Math.min(k, path.length - 1)];
      steps.push({
        note: `Take small steps against the gradient, measuring a fresh gradient each time. After ${k} step${k > 1 ? "s" : ""} you are at (${mlNum(q[0], 2)}, ${mlNum(q[1], 2)}), height ${mlNum(q[2], 3)}.`,
        why: k === 12 ? p.surf === "hill" ? "On a hilly surface you reach the bottom of the nearest valley, which may not be the lowest one. Start somewhere else and see." : "The steps shrink by themselves near the bottom, because the slope gets gentler. This is gradient descent, the next lessons." : "",
        view: { surf: p.surf, x, y, stage: 4, path: path.slice(0, k + 1) },
        calc: [`step: (x, y) ← (x, y) − 0.1 × gradient`, `height ${mlNum(path[0][2], 3)} → ${mlNum(q[2], 3)}`],
        metrics: [["Steps", k], ["Height", mlNum(q[2], 3)], ["Gradient length", mlNum(Math.hypot(S.dx(q[0], q[1]), S.dy(q[0], q[1])), 3)]]
      });
    });
    return { steps };
  },
  draw(v) {
    const S = v.surf === "bowl" ? ML.BOWL : ML.HILL, P = mlPlot({ W: 560, H: 420, x: [-2.5, 3], y: [-2, 2], clip: true });
    let g = mlHeat(P, S, "heat") + P.axes({ nx: 5, ny: 4, xl: "x", yl: "y" });
    if (v.stage >= 2) {
      const pts = [];
      for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
        const x = -2.15 + i * 0.82, y = -1.7 + j * 0.57;
        pts.push([i, j, x, y, S.dx(x, y), S.dy(x, y)]);
      }
      const top = Math.max(...pts.map((q) => Math.hypot(q[4], q[5])));
      pts.forEach(([i, j, x, y, gx2, gy2]) => {
        const L2 = Math.hypot(gx2, gy2) || 1, len = 0.08 + 0.3 * L2 / top;
        g += P.arrow("f" + i + j, x, y, x + gx2 / L2 * len, y + gy2 / L2 * len, "field");
      });
    }
    const gx = S.dx(v.x, v.y), gy = S.dy(v.x, v.y), L = Math.hypot(gx, gy) || 1, k = 0.9 / Math.max(1, L) * Math.min(L, 1.6);
    if (v.stage >= 1 && v.stage < 4) g += P.arrow("g", v.x, v.y, v.x + gx / L * k, v.y + gy / L * k, v.stage === 3 ? "b dim" : "b");
    if (v.stage === 3) g += P.arrow("ng", v.x, v.y, v.x - gx / L * k, v.y - gy / L * k, "a");
    if (v.path) {
      g += `<path class="ml-path" d="M${v.path.map((q2) => P.X(q2[0]).toFixed(1) + " " + P.Y(q2[1]).toFixed(1)).join("L")}"/>`;
      v.path.forEach((q2, i) => g += `<circle class="ml-pt dim" cx="${P.X(q2[0]).toFixed(1)}" cy="${P.Y(q2[1]).toFixed(1)}" r="3"/>`);
      const q = v.path[v.path.length - 1];
      g += P.dot("p", q[0], q[1], "ml-pt a", 7);
    } else g += P.dot("p", v.x, v.y, "ml-pt a", 7);
    return mlStage([[P.svg(g, "Gradient arrows"), 1]]);
  }
};
var ML_LOSS_PTS = { xs: [1, 2, 3, 4, 5, 6, 7, 8], ys: [2.1, 2.9, 4.2, 4.8, 6.1, 7.2, 7.8, 9.1] };
ML_SIMS["loss-functions"] = {
  title: "Scoring a line: squares or distances",
  engine: "maths",
  controls: [
    { k: "loss", type: "seg", label: "Loss", opts: [["mse", "Mean squared error"], ["mae", "Mean absolute error"]], def: "mse" },
    { k: "out", type: "seg", label: "Outlier", opts: [["0", "None"], ["1", "One wild point"]], def: "0" },
    { k: "w", type: "range", label: "Your line: slope", min: 0, max: 2, step: 0.1, def: 0.5 },
    { k: "b", type: "range", label: "Your line: start height", min: -2, max: 5, step: 0.5, def: 3 }
  ],
  run(p) {
    const xs = ML_LOSS_PTS.xs.slice(), ys = ML_LOSS_PTS.ys.slice();
    if (p.out === "1") ys[6] = 18;
    const L = p.loss === "mse" ? ML.mse : ML.mae, nm = p.loss === "mse" ? "mean squared error" : "mean absolute error", steps = [];
    const pred = ML.predictLine(p.w, p.b, xs), res = ys.map((y, i) => y - pred[i]), loss = L(ys, pred);
    steps.push({ note: `Eight measurements and your guess at a line through them: ${mlLineTxt(p.w, p.b)}. How wrong is it, as one number?`, why: "Training needs a single score to push down. That score is the loss.", view: { xs, ys, w: p.w, b: p.b, stage: 0, loss: p.loss } });
    steps.push({ note: "For each point, the miss (the <b>residual</b>) is the gap between the real value and the line.", view: { xs, ys, w: p.w, b: p.b, stage: 1, loss: p.loss }, calc: res.slice(0, 4).map((r, i) => `point ${i + 1}: ${ys[i]} − ${mlNum(pred[i], 2)} = ${mlNum(r, 2)}`).concat(["…"]) });
    steps.push({
      note: p.loss === "mse" ? `Mean squared error squares every miss (draw each as a square) and averages the areas: <b>${mlNum(loss, 3)}</b>.` : `Mean absolute error ignores the sign and averages the distances: <b>${mlNum(loss, 3)}</b>.`,
      why: p.loss === "mse" ? "A miss twice as big costs four times as much, so MSE hates big misses." : "Every unit of miss costs the same, so one big miss cannot dominate.",
      view: { xs, ys, w: p.w, b: p.b, stage: 2, loss: p.loss },
      calc: [p.loss === "mse" ? `MSE = (${res.map((r) => mlNum(r, 1) + "²").join(" + ")}) ÷ 8` : `MAE = (${res.map((r) => "|" + mlNum(r, 1) + "|").join(" + ")}) ÷ 8`, `= ${mlNum(loss, 4)}`],
      metrics: [["Your line", mlLineTxt(p.w, p.b)], [nm, mlNum(loss, 3)]]
    });
    let best;
    if (p.loss === "mse") best = ML.leastSquares(xs, ys);
    else {
      best = { w: 0, b: 0, l: Infinity };
      for (let w = 0; w <= 3.0001; w += 0.01) for (let b = -4; b <= 6.0001; b += 0.02) {
        const l = ML.mae(ys, ML.predictLine(w, b, xs));
        if (l < best.l - 1e-12) best = { w: +w.toFixed(2), b: +b.toFixed(2), l };
      }
    }
    const bl = L(ys, ML.predictLine(best.w, best.b, xs));
    steps.push({
      note: `The line with the lowest ${nm} is ${mlLineTxt(best.w, best.b)}, with a loss of <b>${mlNum(bl, 3)}</b>. Watch your line move there.`,
      why: p.out === "1" ? p.loss === "mse" ? "With MSE the one wild point drags the whole line up towards it, because its square is huge." : "With MAE the line stays with the crowd and mostly ignores the wild point." : "Without odd points, both losses pick nearly the same line.",
      view: { xs, ys, w: best.w, b: best.b, stage: 2, loss: p.loss },
      calc: [p.loss === "mse" ? "best line = least squares (exact formula)" : "best line = searched over slopes 0 to 3 and heights −4 to 6", `loss ${mlNum(loss, 3)} → ${mlNum(bl, 3)}`],
      metrics: [["Best line", mlLineTxt(best.w, best.b)], [nm, mlNum(bl, 3), "ok"]],
      deep: "For yes/no answers the usual loss is log loss (cross-entropy): it punishes a confident wrong answer hardest. It appears in the logistic regression lesson."
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 600, H: 400, x: [0, 9], y: [-1, Math.max(...v.ys) + 2], clip: true });
    let g = P.axes({ nx: 9, ny: 5 });
    const pred = ML.predictLine(v.w, v.b, v.xs);
    v.xs.forEach((x, i) => {
      const y = v.ys[i], q = pred[i];
      if (v.stage >= 2 && v.loss === "mse") {
        const side = Math.abs(P.Y(y) - P.Y(q));
        g += `<rect data-k="sq${i}" class="ml-sq" x="${P.X(x).toFixed(1)}" y="${Math.min(P.Y(y), P.Y(q)).toFixed(1)}" width="${side.toFixed(1)}" height="${side.toFixed(1)}"/>`;
      }
      if (v.stage >= 1) g += P.line("r" + i, x, y, x, q, "ml-res" + (v.stage >= 2 && v.loss === "mae" ? " thick" : ""));
    });
    g += P.line("fit", 0, v.b, 9, v.w * 9 + v.b, "ml-fit a");
    v.xs.forEach((x, i) => g += P.dot("p" + i, x, v.ys[i], "ml-pt" + (v.ys[i] > 15 ? " b" : ""), 6));
    return mlStage([[P.svg(g, "Points, a line and its misses"), 1]]);
  }
};
var ML_GD_RATES = [["0.005", "Tiny (0.005)"], ["0.04", "Good (0.04)"], ["0.1", "Bold (0.1)"], ["0.12", "Too big (0.12)"]];
ML_SIMS["gradient-descent"] = {
  title: "Watch a line learn",
  engine: "train",
  controls: [
    { k: "rate", type: "seg", label: "Learning rate", opts: ML_GD_RATES, def: "0.04" },
    { k: "w0", type: "range", label: "Starting slope", min: -2, max: 5, step: 0.5, def: -1 },
    { k: "b0", type: "range", label: "Starting height", min: -5, max: 12, step: 1, def: 8 },
    { k: "seed", type: "range", label: "Data (seed)", min: 1, max: 12, def: 7 }
  ],
  run(p) {
    const D = ML.lineData(12, 3, 2, 1.2, p.seed, 0, 5), rate = +p.rate, N = 200, hist = ML.fitLine(D.xs, D.ys, p.w0, p.b0, rate, N), best = ML.leastSquares(D.xs, D.ys), bestL = ML.mse(D.ys, ML.predictLine(best.w, best.b, D.xs)), steps = [];
    const blew = hist.some((h) => !isFinite(h.loss) || h.loss > 1e6) || hist[hist.length - 1].loss > hist[0].loss;
    const picks = [0, 1, 2, 3, 5, 8, 12, 20, 35, 60, 100, 150, 200].filter((i) => i < hist.length);
    if (!picks.includes(hist.length - 1)) picks.push(hist.length - 1);
    picks.forEach((i, k) => {
      const h = hist[i], nx = hist[i + 1];
      const upd = nx ? [`gradient: ∂loss/∂w = ${mlNum(h.gw, 3)}, ∂loss/∂b = ${mlNum(h.gb, 3)}`, `w ← ${mlNum(h.w, 3)} − ${rate} × ${mlNum(h.gw, 3)} = ${mlNum(nx.w, 3)}`, `b ← ${mlNum(h.b, 3)} − ${rate} × ${mlNum(h.gb, 3)} = ${mlNum(nx.b, 3)}`] : [];
      let note;
      if (k === 0) note = `Twelve points and a first guess: ${mlLineTxt(h.w, h.b)}. Its mean squared error is <b>${mlNum(h.loss, 2)}</b>. The red lines are the misses.`;
      else if (k === 1) note = `Step 1. Measure the gradient of the loss, then nudge the slope and the height a little <b>against</b> it. The line tilts and the loss drops to ${mlNum(h.loss, 2)}.`;
      else if (blew && h.loss > hist[0].loss && i !== hist.length - 1) note = `Step ${i}: the loss is ${mlNum(h.loss, 2)} and growing. Each step jumps right over the bottom and lands higher up the other side.`;
      else if (i === hist.length - 1) note = blew ? `Step ${i}: the line has flown off. The learning rate is too big, so training <b>diverged</b>.` : `Step ${i}: ${mlLineTxt(h.w, h.b)}, loss ${mlNum(h.loss, 3)}. The exact best line has loss ${mlNum(bestL, 3)}${h.loss - bestL < 0.01 ? ": descent found it." : ", so a few more steps would still help."}`;
      else note = `Step ${i}: ${mlLineTxt(h.w, h.b)}, loss ${mlNum(h.loss, 3)}.`;
      const why = k === 0 ? "The loss depends on two numbers, w and b. The right-hand map shows that loss for every possible pair: the bottom of the bowl is the best line." : k === 1 ? "The gradient points uphill on the loss bowl, so stepping against it goes downhill. The learning rate sets the step size." : k === 4 && !blew ? rate < 0.01 ? "With a tiny learning rate every step is safe but small, so it takes many of them." : rate > 0.07 ? "With a bold learning rate the path zig-zags across the narrow valley of the bowl." : "The steps shrink on their own as the bowl flattens near the bottom." : "";
      steps.push({
        note,
        why,
        view: { D, w: h.w, b: h.b, i, path: hist.slice(0, i + 1).map((x) => [x.w, x.b]), losses: hist.slice(0, i + 1).map((x) => x.loss), best, N: Math.max(...picks) },
        calc: [`loss = mean of (y − (w·x + b))² = ${mlNum(h.loss, 4)}`, ...upd],
        metrics: [["Step", i], ["Slope w", mlNum(h.w, 3)], ["Height b", mlNum(h.b, 3)], ["Loss (MSE)", mlNum(h.loss, 3), blew && i > 0 ? "bad" : ""], ["Best possible", mlNum(bestL, 3)]],
        deep: k === 0 ? `The data was made from y = 3x + 2 plus seeded noise, so the best line found by least squares is ${mlLineTxt(best.w, best.b, 3)}, not exactly 3 and 2.` : ""
      });
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 520, H: 400, x: [0, 5.5], y: [-4, 22] });
    let g = P.axes({ nx: 5, ny: 7, xl: "x", yl: "y" });
    const pred = ML.predictLine(v.w, v.b, v.D.xs);
    v.D.xs.forEach((x, i) => g += P.line("r" + i, x, v.D.ys[i], x, pred[i], "ml-res bad"));
    g += P.line("fit", 0, v.b, 5.5, v.w * 5.5 + v.b, "ml-fit a");
    v.D.xs.forEach((x, i) => g += P.dot("p" + i, x, v.D.ys[i], "ml-pt", 6));
    const Q = mlPlot({ W: 360, H: 250, x: [-2.5, 6], y: [-6, 13], pad: [16, 12, 30, 36] });
    const S = { f: (w, b) => Math.log1p(ML.mse(v.D.ys, ML.predictLine(w, b, v.D.xs))) };
    let q = mlHeat(Q, S, "bowl", 24) + Q.axes({ nx: 4, ny: 4, xl: "slope w", yl: "height b" });
    q += `<circle class="ml-star" cx="${Q.X(v.best.w).toFixed(1)}" cy="${Q.Y(v.best.b).toFixed(1)}" r="5"/>`;
    const cl = ([w, b]) => [Math.max(-2.5, Math.min(6, w)), Math.max(-6, Math.min(13, b))];
    q += `<path class="ml-path" d="M${v.path.map(cl).map(([w, b]) => Q.X(w).toFixed(1) + " " + Q.Y(b).toFixed(1)).join("L")}"/>`;
    const [cw, cb] = cl([v.w, v.b]);
    q += Q.dot("wb", cw, cb, "ml-pt a", 6);
    const top = Math.max(...v.losses.filter(isFinite).slice(0, 1), 1), R = mlPlot({ W: 360, H: 150, x: [0, Math.max(10, v.N)], y: [0, top * 1.05], pad: [12, 12, 26, 36] });
    let r = R.axes({ nx: 4, ny: 2, xl: "step" });
    r += `<path class="ml-curve a" d="M${v.losses.map((l, i) => R.X(i).toFixed(1) + " " + R.clampY(R.Y(Math.min(l, top * 1.05))).toFixed(1)).join("L")}"/>`;
    r += R.dot("lh", v.i, Math.min(v.losses[v.losses.length - 1], top * 1.05), "ml-pt a", 5);
    if (v.mini) return mlStage([[P.svg(g, "The data and the line"), 1]]);
    return mlStage([[P.svg(g, "The data and the line"), 1.45], [`<div class="ml-stack"><p class="ml-cap">Loss for every slope and height</p>${Q.svg(q, "Loss bowl")}<p class="ml-cap">Loss so far</p>${R.svg(r, "Loss curve")}</div>`, 1]]);
  }
};

// src/js/52-ml-3-how.js
var ML_CL = ["a", "b", "c", "d"];
function mlRegion(P, predict, n = 30, k = "rg") {
  let g = "";
  const cw = (P.r - P.l) / n, ch = (P.b - P.t) / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = P.ix(P.l + (i + 0.5) * cw), y = P.iy(P.b - (j + 0.5) * ch), a = predict(x, y);
    const cls = typeof a === "number" ? ML_CL[a] : a.p >= 0.5 ? "b" : "a", op = typeof a === "number" ? 0.17 : (0.05 + 0.3 * Math.abs(a.p - 0.5) * 2).toFixed(3);
    g += `<rect class="ml-reg ${cls}" x="${(P.l + i * cw).toFixed(1)}" y="${(P.b - (j + 1) * ch).toFixed(1)}" width="${(cw + 0.4).toFixed(1)}" height="${(ch + 0.4).toFixed(1)}" style="opacity:${op}"/>`;
  }
  return `<g data-k="${k}" class="ml-region">${g}</g>`;
}
var mlLegend = (items) => `<div class="ml-legend">${items.map(([c, t]) => `<span><i class="ml-sw ${c}"></i>${mlE(t)}</span>`).join("")}</div>`;
function mlDeliveries(n, seed) {
  const r = ML.rng(seed), xs = [], ys = [];
  for (let i = 0; i < n; i++) {
    const km = +(0.5 + 11.5 * r()).toFixed(1);
    xs.push(km);
    ys.push(+Math.max(3, 9 + 3.2 * km + 4 * ML.gauss(r)).toFixed(1));
  }
  return { xs, ys };
}
ML_SIMS["what-is-ml"] = {
  title: "Write the rule, or learn it",
  engine: "train",
  controls: [
    { k: "perkm", type: "range", label: "Your rule: minutes per km", min: 1, max: 6, step: 0.5, def: 2 },
    { k: "base", type: "range", label: "Your rule: minutes to set off", min: 0, max: 20, step: 1, def: 5 },
    { k: "n", type: "seg", label: "Past deliveries it learns from", opts: [["3", "3"], ["10", "10"], ["40", "40"]], def: 10 },
    { k: "seed", type: "range", label: "Data (seed)", min: 1, max: 8, def: 3 }
  ],
  run(p) {
    p = Object.assign({}, p, { n: +p.n });
    const D = mlDeliveries(p.n, p.seed), T = mlDeliveries(30, p.seed + 100), steps = [];
    const fit = ML.leastSquares(D.xs, D.ys), yours = { w: p.perkm, b: p.base };
    const err = (m, S) => ML.mae(S.ys, ML.predictLine(m.w, m.b, S.xs));
    const yTrain = err(yours, D), lTrain = err(fit, D), yTest = err(yours, T), lTest = err(fit, T);
    steps.push({
      note: `A bakery kept the distance and the time of its last ${p.n} deliveries. The question: how long will the <b>next</b> delivery take?`,
      why: "Every machine learning project starts the same way: examples where the answer is already known.",
      view: { D, show: [] },
      metrics: [["Past deliveries", p.n]]
    });
    steps.push({
      note: `The old way: a person writes the rule. Yours says <b>${mlNum(p.base)} minutes plus ${mlNum(p.perkm)} per km</b>. On the past deliveries it is off by ${mlNum(yTrain, 1)} minutes on average.`,
      why: "Hand-written rules work when a person knows the answer already. Often nobody does, or the rule has thousands of parts.",
      view: { D, show: ["you"] },
      calc: [`rule: minutes = ${p.base} + ${p.perkm} × km`, `average miss on the ${p.n} examples = ${mlNum(yTrain, 2)} min`],
      metrics: [["Your rule", mlLineTxt(yours.w, yours.b)], ["Average miss", mlNum(yTrain, 1) + " min"]]
    });
    steps.push({
      note: `The machine learning way: give the computer the examples and let it <b>find</b> the rule that misses them least. It finds ${mlNum(fit.b, 1)} minutes plus ${mlNum(fit.w, 2)} per km.`,
      why: "Nobody typed those two numbers. They came out of the data, by the same least-squares sum the Maths track used.",
      view: { D, show: ["you", "fit"] },
      calc: [`learned: minutes = ${mlNum(fit.b, 2)} + ${mlNum(fit.w, 2)} × km`, `average miss on the ${p.n} examples = ${mlNum(lTrain, 2)} min`],
      metrics: [["Learned rule", mlLineTxt(fit.w, fit.b)], ["Average miss", mlNum(lTrain, 1) + " min", "ok"]]
    });
    steps.push({
      note: `The real test is deliveries neither rule has seen. 30 new ones arrive (hollow dots). Your rule misses by <b>${mlNum(yTest, 1)}</b> minutes on average; the learned rule by <b>${mlNum(lTest, 1)}</b>.`,
      why: "A rule is only useful if it works on new cases. Measuring on fresh examples is how every model is judged.",
      view: { D, T, show: ["you", "fit"] },
      calc: [`your rule on 30 new deliveries: ${mlNum(yTest, 2)} min`, `learned rule on 30 new deliveries: ${mlNum(lTest, 2)} min`],
      metrics: [["Your rule, new deliveries", mlNum(yTest, 1) + " min", yTest > lTest ? "bad" : "ok"], ["Learned rule, new deliveries", mlNum(lTest, 1) + " min", lTest <= yTest ? "ok" : "bad"]]
    });
    steps.push({
      note: p.n === 3 ? `With only 3 examples the learned rule is a guess too: it follows the quirks of those few deliveries. Try 40.` : lTest <= yTest ? `Learning from ${p.n} examples beat the hand-written rule on new deliveries. That is machine learning: <b>examples in, rule out</b>.` : `Your rule did better this time. Good hand-made rules can beat a model trained on too little data.`,
      why: "More examples usually mean a better learned rule, because one odd delivery matters less.",
      view: { D, T, show: ["you", "fit"] },
      metrics: [["Examples", p.n], ["Learned rule, new deliveries", mlNum(lTest, 1) + " min"]],
      deep: 'Here the "rule" is a straight line with two numbers. Later lessons learn rules with thousands or billions of numbers, but the deal is the same: examples in, numbers out, judged on new cases.'
    });
    return { steps };
  },
  draw(v, p) {
    const P = mlPlot({ W: 600, H: 400, x: [0, 12.5], y: [0, 60], clip: true });
    let g = P.axes({ nx: 6, ny: 6, xl: "distance (km)", yl: "minutes" });
    const fit = ML.leastSquares(v.D.xs, v.D.ys);
    if (v.show.includes("you")) g += P.line("you", 0, p.base, 12.5, p.base + 12.5 * p.perkm, "ml-fit b");
    g += v.show.includes("fit") ? P.line("fit", 0, fit.b, 12.5, fit.b + 12.5 * fit.w, "ml-fit a") : P.line("fit", 0, p.base, 12.5, p.base + 12.5 * p.perkm, "ml-fit a ml-hide");
    if (v.T) v.T.xs.forEach((x, i) => g += P.dot("t" + i, x, v.T.ys[i], "ml-pt t", 4.5));
    v.D.xs.forEach((x, i) => g += P.dot("p" + i, x, v.D.ys[i], "ml-pt k", 6));
    return mlStage([[P.svg(g, "Deliveries: distance and time") + mlLegend([["b line", "Your rule"], ["a line", "Learned rule"], ["k", "Past delivery"], ["t", "New delivery"]]), 1]]);
  }
};
var ML_FL_HOUSES = [
  /* invented houses: rooms, floor area m², age in years, km to the centre, price in thousands */
  [2, 55, 42, 6.5, 168],
  [3, 78, 15, 3, 262],
  [4, 105, 30, 8, 281],
  [3, 70, 60, 1.5, 251],
  [5, 140, 8, 9.5, 389],
  [1, 38, 25, 2, 149],
  [4, 96, 5, 4.5, 339],
  [2, 62, 70, 12, 151],
  [3, 88, 20, 6, 271],
  [6, 165, 45, 11, 398]
];
var ML_FL_FEAT = [["rooms", "Rooms", ""], ["area", "Floor area", "m²"], ["age", "Age", "years"], ["dist", "Distance to centre", "km"]];
ML_SIMS["features-and-labels"] = {
  title: "Columns in, one column out",
  engine: "train",
  controls: [{ k: "f", type: "seg", label: "Feature to plot", opts: ML_FL_FEAT.map((f) => [f[0], f[1]]), def: "area" }],
  run(p) {
    const j = ML_FL_FEAT.findIndex((f) => f[0] === p.f), name = ML_FL_FEAT[j][1].toLowerCase(), xs = ML_FL_HOUSES.map((h) => h[j]), ys = ML_FL_HOUSES.map((h) => h[4]), steps = [];
    const r = ML.corr(xs, ys), fit = ML.leastSquares(xs, ys), m = ML.mae(ys, ML.predictLine(fit.w, fit.b, xs));
    const all = ML.linearFit(ML_FL_HOUSES.map((h) => h.slice(0, 4)), ys), mAll = ML.mae(ys, ML.linearPredict(all, ML_FL_HOUSES.map((h) => h.slice(0, 4))));
    const each = ML_FL_FEAT.map((_, k) => Math.abs(ML.corr(ML_FL_HOUSES.map((h) => h[k]), ys))), top = ML_FL_FEAT[each.indexOf(Math.max(...each))][1].toLowerCase();
    steps.push({ note: "Ten houses that sold. Each <b>row</b> is one example. The first four columns describe the house; the last one is what it sold for.", why: "Data for machine learning is almost always a table like this.", view: { j, stage: 0 } });
    steps.push({ note: "The columns a model reads are the <b>features</b>. The column it must predict is the <b>label</b> (here, the price).", why: "Choosing the label is choosing the question. Choosing the features is choosing what the model is allowed to look at.", view: { j, stage: 1 }, metrics: [["Features", 4], ["Label", "price"]] });
    steps.push({ note: `Take one feature, ${name}, and plot every house: ${name} across, price up.`, view: { j, stage: 2 }, calc: [`points: ${xs.slice(0, 4).map((x, i) => `(${x}, ${ys[i]})`).join(", ")}, …`] });
    steps.push({
      note: `The best straight line through them. ${name[0].toUpperCase() + name.slice(1)} alone predicts price with an average miss of <b>${mlNum(m, 1)}</b> thousand. Their correlation is ${mlNum(r, 2)}.`,
      why: Math.abs(r) > 0.8 ? "A strong link: the points hug the line, so this feature carries a lot of the answer." : Math.abs(r) > 0.4 ? "Some link, but the points scatter: this feature tells only part of the story." : "Almost no straight-line link: on its own this feature barely helps.",
      view: { j, stage: 3 },
      calc: [`best line: price = ${mlNum(fit.b, 1)} + ${mlNum(fit.w, 2)} × ${name}`, `correlation r = ${mlNum(r, 3)}`, `average miss = ${mlNum(m, 2)} thousand`],
      metrics: [["Correlation", mlNum(r, 2)], ["Average miss", mlNum(m, 1) + "k"]]
    });
    steps.push({
      note: `Use all four features together and the average miss drops to <b>${mlNum(mAll, 1)}</b> thousand. The strongest single feature here is ${top}.`,
      why: "Each feature explains a different part of the price, so a model that reads them all does better than any one alone.",
      view: { j, stage: 4 },
      calc: [`price ≈ ${mlNum(all.b, 1)} ${all.w.map((w, k) => `${w < 0 ? "−" : "+"} ${mlNum(Math.abs(w), 2)}×${ML_FL_FEAT[k][0]}`).join(" ")}`, `average miss = ${mlNum(mAll, 2)} thousand`],
      metrics: [["One feature", mlNum(m, 1) + "k"], ["All four", mlNum(mAll, 1) + "k", "ok"]],
      deep: "Ten houses is far too few to trust four weights; the miss here is measured on the same houses the model learned from. The Train and test lesson shows why that flatters it."
    });
    return { steps };
  },
  draw(v) {
    const head = ML_FL_FEAT.map((f) => f[1] + (f[2] ? ` (${f[2]})` : "")).concat(["Price (k)"]);
    const tab = `<table class="ml-tab"><thead><tr>${head.map((h, c) => `<th class="${c === 4 && v.stage >= 1 ? "lab" : c < 4 && v.stage >= 1 ? c === v.j && v.stage >= 2 ? "on" : "ft" : ""}">${mlE(h)}</th>`).join("")}</tr></thead><tbody>${ML_FL_HOUSES.map((h, i) => `<tr class="${i === 0 && v.stage === 0 ? "on" : ""}">${h.map((x, c) => `<td class="${c === 4 && v.stage >= 1 ? "lab" : c === v.j && v.stage >= 2 ? "on" : ""}">${x}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    const xs = ML_FL_HOUSES.map((h) => h[v.j]), ys = ML_FL_HOUSES.map((h) => h[4]), lo = Math.min(...xs), hi = Math.max(...xs), pad = (hi - lo) * 0.08;
    const P = mlPlot({ W: 440, H: 360, x: [Math.max(0, lo - pad), hi + pad], y: [100, 420], clip: true });
    let g = P.axes({ nx: 5, ny: 4, xl: v.stage < 2 ? "" : ML_FL_FEAT[v.j][1].toLowerCase(), yl: "price (k)", nox: v.stage < 2 });
    if (v.stage >= 3) {
      const f = ML.leastSquares(xs, ys);
      g += P.line("fit", P.x0, f.b + f.w * P.x0, P.x1, f.b + f.w * P.x1, "ml-fit a");
    }
    xs.forEach((x, i) => g += P.dot("h" + i, v.stage < 2 ? P.x0 : x, ys[i], "ml-pt" + (v.stage < 2 ? " b" : ""), 6));
    return mlStage([[tab, 1, "ml-pane-html"], [P.svg(g, "One feature against the price"), 1]]);
  }
};
var ML_FRUIT = { names: ["apple", "lemon", "plum"], centres: [[7.6, 3], [6, 7.6], [4.6, 2.4]] };
ML_SIMS["supervised-learning"] = {
  title: "Learning from labelled examples",
  engine: "train",
  controls: [
    { k: "size", type: "range", label: "New fruit: size (cm)", min: 3, max: 10, step: 0.5, def: 6.5 },
    { k: "yel", type: "range", label: "New fruit: yellowness", min: 0, max: 10, step: 0.5, def: 5 },
    { k: "n", type: "seg", label: "Labelled examples per fruit", opts: [["3", "3"], ["8", "8"], ["20", "20"]], def: 8 },
    { k: "seed", type: "range", label: "Data (seed)", min: 1, max: 8, def: 2 }
  ],
  run(p) {
    p = Object.assign({}, p, { n: +p.n });
    const D = ML.blobs(ML_FRUIT.centres.slice(0, 2), p.n, 1.3, p.seed), q = [p.size, p.yel], k = 3, R = ML.knn(D.X, D.y, q, k), steps = [];
    const T = ML.blobs(ML_FRUIT.centres.slice(0, 2), 50, 1.3, p.seed + 50), acc = ML.accuracy(T.y, T.X.map((x) => ML.knn(D.X, D.y, x, k).label));
    const nm = ML_FRUIT.names, v0 = R.votes[0] || 0, v1 = R.votes[1] || 0;
    steps.push({ note: `${p.n * 2} fruits that a person has already <b>labelled</b>: ${p.n} apples and ${p.n} lemons, each measured for size and yellowness.`, why: '"Supervised" means every training example comes with the right answer, like a worked example in a textbook.', view: { D, q: null }, metrics: [["Labelled examples", p.n * 2]] });
    steps.push({ note: `A new fruit arrives with <b>no label</b>: ${mlNum(p.size)} cm, yellowness ${mlNum(p.yel)}. Is it an apple or a lemon?`, view: { D, q } });
    steps.push({ note: "The simplest learner: measure how far the new fruit is from every labelled one.", why: 'Similar things sit close together on the plot, so distance stands in for "how alike".', view: { D, q, lines: "all" }, calc: R.nbrs.slice(0, 3).map((o) => `distance to a ${nm[D.y[o.i]]} at (${D.X[o.i].join(", ")}) = ${mlNum(o.d, 2)}`) });
    steps.push({
      note: `The ${k} nearest examples vote: ${v0} ${v0 === 1 ? "apple" : "apples"}, ${v1} ${v1 === 1 ? "lemon" : "lemons"}. The new fruit is labelled <b>${nm[R.label]}</b>.`,
      why: "This is k-nearest neighbours with k = 3. The model is just the stored examples and a rule for using them.",
      view: { D, q, lines: "near", label: R.label },
      calc: R.nbrs.map((o) => `${mlNum(o.d, 2)} away: ${nm[D.y[o.i]]}`),
      metrics: [["Votes for apple", v0], ["Votes for lemon", v1], ["Prediction", nm[R.label]]]
    });
    steps.push({
      note: `How good is it? On 100 more labelled fruits it never saw, it is right <b>${mlPctS(acc, 0)}</b> of the time.`,
      why: "Supervised models are judged by checking their answers on labelled examples kept back from training.",
      view: { D, q, lines: "near", label: R.label, T },
      calc: [`correct on ${Math.round(acc * 100)} of 100 new fruits`],
      metrics: [["Accuracy on new fruit", mlPctS(acc, 0), "ok"]],
      deep: "Spam filters, medical scans, price predictions and speech recognition are all supervised learning: the hard part is collecting enough correct labels."
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 560, H: 420, x: [2, 10.5], y: [-0.5, 10.5] });
    let g = P.axes({ nx: 8, ny: 5, xl: "size (cm)", yl: "yellowness" });
    if (v.T) v.T.X.forEach((x, i) => g += P.dot("t" + i, x[0], x[1], "ml-pt t " + ML_CL[v.T.y[i]], 3.5));
    if (v.q && v.lines) {
      const R = ML.knn(v.D.X, v.D.y, v.q, 3), near = new Set(R.nbrs.map((o) => o.i));
      v.D.X.forEach((x, i) => {
        if (v.lines === "all" || near.has(i)) g += P.line("d" + i, v.q[0], v.q[1], x[0], x[1], "ml-link" + (near.has(i) ? " on" : ""));
      });
    }
    v.D.X.forEach((x, i) => g += P.dot("p" + i, x[0], x[1], "ml-pt " + ML_CL[v.D.y[i]], 6));
    if (v.q) g += P.dot("q", v.q[0], v.q[1], "ml-pt q" + (v.label != null ? " " + ML_CL[v.label] : ""), 10) + P.text("ql", v.q[0], v.q[1] + 0.75, v.label != null ? ML_FRUIT.names[v.label] : "?", "ml-lab");
    return mlStage([[P.svg(g, "Labelled fruit and a new one") + mlLegend([["a", "apple"], ["b", "lemon"], ["q", "new fruit"]]), 1]]);
  }
};
ML_SIMS["unsupervised-learning"] = {
  title: "Finding groups nobody named",
  engine: "train",
  controls: [
    { k: "k", type: "seg", label: "Groups to look for", opts: [["2", "2"], ["3", "3"], ["4", "4"]], def: 3 },
    { k: "start", type: "range", label: "Starting guess (seed)", min: 1, max: 8, def: 1 }
  ],
  run(p) {
    p = Object.assign({}, p, { k: +p.k });
    const D = ML.blobs(ML_FRUIT.centres, 12, 0.7, 4), H0 = ML.kmeans(D.X, p.k, p.start), steps = [];
    const last = H0[H0.length - 1], col = [], used = /* @__PURE__ */ new Set();
    Array.from({ length: p.k }, (_, j) => j).map((j) => {
      const c = [0, 0, 0];
      D.y.forEach((t, i) => {
        if (last.a[i] === j) c[t]++;
      });
      return { j, c };
    }).sort((a, b) => Math.max(...b.c) - Math.max(...a.c)).forEach(({ j, c }) => {
      const t = c.indexOf(Math.max(...c));
      col[j] = used.has(t) ? [0, 1, 2, 3].find((x) => !used.has(x)) : t;
      used.add(col[j]);
    });
    const H = H0.map((h) => ({ ...h, a: h.a.map((j) => col[j]), cc: col }));
    steps.push({ note: "36 fruits, measured but <b>never labelled</b>. Nobody has told the computer what kinds there are.", why: "Unsupervised learning looks for structure in data that has no answers attached. Labels are expensive; raw data is cheap.", view: { D, h: null } });
    H.forEach((h, i) => {
      const first = i === 0, last2 = i === H.length - 1;
      const note = first ? `Ask for ${p.k} groups. Drop ${p.k} centres on ${p.k} of the fruits, then give every fruit the colour of its <b>nearest centre</b>.` : h.kind === "move" ? `Round ${h.it + 1}: move each centre to the <b>middle</b> of its fruits. Total squared distance to the centres: ${mlNum(h.inertia, 2)}.` : last2 ? `Round ${h.it + 1}: no fruit changes group, so the groups have settled after ${h.it} ${h.it === 1 ? "move" : "moves"}.` : `Round ${h.it + 1}: recolour every fruit by its nearest centre. Total squared distance: ${mlNum(h.inertia, 2)}.`;
      steps.push({
        note,
        why: first ? "This is k-means, the classic clustering method. It repeats two moves until nothing changes." : i === 1 ? "A centre sitting in the middle of its group is closer, on average, to every fruit in it." : "",
        view: { D, h },
        calc: h.C.map((c, j) => `centre ${j + 1}: (${mlNum(c[0], 2)}, ${mlNum(c[1], 2)}), ${h.a.filter((a) => a === h.cc[j]).length} fruits`),
        metrics: [["Round", h.it + 1], ["Squared distance", mlNum(h.inertia, 2)]]
      });
    });
    const fin = H[H.length - 1], pure = ML.sum(fin.cc.map((q) => {
      const c = [0, 0, 0];
      D.y.forEach((t, i) => {
        if (fin.a[i] === q) c[t]++;
      });
      return Math.max(...c);
    })) / D.X.length;
    steps.push({
      note: `Reveal the real kinds (the ring around each fruit). ${mlPctS(pure, 0)} of fruits sit in a group whose most common kind is their own.`,
      why: p.k === 3 ? pure > 0.9 ? "The groups match the real apples, lemons and plums, found without a single label." : "This start got stuck: two centres began inside the same real group. k-means only finds the nearest good answer, so real tools run it from several starts and keep the one with the lowest squared distance." : p.k === 2 ? "Ask for too few groups and two real kinds get merged." : "Ask for too many and a real kind gets split in two. k-means cannot tell you the right number on its own.",
      view: { D, h: fin, reveal: true },
      calc: [`purity = ${Math.round(pure * D.X.length)} of ${D.X.length} fruits`],
      metrics: [["Groups", p.k], ["Purity", mlPctS(pure, 0), p.k === 3 ? "ok" : ""]],
      deep: "Shops cluster customers, banks cluster transactions to spot odd ones, and biologists cluster cells. The Algorithms track covers k-means and other clustering methods in depth."
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 560, H: 420, x: [2, 10.5], y: [-0.5, 10.5] });
    let g = P.axes({ nx: 8, ny: 5, xl: "size (cm)", yl: "yellowness" });
    v.D.X.forEach((x, i) => g += (v.reveal ? P.dot("r" + i, x[0], x[1], "ml-ring " + ML_CL[v.D.y[i]], 10) : "") + P.dot("p" + i, x[0], x[1], "ml-pt" + (v.h ? " " + ML_CL[v.h.a[i]] : ""), 6));
    if (v.h) v.h.C.forEach((c, j) => g += P.dot("c" + j, c[0], c[1], "ml-cen " + ML_CL[v.h.cc[j]], 11) + P.text("cl" + j, c[0], c[1] - 0.2, "+", "ml-cen-t"));
    return mlStage([[P.svg(g, "Unlabelled fruit and the groups found") + (v.reveal ? mlLegend([["ring a", "really an apple"], ["ring b", "really a lemon"], ["ring c", "really a plum"]]) : ""), 1]]);
  }
};
function mlStudents(seed) {
  const r = ML.rng(seed), xs = [], ys = [];
  for (let i = 0; i < 24; i++) {
    const h = +(0.5 + 9.5 * (i + r()) / 24).toFixed(1);
    xs.push(h);
    ys.push(Math.round(Math.max(0, Math.min(100, 14 + 7.2 * h + 11 * ML.gauss(r)))));
  }
  return { xs, ys };
}
ML_SIMS["regression-vs-classification"] = {
  title: "How much, or which one?",
  engine: "train",
  controls: [
    { k: "task", type: "seg", label: "Question", opts: [["reg", "What score? (regression)"], ["cls", "Pass or fail? (classification)"]], def: "reg" },
    { k: "h", type: "range", label: "New student: hours studied", min: 0, max: 10, step: 0.5, def: 4 },
    { k: "seed", type: "range", label: "Data (seed)", min: 1, max: 8, def: 5 }
  ],
  run(p) {
    const S = mlStudents(p.seed), steps = [], pass = S.ys.map((y) => +(y >= 50));
    steps.push({ note: "24 students: hours of revision across, exam score up. Two different questions can be asked of the same data.", view: { S, mode: "pts" }, metrics: [["Students", 24]] });
    if (p.task === "reg") {
      const f = ML.leastSquares(S.xs, S.ys), y = f.w * p.h + f.b, m = ML.mae(S.ys, ML.predictLine(f.w, f.b, S.xs));
      steps.push({ note: "<b>Regression</b> predicts a number on a scale. The model is a line through the scores.", why: "Any answer between 0 and 100 is possible, so the output must be a number, not a choice.", view: { S, mode: "line" }, calc: [`score = ${mlNum(f.b, 2)} + ${mlNum(f.w, 2)} × hours`] });
      steps.push({ note: `For a student who revised ${mlNum(p.h)} hours the line says a score of <b>${mlNum(Math.max(0, Math.min(100, y)), 1)}</b>.`, view: { S, mode: "line", h: p.h, y }, calc: [`${mlNum(f.b, 2)} + ${mlNum(f.w, 2)} × ${p.h} = ${mlNum(y, 2)}`], metrics: [["Predicted score", mlNum(Math.max(0, Math.min(100, y)), 1)]] });
      steps.push({
        note: `It is judged by <b>how far off</b> it is: on these students, ${mlNum(m, 1)} marks on average.`,
        why: "Regression models are scored with distances: mean absolute error, mean squared error.",
        view: { S, mode: "line", h: p.h, y, res: true },
        metrics: [["Average miss", mlNum(m, 1) + " marks"]],
        deep: "House prices, delivery times, temperatures and sales next week are regression problems."
      });
    } else {
      const X = S.xs.map((h) => [h]), H = ML.logisticGD(X, pass, [0], 0, 0.3, 3e3), fin = H[H.length - 1], pr = ML.sigmoid(fin.w[0] * p.h + fin.b), cut = -fin.b / fin.w[0];
      steps.push({ note: `<b>Classification</b> predicts a category. Mark 50 is a pass, so every student becomes pass (1) or fail (0): ${ML.sum(pass)} passed.`, why: "The exact score no longer matters, only which side of 50 it fell on.", view: { S, mode: "01" }, calc: [`pass = 1 if score ≥ 50, else 0`] });
      steps.push({
        note: "The model is an S-shaped curve: the <b>chance</b> of passing for each number of hours. It was trained with logistic regression.",
        why: "A straight line would predict chances below 0 and above 1. The S-curve stays between them.",
        view: { S, mode: "s", w: fin.w[0], b: fin.b, cut },
        calc: [`chance = 1 ÷ (1 + e^−(${mlNum(fin.w[0], 3)} × hours ${fin.b < 0 ? "−" : "+"} ${mlNum(Math.abs(fin.b), 3)}))`, `50% chance at ${mlNum(cut, 2)} hours`]
      });
      steps.push({ note: `For ${mlNum(p.h)} hours: a ${mlPctS(pr, 0)} chance of passing, so the answer is <b>${pr >= 0.5 ? "pass" : "fail"}</b>.`, view: { S, mode: "s", w: fin.w[0], b: fin.b, cut, h: p.h, pr }, metrics: [["Chance of passing", mlPctS(pr, 0)], ["Answer", pr >= 0.5 ? "pass" : "fail"]] });
      steps.push({
        note: `It is judged by <b>how often it is right</b>: ${mlPctS(fin.acc, 0)} of these students.`,
        why: "Classification models are scored by counting right and wrong answers (and by which kinds of wrong).",
        view: { S, mode: "s", w: fin.w[0], b: fin.b, cut, h: p.h, pr },
        metrics: [["Accuracy", mlPctS(fin.acc, 0)]],
        deep: "Spam or not, which digit, which disease, which animal in the photo: classification. With more than two categories the model gives one chance per category."
      });
    }
    return { steps };
  },
  draw(v) {
    const bin = v.mode === "01" || v.mode === "s", P = mlPlot({ W: 600, H: 400, x: [0, 10.5], y: bin ? [-0.15, 1.15] : [0, 105], clip: true });
    let g = P.axes({ nx: 10, ny: bin ? 2 : 5, xl: "hours studied", yl: bin ? "pass (1) or fail (0)" : "score" });
    if (v.mode === "line") {
      const f = ML.leastSquares(v.S.xs, v.S.ys);
      if (v.res) v.S.xs.forEach((x, i) => g += P.line("r" + i, x, v.S.ys[i], x, f.w * x + f.b, "ml-res bad"));
      g += P.line("fit", 0, f.b, 10.5, f.b + 10.5 * f.w, "ml-fit a");
      if (v.h != null) g += P.line("hx", v.h, 0, v.h, v.y, "ml-mark b") + P.dot("hy", v.h, v.y, "ml-pt a", 8);
    }
    if (v.mode === "s") {
      g += P.line("cut", v.cut, -0.15, v.cut, 1.15, "ml-mark b") + P.curve((x) => ML.sigmoid(v.w * x + v.b), "sc", "ml-curve a");
      if (v.h != null) g += P.dot("hy", v.h, v.pr, "ml-pt a", 8);
    }
    v.S.xs.forEach((x, i) => {
      const y = bin ? +(v.S.ys[i] >= 50) : v.S.ys[i];
      g += P.dot("p" + i, x, y, "ml-pt" + (bin ? " " + ML_CL[y ? 1 : 0] : ""), 6);
    });
    return mlStage([[P.svg(g, "Hours studied and exam results") + (bin ? mlLegend([["a", "fail"], ["b", "pass"]]) : ""), 1]]);
  }
};
var ML_LOOP = ["Predict", "Measure the loss", "Find the gradient", "Update the weights"];
ML_SIMS["training-loop"] = {
  title: "The loop every model trains with",
  engine: "train",
  controls: [
    { k: "rate", type: "seg", label: "Learning rate", opts: [["0.02", "0.02"], ["0.05", "0.05"]], def: "0.05" },
    { k: "seed", type: "range", label: "Data (seed)", min: 1, max: 8, def: 4 }
  ],
  run(p) {
    const D = ML.lineData(10, 2, 1, 1, p.seed, 0, 5), rate = +p.rate, H = ML.fitLine(D.xs, D.ys, 0, 0, rate, 300), steps = [];
    steps.push({ note: "The model: a line y = w·x + b. It starts knowing nothing, w = 0 and b = 0, so it predicts 0 for everything.", why: "Every model, from this line to a chatbot, starts with arbitrary numbers and improves them in the same loop.", view: { D, h: H[0], st: -1 }, metrics: [["w", 0], ["b", 0]] });
    for (let i = 0; i < 3; i++) {
      const h = H[i], nx = H[i + 1], pr = ML.predictLine(h.w, h.b, D.xs);
      steps.push({ note: `Round ${i + 1}, <b>predict</b>: run every example through the model.`, view: { D, h, st: 0, round: i + 1 }, calc: [`x = ${D.xs[0]} → ${mlNum(h.w, 3)} × ${D.xs[0]} + ${mlNum(h.b, 3)} = ${mlNum(pr[0], 3)} (real ${D.ys[0]})`, "… and the same for all 10 points"] });
      steps.push({ note: `Round ${i + 1}, <b>measure</b>: compare with the real answers. Mean squared error = ${mlNum(h.loss, 3)}.`, why: i === 0 ? 'The loss turns "how wrong" into one number the loop can push down.' : "", view: { D, h, st: 1, round: i + 1, res: true }, calc: [`loss = mean of (real − predicted)² = ${mlNum(h.loss, 4)}`], metrics: [["Loss", mlNum(h.loss, 3)]] });
      steps.push({ note: `Round ${i + 1}, <b>find the gradient</b>: which way should w and b move to lower the loss? ∂loss/∂w = ${mlNum(h.gw, 3)}, ∂loss/∂b = ${mlNum(h.gb, 3)}.`, why: i === 0 ? 'Negative slopes mean "increase this number to lower the loss".' : "", view: { D, h, st: 2, round: i + 1, res: true }, calc: [`∂loss/∂w = ${mlNum(h.gw, 4)}`, `∂loss/∂b = ${mlNum(h.gb, 4)}`] });
      steps.push({ note: `Round ${i + 1}, <b>update</b>: step each weight against its gradient. The line moves to y = ${mlNum(nx.w, 3)}x + ${mlNum(nx.b, 3)}.`, view: { D, h: nx, st: 3, round: i + 1 }, calc: [`w ← ${mlNum(h.w, 3)} − ${rate} × ${mlNum(h.gw, 3)} = ${mlNum(nx.w, 3)}`, `b ← ${mlNum(h.b, 3)} − ${rate} × ${mlNum(h.gb, 3)} = ${mlNum(nx.b, 3)}`], metrics: [["w", mlNum(nx.w, 3)], ["b", mlNum(nx.b, 3)], ["Loss before", mlNum(h.loss, 3)]] });
    }
    const best = ML.leastSquares(D.xs, D.ys), bestL = ML.mse(D.ys, ML.predictLine(best.w, best.b, D.xs));
    [10, 50, 300].forEach((i) => {
      const h = H[i];
      steps.push({
        note: `Round ${i}: ${mlLineTxt(h.w, h.b, 3)}, loss ${mlNum(h.loss, 3)}.${i === 300 ? ` The best possible loss is ${mlNum(bestL, 3)}.` : ""}`,
        why: i === 10 ? "The same four moves, again and again. Nothing else happens during training." : i === 300 ? "Training stops when the loss stops improving, or when the budget of rounds runs out." : "",
        view: { D, h, st: 3, round: i },
        metrics: [["Round", i], ["Loss", mlNum(h.loss, 3)], ["Best possible", mlNum(bestL, 3)]],
        deep: i === 300 ? "Deep learning libraries run exactly this loop: model(x), loss(), loss.backward(), optimizer.step(). The Deep learning track builds it up for neural networks." : ""
      });
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 480, H: 380, x: [0, 5.5], y: [-1, 14], clip: true });
    let g = P.axes({ nx: 5, ny: 5, xl: "x", yl: "y" });
    const pr = ML.predictLine(v.h.w, v.h.b, v.D.xs);
    if (v.res) v.D.xs.forEach((x, i) => g += P.line("r" + i, x, v.D.ys[i], x, pr[i], "ml-res bad"));
    g += P.line("fit", 0, v.h.b, 5.5, v.h.w * 5.5 + v.h.b, "ml-fit a");
    v.D.xs.forEach((x, i) => g += P.dot("p" + i, x, v.D.ys[i], "ml-pt", 6) + (v.st === 0 ? P.dot("q" + i, x, pr[i], "ml-pt a", 4) : ""));
    const R = 104, cx = 130, cy = 140, at = (k) => [cx + R * Math.sin(k * Math.PI / 2), cy - R * Math.cos(k * Math.PI / 2)];
    let ring = `<circle class="ml-loop" cx="${cx}" cy="${cy}" r="${R}"/>`;
    ML_LOOP.forEach((t, k) => {
      const [x, y] = at(k);
      ring += `<circle class="ml-node${k === v.st ? " on" : ""}" cx="${x}" cy="${y}" r="13"/><text class="ml-lab" x="${x}" y="${k === 2 ? y + 34 : k === 0 ? y - 22 : y + 5}" text-anchor="${k === 1 ? "start" : k === 3 ? "end" : "middle"}" dx="${k === 1 ? 20 : k === 3 ? -20 : 0}">${t}</text>`;
    });
    if (v.st >= 0) {
      const [x, y] = at(v.st);
      ring += `<circle data-k="tok" class="ml-tok" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7"/>`;
    }
    ring += `<text data-k="rn" class="ml-loop-t" x="${cx}" y="${cy + 8}" text-anchor="middle">${v.round ? "round " + v.round : "start"}</text>`;
    return mlStage([[P.svg(g, "The data and the model"), 1.3], [`<svg class="ml-svg" viewBox="-95 0 450 290" role="img" aria-label="The training loop">${ring}</svg>`, 1]]);
  }
};
ML_SIMS["linear-regression"] = {
  title: "The best straight line, worked out exactly",
  engine: "train",
  controls: [
    { k: "noise", type: "range", label: "Noise in the data", min: 0, max: 3, step: 0.5, def: 1 },
    { k: "n", type: "seg", label: "Points", opts: [["6", "6"], ["12", "12"], ["24", "24"]], def: 12 },
    { k: "seed", type: "range", label: "Data (seed)", min: 1, max: 8, def: 1 }
  ],
  run(p) {
    p = Object.assign({}, p, { n: +p.n });
    const D = ML.lineData(p.n, 1.5, 2, p.noise, p.seed, 0, 8), mx = ML.mean(D.xs), my = ML.mean(D.ys), steps = [];
    const sxy = ML.sum(D.xs.map((x, i) => (x - mx) * (D.ys[i] - my))), sxx = ML.sum(D.xs.map((x) => (x - mx) ** 2)), w = sxy / sxx, b = my - w * mx;
    const pos = D.xs.filter((x, i) => (x - mx) * (D.ys[i] - my) > 0).length, mse = ML.mse(D.ys, ML.predictLine(w, b, D.xs));
    steps.push({ note: `${p.n} points made from y = 1.5x + 2 plus noise of size ${mlNum(p.noise)}. Which straight line fits them best?`, why: "Linear regression is the first model most people learn, and it is still used everywhere because it is fast and easy to explain.", view: { D, st: 0 } });
    steps.push({ note: `Find the <b>middle</b> of the data: the average x is ${mlNum(mx, 2)} and the average y is ${mlNum(my, 2)}. The best line always passes through this point.`, view: { D, st: 1, mx, my }, calc: [`x̄ = ${mlNum(mx, 4)}`, `ȳ = ${mlNum(my, 4)}`] });
    steps.push({
      note: `Draw a box from the middle to every point. Up-right or down-left boxes (green, ${pos} of them) say "x and y rise together"; the others (red) say the opposite.`,
      why: "Add the green areas and subtract the red ones: the total says how strongly y climbs with x.",
      view: { D, st: 2, mx, my },
      calc: [`Σ (x − x̄)(y − ȳ) = ${mlNum(sxy, 3)}`]
    });
    steps.push({
      note: `Divide by how spread out x is (the sum of squared x distances, ${mlNum(sxx, 2)}). The slope is <b>${mlNum(sxy, 2)} ÷ ${mlNum(sxx, 2)} = ${mlNum(w, 3)}</b>.`,
      view: { D, st: 3, mx, my },
      calc: [`slope w = Σ (x − x̄)(y − ȳ) ÷ Σ (x − x̄)² = ${mlNum(sxy, 3)} ÷ ${mlNum(sxx, 3)} = ${mlNum(w, 4)}`]
    });
    steps.push({
      note: `Pass a line with that slope through the middle point: ${mlLineTxt(w, b, 3)}. Its mean squared error is <b>${mlNum(mse, 3)}</b>, and no other straight line does better.`,
      why: p.noise === 0 ? "With no noise the points sit exactly on y = 1.5x + 2, and the formula recovers it exactly." : "Noise moves the answer a little away from the true 1.5 and 2. More points pull it back.",
      view: { D, st: 4, mx, my, w, b },
      calc: [`b = ȳ − w·x̄ = ${mlNum(my, 3)} − ${mlNum(w, 3)} × ${mlNum(mx, 3)} = ${mlNum(b, 4)}`, `mean squared error = ${mlNum(mse, 4)}`],
      metrics: [["Slope", mlNum(w, 3)], ["Intercept", mlNum(b, 3)], ["True line", "y = 1.5x + 2"], ["MSE", mlNum(mse, 3)]],
      deep: `scikit-learn's LinearRegression gives exactly these numbers (Learners Room tests it). With many features the same idea becomes the "normal equations", solved with matrices.`
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 620, H: 420, x: [-0.5, 8.5], y: [-3, 19], clip: true });
    let g = P.axes({ nx: 8, ny: 5, xl: "x", yl: "y" });
    if (v.st >= 2) v.D.xs.forEach((x, i) => {
      const y = v.D.ys[i], s = (x - v.mx) * (y - v.my) > 0, x0 = P.X(Math.min(x, v.mx)), y0 = P.Y(Math.max(y, v.my));
      g += `<rect data-k="bx${i}" class="ml-box ${s ? "pos" : "neg"}${v.st >= 4 ? " dim" : ""}" x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${Math.abs(P.X(x) - P.X(v.mx)).toFixed(1)}" height="${Math.abs(P.Y(y) - P.Y(v.my)).toFixed(1)}"/>`;
    });
    if (v.st >= 1) g += P.line("mx", v.mx, -3, v.mx, 19, "ml-mark b") + P.line("my", -0.5, v.my, 8.5, v.my, "ml-mark b");
    if (v.st >= 4) g += P.line("fit", -0.5, v.b - 0.5 * v.w, 8.5, v.b + 8.5 * v.w, "ml-fit a");
    v.D.xs.forEach((x, i) => g += P.dot("p" + i, x, v.D.ys[i], "ml-pt", 6));
    if (v.st >= 1) g += P.dot("m", v.mx, v.my, "ml-star", 8);
    return mlStage([[P.svg(g, "Points, their boxes and the best line") + (v.st >= 2 ? mlLegend([["bx-pos", "rise together"], ["bx-neg", "move opposite"]]) : ""), 1]]);
  }
};
var ML_LR_RATES = [0.01, 0.05, 0.15, 0.2];
ML_SIMS["learning-rate"] = {
  title: "Four step sizes, one valley",
  engine: "train",
  controls: [
    { k: "w0", type: "range", label: "Starting weight", min: -2, max: 6, step: 0.5, def: -1.5 },
    { k: "seed", type: "range", label: "Data (seed)", min: 1, max: 8, def: 2 }
  ],
  run(p) {
    const D = ML.lineData(10, 2, 0, 0.8, p.seed, 0, 4), a = ML.mean(D.xs.map((x) => x * x)), ws = ML.sum(D.xs.map((x, i) => x * D.ys[i])) / ML.sum(D.xs.map((x) => x * x));
    const L = (w) => ML.mse(D.ys, D.xs.map((x) => w * x)), g = (w) => 2 * a * (w - ws), steps = [];
    const runs = ML_LR_RATES.map((r) => {
      const out = [p.w0];
      let w = p.w0;
      for (let i = 0; i < 40; i++) {
        w -= r * g(w);
        out.push(w);
      }
      return out;
    });
    const f = ML_LR_RATES.map((r) => 1 - 2 * a * r), lim = 1 / a;
    [0, 1, 2, 3, 5, 8, 12, 20, 40].forEach((i, k) => {
      const ws_ = runs.map((R) => R[i]);
      const note = k === 0 ? `Four learners start at the same weight, w = ${mlNum(p.w0)}. Each uses a different learning rate: ${ML_LR_RATES.join(", ")}. The valley is the loss; its floor is the best weight, ${mlNum(ws, 3)}.` : k === 1 ? "One step each. The tiny rate barely moves. The biggest rates jump right across the floor." : i === 40 ? `After 40 steps: rate ${ML_LR_RATES[0]} is still on the way (${mlNum(ws_[0], 3)}), ${ML_LR_RATES[1]} and ${ML_LR_RATES[2]} reached the floor, and ${ML_LR_RATES[3]} is at ${mlNum(ws_[3], 2)}: ${Math.abs(f[3]) > 1 ? "it has <b>diverged</b>" : "still bouncing"}.` : `Step ${i}: the four learners are at w = ${ws_.map((w) => Math.abs(w) > 1e3 ? "far off" : mlNum(w, 2)).join(", ")}.`;
      steps.push({
        note,
        why: k === 0 ? "Each step multiplies the distance to the floor by (1 − 2·a·rate), where a is the steepness of this valley. That one number decides everything." : k === 2 ? "A factor between 0 and 1: creeps in from one side. Between −1 and 0: zig-zags in. Beyond −1: every jump is longer than the last." : "",
        view: { D, ws, a, runs, i },
        calc: ML_LR_RATES.map((r, j) => `rate ${r}: distance × (1 − 2 × ${mlNum(a, 3)} × ${r}) = × ${mlNum(f[j], 3)} → w = ${mlNum(ws_[j], 3)}`),
        metrics: ML_LR_RATES.map((r, j) => [`Loss, rate ${r}`, mlNum(L(ws_[j]), 3), Math.abs(f[j]) > 1 && i > 0 ? "bad" : ""]),
        deep: i === 40 ? `For this valley any rate below 1 ÷ a = ${mlNum(lim, 3)} converges, and ${mlNum(lim / 2, 3)} reaches the floor in a single step. Real losses have millions of directions with different steepness, so the rate must suit the steepest one.` : ""
      });
    });
    return { steps };
  },
  draw(v) {
    const L = (w) => ML.mse(v.D.ys, v.D.xs.map((x) => w * x)), P = mlPlot({ W: 620, H: 400, x: [-3, 7], y: [0, Math.max(L(-3), L(7)) * 1.02], clip: true });
    let g = P.axes({ nx: 10, ny: 4, xl: "weight w", yl: "loss" }) + P.curve(L, "val", "ml-curve");
    g += `<circle class="ml-star" cx="${P.X(v.ws).toFixed(1)}" cy="${P.Y(L(v.ws)).toFixed(1)}" r="6"/>`;
    v.runs.forEach((R, j) => {
      const cl = (w2) => Math.max(-3, Math.min(7, w2)), w = cl(R[v.i]);
      if (v.i > 0) {
        const w1 = cl(R[v.i - 1]);
        g += `<path data-k="hop${j}" class="ml-hop ${ML_CL[j]}" d="M${P.X(w1).toFixed(1)} ${P.Y(Math.min(L(w1), P.y1)).toFixed(1)}Q${P.X((w + w1) / 2).toFixed(1)} ${(P.Y(Math.min(Math.max(L(w), L(w1)), P.y1)) - 40).toFixed(1)} ${P.X(w).toFixed(1)} ${P.Y(Math.min(L(w), P.y1)).toFixed(1)}"/>`;
      }
      g += P.dot("b" + j, w, Math.min(L(w), P.y1), "ml-pt " + ML_CL[j], 8 - j * 0.6);
    });
    return mlStage([[P.svg(g, "Four learners on one loss valley") + mlLegend(ML_LR_RATES.map((r, j) => [ML_CL[j], "rate " + r])), 1]]);
  }
};
ML_SIMS["batch-size"] = {
  title: "All at once, or a few at a time",
  engine: "train",
  controls: [
    { k: "batch", type: "seg", label: "Examples per update", opts: [["24", "All 24 (batch)"], ["6", "6 (mini-batch)"], ["1", "1 (stochastic)"]], def: 6 },
    { k: "seed", type: "range", label: "Shuffle order (seed)", min: 1, max: 8, def: 1 }
  ],
  run(p) {
    p = Object.assign({}, p, { batch: +p.batch });
    const D = ML.lineData(24, 3, 2, 1.2, 7, 0, 5), rate = 0.03, E = 10, H = ML.lineSGD(D.xs, D.ys, -1, 8, rate, E, p.batch, p.seed), per = 24 / p.batch, steps = [];
    const best = ML.leastSquares(D.xs, D.ys), bestL = ML.mse(D.ys, ML.predictLine(best.w, best.b, D.xs));
    const at = (e) => H[Math.min(H.length - 1, e * per)];
    steps.push({ note: `24 points and a bad first line. The learning rate is ${rate} for every batch size, and we train for ${E} <b>epochs</b> (passes through all the data).`, why: "An update can use every example, a small batch, or a single one. The choice changes how often and how smoothly the model learns.", view: { D, H, u: 0, best, per }, metrics: [["Updates per epoch", per]] });
    steps.push({
      note: p.batch === 24 ? "Each update averages the gradient over <b>all 24</b> points: one careful step per epoch." : p.batch === 1 ? "Each update uses <b>one</b> point: 24 quick, noisy steps per epoch." : `Each update uses a <b>batch of ${p.batch}</b> shuffled points: ${per} steps per epoch.`,
      why: p.batch === 24 ? "The gradient is exact, but the model waits for the whole dataset before it moves." : "A small batch gives a rough estimate of the gradient, but cheaply, so the model moves much more often.",
      view: { D, H, u: Math.min(H.length - 1, per), best, per },
      calc: H[1].batch ? [`batch 1 uses points ${H[1].batch.slice(0, 8).map((i) => i + 1).join(", ")}${H[1].batch.length > 8 ? ", …" : ""}`] : []
    });
    [1, 2, 5, 10].forEach((e) => {
      const h = at(e);
      steps.push({
        note: `After epoch ${e}: ${h.u} ${h.u === 1 ? "update" : "updates"}, loss ${mlNum(h.loss, 3)}.${e === 10 ? ` The best possible is ${mlNum(bestL, 3)}.` : ""}`,
        why: e === 2 ? p.batch === 1 ? "The path wobbles: each single point pulls the line its own way." : p.batch === 24 ? "Smooth but slow: only one step per pass through the data." : "A middle road: fairly smooth, and several steps per pass." : e === 10 ? p.batch === 24 ? "Ten exact steps are not enough. Small batches would be much further along for the same amount of work." : "Small batches went further for the same work, but they never settle perfectly still: each step still carries the noise of its batch." : "",
        view: { D, H, u: h.u, best, per },
        metrics: [["Epochs", e], ["Updates", h.u], ["Loss", mlNum(h.loss, 3)], ["Best possible", mlNum(bestL, 3)]],
        deep: e === 10 ? "Real training almost always uses mini-batches (often 32 to 1,024 examples): the work fits a GPU well and the slight noise can even help escape poor spots." : ""
      });
    });
    return { steps };
  },
  draw(v) {
    const h = v.H[v.u], P = mlPlot({ W: 460, H: 380, x: [0, 5.5], y: [-4, 22], clip: true });
    let g = P.axes({ nx: 5, ny: 5, xl: "x", yl: "y" }) + P.line("fit", 0, h.b, 5.5, h.w * 5.5 + h.b, "ml-fit a");
    const inB = new Set(h.batch || []);
    v.D.xs.forEach((x, i) => g += P.dot("p" + i, x, v.D.ys[i], "ml-pt" + (inB.has(i) && h.batch.length < 24 ? " b" : ""), 5.5));
    const Q = mlPlot({ W: 360, H: 250, x: [-2, 6], y: [-3, 10], pad: [16, 12, 30, 36] });
    const S = { f: (w, b) => Math.log1p(ML.mse(v.D.ys, ML.predictLine(w, b, v.D.xs))) };
    let q = mlHeat(Q, S, "bowl", 24) + Q.axes({ nx: 4, ny: 4, xl: "slope w", yl: "height b" }) + `<circle class="ml-star" cx="${Q.X(v.best.w).toFixed(1)}" cy="${Q.Y(v.best.b).toFixed(1)}" r="5"/>`;
    q += `<path class="ml-path" d="M${v.H.slice(0, v.u + 1).map((x) => Q.X(x.w).toFixed(1) + " " + Q.Y(x.b).toFixed(1)).join("L")}"/>` + Q.dot("wb", h.w, h.b, "ml-pt a", 6);
    return mlStage([[P.svg(g, "The data and the line"), 1.3], [`<div class="ml-stack"><p class="ml-cap">The path across the loss bowl</p>${Q.svg(q, "Loss bowl")}</div>`, 1]]);
  }
};

// src/js/52-ml-4-fit.js
var mlTruth = (x) => Math.sin(3 * x);
function mlWave(n, seed, noise = 0.25) {
  const r = ML.rng(seed), xs = [], ys = [];
  for (let i = 0; i < n; i++) {
    const x = +(-1 + 2 * (i + 0.15 + 0.7 * r()) / n).toFixed(3);
    xs.push(x);
    ys.push(+(mlTruth(x) + noise * ML.gauss(r)).toFixed(3));
  }
  return { xs, ys };
}
var mlPolyMse = (m, S) => ML.mse(S.ys, S.xs.map((x) => ML.polyAt(m, x)));
var mlPolyPath = (P, m, k, cls) => P.curve((x) => ML.polyAt(m, x), k, cls || "ml-curve a", 90, -1.05, 1.05);
function mlHomes() {
  const r = ML.rng(11), X = [], y = [];
  for (let i = 0; i < 30; i++) {
    const rooms = 1 + Math.floor(r() * 6), area = Math.round(25 + rooms * 22 + 18 * ML.gauss(r));
    X.push([area, rooms]);
    y.push(Math.round(30 + 1.1 * area + 18 * rooms + 15 * ML.gauss(r)));
  }
  return { X, y };
}
ML_SIMS["feature-scaling"] = {
  title: "Same data, different shape of valley",
  engine: "train",
  controls: [{ k: "mode", type: "seg", label: "Features", opts: [["raw", "As measured (m² and rooms)"], ["scaled", "Standardised"]], def: "raw" }],
  run(p) {
    const H0 = mlHomes(), my = ML.mean(H0.y), y = H0.y.map((v) => v - my), Sd = ML.standardize(H0.X);
    const X = p.mode === "raw" ? H0.X.map((r) => r.map((v, j) => v - Sd.mu[j])) : Sd.Z, n = X.length;
    const C = [0, 1].map((i) => [0, 1].map((j) => ML.sum(X.map((r) => r[i] * r[j])) / n)), tr = C[0][0] + C[1][1], dt = ML.det2(C), disc = Math.sqrt(tr * tr / 4 - dt), lmax = tr / 2 + disc, lmin = tr / 2 - disc;
    const rate = +(0.9 / lmax).toPrecision(2), N = 100, H = ML.linearGD(X, y, [0, 0], 0, rate, N), best = ML.linearFit(X, y), bestL = ML.mse(y, ML.linearPredict(best, X));
    const hit = H.findIndex((h) => h.loss - bestL < 0.01 * bestL), steps = [];
    const names = p.mode === "raw" ? ["w for area (per m²)", "w for rooms"] : ["w for area (scaled)", "w for rooms (scaled)"];
    steps.push({
      note: p.mode === "raw" ? `30 homes: floor area runs from ${Math.min(...H0.X.map((r) => r[0]))} to ${Math.max(...H0.X.map((r) => r[0]))} m², rooms only from 1 to 6. Their spreads differ about ${mlNum(Math.sqrt(C[0][0] / C[1][1]), 0)} times.` : `The same 30 homes, with each feature <b>standardised</b>: minus its average, divided by its spread. Now both have spread 1.`,
      why: p.mode === "raw" ? "Gradient descent does not know what a square metre is. It only sees that one column has much bigger numbers." : "Standardising changes the units, not the information: the model can still predict exactly as well.",
      view: { X, y, H, u: 0, best },
      calc: p.mode === "raw" ? [`spread of area = ${mlNum(Math.sqrt(C[0][0]), 2)} m²`, `spread of rooms = ${mlNum(Math.sqrt(C[1][1]), 2)}`] : [`area: (m² − ${mlNum(Sd.mu[0], 1)}) ÷ ${mlNum(Sd.sd[0], 2)}`, `rooms: (rooms − ${mlNum(Sd.mu[1], 2)}) ÷ ${mlNum(Sd.sd[1], 2)}`]
    });
    steps.push({
      note: `The loss over the two weights is a ${lmax / lmin > 20 ? "<b>long, thin valley</b>" : "<b>round bowl</b>"}: it is ${mlNum(lmax / lmin, 0)} times steeper across than along.`,
      why: "The safe learning rate is set by the steepest direction. In a long valley that rate is tiny for the gentle direction, so progress along it crawls.",
      view: { X, y, H, u: 0, best },
      calc: [`steepness: ${mlNum(lmax, 3)} and ${mlNum(lmin, 4)}`, `ratio = ${mlNum(lmax / lmin, 1)}`, `largest safe rate ≈ 1 ÷ ${mlNum(lmax, 3)}, so use ${rate}`],
      metrics: [["Steepness ratio", mlNum(lmax / lmin, 0)], ["Learning rate", rate]]
    });
    [1, 5, 20, 100].forEach((i) => {
      const h = H[i];
      steps.push({
        note: `Step ${i}: loss ${mlNum(h.loss, 1)} (best possible ${mlNum(bestL, 1)}).`,
        why: i === 5 ? lmax / lmin > 20 ? "The path drops quickly into the valley floor, then barely moves along it." : "The path heads almost straight for the bottom." : i === 100 ? hit > 0 ? `It got within 1% of the best loss at step ${hit}.` : "After 100 steps it is still far from the best loss." : "",
        view: { X, y, H, u: i, best },
        metrics: [["Step", i], [names[0], mlNum(h.w[0], 3)], [names[1], mlNum(h.w[1], 3)], ["Loss", mlNum(h.loss, 1)], ["Within 1% of best", hit > 0 && i >= hit ? "at step " + hit : "not yet", hit > 0 && i >= hit ? "ok" : "bad"]],
        deep: i === 100 ? "Standardise before gradient descent, k-nearest neighbours, SVMs and neural networks. Trees do not care about scale. Always compute the average and spread on the training data only, then apply them to new data." : ""
      });
    });
    return { steps };
  },
  draw(v) {
    const bw = v.best.w, pts = v.H.map((h) => h.w).concat([bw, [0, 0]]), ext = (j) => {
      const a = Math.min(...pts.map((q2) => q2[j])), b = Math.max(...pts.map((q2) => q2[j])), m = (b - a) * 0.12 || 1;
      return [a - m, b + m];
    };
    const Q = mlPlot({ W: 560, H: 420, x: ext(0), y: ext(1), clip: true });
    const S = { f: (a, b) => Math.log1p(ML.mse(v.y, v.X.map((r) => a * r[0] + b * r[1]))) };
    let q = mlHeat(Q, S, "bowl", 34) + Q.axes({ nx: 5, ny: 5, xl: "weight for area", yl: "weight for rooms" }) + `<circle class="ml-star" cx="${Q.X(bw[0]).toFixed(1)}" cy="${Q.Y(bw[1]).toFixed(1)}" r="6"/>`;
    q += `<path class="ml-path" d="M${v.H.slice(0, v.u + 1).map((h) => Q.X(h.w[0]).toFixed(1) + " " + Q.Y(h.w[1]).toFixed(1)).join("L")}"/>` + Q.dot("wb", v.H[v.u].w[0], v.H[v.u].w[1], "ml-pt a", 7);
    return mlStage([[Q.svg(q, "Loss over the two weights, and the path of gradient descent"), 1]]);
  }
};
var mlRingFeat = (r, mode3) => mode3 === "r" ? [r[0], r[1], r[0] * r[0] + r[1] * r[1]] : r.slice();
ML_SIMS["feature-engineering"] = {
  title: "Add the right column",
  engine: "train",
  controls: [
    { k: "feat", type: "seg", label: "Features the model sees", opts: [["xy", "x and y"], ["r", "x, y and x² + y²"]], def: "xy" },
    { k: "seed", type: "range", label: "Data (seed)", min: 1, max: 8, def: 1 }
  ],
  run(p) {
    const D = ML.rings(40, p.seed), T = ML.rings(100, p.seed + 50), X = D.X.map((r) => mlRingFeat(r, p.feat)), H = ML.logisticGD(X, D.y, X[0].map(() => 0), 0, 0.5, 2e3), fin = H[H.length - 1], steps = [];
    const predict = (m) => (r) => ML.sigmoid(ML.dot(m.w, mlRingFeat(r, p.feat)) + m.b) >= 0.5 ? 1 : 0;
    const tacc = ML.accuracy(T.y, T.X.map(predict(fin)));
    steps.push({ note: "80 points: one class in a small ring, the other in a wide ring around it. The model is logistic regression, which can only draw a <b>straight</b> boundary through the features it is given.", why: 'Many real patterns are not straight: "too hot or too cold", "too far from normal".', view: { D, feat: p.feat } });
    if (p.feat === "r") steps.push({ note: "Add one new column: <b>x² + y²</b>, the squared distance from the centre. Laid out on that one number, the two rings already sit apart.", why: "This is feature engineering: using what you know about the problem to compute a more useful input.", view: { D, feat: p.feat, strip: true }, calc: D.X.slice(0, 3).map((r) => `(${r[0]}, ${r[1]}) → ${mlNum(r[0] * r[0] + r[1] * r[1], 2)}`) });
    [0, 20, 2e3].forEach((i) => {
      const h = H[i];
      steps.push({
        note: i === 0 ? "Train it: every weight starts at 0, so the model says 50% everywhere." : i === 2e3 ? p.feat === "xy" ? `After 2,000 steps the best straight line gets only <b>${mlPctS(h.acc, 0)}</b> right. No straight line can split a ring from its middle.` : `After 2,000 steps it gets <b>${mlPctS(h.acc, 0)}</b> right. A straight cut on x² + y² is a <b>circle</b> back on the map.` : `Step ${i}: log loss ${mlNum(h.loss, 3)}, accuracy ${mlPctS(h.acc, 0)}.`,
        why: i === 2e3 && p.feat === "r" ? 'The model is still "linear", but linear in the new column. Choosing columns well often matters more than choosing a fancier model.' : "",
        view: { D, feat: p.feat, h, strip: p.feat === "r" },
        calc: [`score = ${h.w.map((w, j) => `${mlNum(w, 3)}×${["x", "y", "(x²+y²)"][j]}`).join(" + ")} ${h.b < 0 ? "−" : "+"} ${mlNum(Math.abs(h.b), 3)}`],
        metrics: [["Step", i], ["Log loss", mlNum(h.loss, 3)], ["Accuracy", mlPctS(h.acc, 0), i === 2e3 ? h.acc > 0.9 ? "ok" : "bad" : ""]]
      });
    });
    steps.push({
      note: `On 200 new points from the same rings it scores <b>${mlPctS(tacc, 0)}</b>.`,
      view: { D, feat: p.feat, h: fin, strip: p.feat === "r", T },
      metrics: [["Accuracy on new points", mlPctS(tacc, 0), tacc > 0.9 ? "ok" : "bad"]],
      deep: "Other everyday feature engineering: one-hot columns for categories (colour = red becomes is_red = 1), day of week from a date, price per m² from price and area, the log of a skewed amount. Neural networks learn many such features on their own, which is a big part of why they work."
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 440, H: 420, x: [-3.6, 3.6], y: [-3.6, 3.6], clip: true });
    let g = (v.h ? mlRegion(P, (x, y) => ({ p: ML.sigmoid(ML.dot(v.h.w, mlRingFeat([x, y], v.feat)) + v.h.b) }), 32) : "") + P.axes({ nx: 6, ny: 6, xl: "x", yl: "y" });
    if (v.T) v.T.X.forEach((r, i) => g += P.dot("t" + i, r[0], r[1], "ml-pt t " + ML_CL[v.T.y[i]], 3));
    v.D.X.forEach((r, i) => g += P.dot("p" + i, r[0], r[1], "ml-pt " + ML_CL[v.D.y[i]], 5));
    const map = P.svg(g, "The two rings and the model's answer at every spot") + mlLegend([["a", "inner ring"], ["b", "outer ring"]]);
    if (!v.strip) return mlStage([[map, 1]]);
    const R = mlPlot({ W: 300, H: 420, x: [-0.5, 1.5], y: [0, 11], pad: [18, 12, 34, 40] });
    let s = R.axes({ nx: 1, ny: 5, nox: true, yl: "x² + y²" });
    v.D.X.forEach((r, i) => s += R.dot("s" + i, v.D.y[i] * 0.8 + 0.1 + i * 37 % 10 / 40, Math.min(10.8, r[0] * r[0] + r[1] * r[1]), "ml-pt " + ML_CL[v.D.y[i]], 4.5));
    if (v.h && Math.abs(v.h.w[2]) > 1e-9) {
      const c = -v.h.b / v.h.w[2];
      if (c > 0 && c < 11) s += R.line("cut", -0.5, c, 1.5, c, "ml-mark b");
    }
    return mlStage([[map, 1.4], [R.svg(s, "Each point by its distance from the centre"), 1]]);
  }
};
ML_SIMS["train-test-split"] = {
  title: "Hold some data back",
  engine: "train",
  controls: [
    { k: "model", type: "seg", label: "Model", opts: [["1", "Straight line"], ["3", "Gentle curve (degree 3)"], ["9", "Wiggly curve (degree 9)"]], def: 9 },
    { k: "test", type: "range", label: "Share kept for testing", min: 0.1, max: 0.5, step: 0.1, def: 0.3, fmt: (v) => Math.round(v * 100) + "%" },
    { k: "seed", type: "range", label: "Shuffle (seed)", min: 1, max: 8, def: 1 }
  ],
  run(p) {
    p = Object.assign({}, p, { model: +p.model });
    const D = mlWave(30, 3, 0.3), S = ML.split(30, p.test, p.seed), tr = { xs: S.train.map((i) => D.xs[i]), ys: S.train.map((i) => D.ys[i]) }, te = { xs: S.test.map((i) => D.xs[i]), ys: S.test.map((i) => D.ys[i]) };
    const m = ML.polyFit(tr.xs, tr.ys, p.model), eTr = mlPolyMse(m, tr), eTe = mlPolyMse(m, te), steps = [];
    const name = p.model === 1 ? "a straight line" : `a degree-${p.model} curve`;
    steps.push({ note: "30 measurements. We want a model that predicts well on measurements we have <b>not</b> taken yet. How can we check that today?", view: { D, S, stage: 0 } });
    steps.push({ note: `Shuffle, then set aside ${S.test.length} of them (${Math.round(p.test * 100)}%) as the <b>test set</b>. The model never sees these during training.`, why: "A shuffle stops the test set being, say, only the newest or the biggest examples.", view: { D, S, stage: 1 }, calc: [`training: ${S.train.length} points`, `test: ${S.test.length} points (numbers ${S.test.map((i) => i + 1).join(", ")})`], metrics: [["Training", S.train.length], ["Test", S.test.length]] });
    steps.push({ note: `Fit ${name} to the ${S.train.length} training points only. Its error on them is <b>${mlNum(eTr, 3)}</b>.`, why: "This number is flattering: the model was tuned to exactly these points.", view: { D, S, stage: 2, m }, calc: [`training MSE = ${mlNum(eTr, 4)}`], metrics: [["Training error", mlNum(eTr, 3)]] });
    steps.push({
      note: `Now score it on the test points it never saw: <b>${mlNum(eTe, 3)}</b>. ${eTe > 2 * eTr ? `That is ${mlNum(eTe / eTr, 1)} times worse. The training score was hiding the truth.` : "Close to the training error: this model generalises well."}`,
      why: "The test error is your best estimate of how the model will do on tomorrow's data.",
      view: { D, S, stage: 3, m },
      calc: [`test MSE = ${mlNum(eTe, 4)}`],
      metrics: [["Training error", mlNum(eTr, 3)], ["Test error", mlNum(eTe, 3), eTe > 2 * eTr ? "bad" : "ok"]],
      deep: 'Rules that keep the test honest: split before looking at the data closely; never tune settings on the test set (use a third "validation" set or cross-validation, in the Evaluation track); for time series, test on the future, not a random shuffle.'
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 620, H: 400, x: [-1.1, 1.1], y: [-2, 2], clip: true }), te = new Set(v.S.test);
    let g = P.axes({ nx: 4, ny: 4, xl: "x", yl: "y" });
    if (v.m) g += mlPolyPath(P, v.m, "cv");
    v.D.xs.forEach((x, i) => g += P.dot("p" + i, x, v.D.ys[i], "ml-pt" + (v.stage >= 1 ? te.has(i) ? " b" + (v.stage === 2 ? " dim" : "") : " a" : ""), 6));
    return mlStage([[P.svg(g, "Training and test points with the fitted model") + (v.stage >= 1 ? mlLegend([["a", "training"], ["b", "test"]]) : ""), 1]]);
  }
};
ML_SIMS["overfitting"] = {
  title: "Too simple, just right, too wiggly",
  engine: "train",
  controls: [
    { k: "deg", type: "range", label: "Model complexity (curve degree)", min: 0, max: 9, step: 1, def: 3 },
    { k: "seed", type: "range", label: "Data (seed)", min: 1, max: 8, def: 2 }
  ],
  run(p) {
    const D = mlWave(12, p.seed), T = mlWave(60, p.seed + 40), fits = Array.from({ length: 10 }, (_, d2) => ML.polyFit(D.xs, D.ys, d2)), steps = [];
    const tr = fits.map((m) => mlPolyMse(m, D)), te = fits.map((m) => mlPolyMse(m, T)), best = te.indexOf(Math.min(...te)), d = p.deg;
    const kind = d <= 1 ? "under" : te[d] > 2 * te[best] ? "over" : "ok";
    steps.push({ note: "12 training points from a wavy pattern plus noise. The model is a curve whose <b>degree</b> sets how much it can bend.", view: { D, deg: null } });
    steps.push({
      note: `Degree ${d}: ${d === 0 ? "a flat line" : d === 1 ? "a straight line" : `a curve with up to ${d - 1} bends`}. Training error: <b>${mlNum(tr[d], 3)}</b>.`,
      why: kind === "under" ? "Too simple to follow the wave: it misses the pattern itself. That is underfitting." : d >= 9 ? "It threads almost every training point, noise included." : "It follows the broad wave without chasing every point.",
      view: { D, deg: d, m: fits[d] },
      calc: [`training MSE = ${mlNum(tr[d], 4)}`]
    });
    steps.push({
      note: `60 new points from the same pattern (hollow). Test error: <b>${mlNum(te[d], 3)}</b>.`,
      why: kind === "over" ? "Between the training points the curve swings wildly, so new points land far from it. That is overfitting: it memorised the noise." : kind === "under" ? "Bad on old and new points alike: a sign of underfitting." : "Nearly as good on new points as on the training points: it learned the pattern, not the noise.",
      view: { D, T, deg: d, m: fits[d] },
      calc: [`test MSE = ${mlNum(te[d], 4)}`],
      metrics: [["Training error", mlNum(tr[d], 3)], ["Test error", mlNum(te[d], 3), kind === "ok" ? "ok" : "bad"]]
    });
    steps.push({
      note: `Fit every degree from 0 to 9. Training error only ever falls; test error falls, then rises. The best degree on the test points is <b>${best}</b>.`,
      why: "The bottom of the test curve is the sweet spot between underfitting (left) and overfitting (right).",
      view: { D, T, deg: d, m: fits[d], chart: { tr, te, best } },
      calc: tr.map((e, k) => `degree ${k}: train ${mlNum(e, 3)}, test ${mlNum(te[k], 3)}`),
      metrics: [["Your degree", d], ["Best degree", best, "ok"]]
    });
    steps.push({
      note: "The true pattern (dashed green) was y = sin(3x). A good model finds it; an overfitted one adds a story about the noise.",
      view: { D, T, deg: d, m: fits[d], chart: { tr, te, best }, truth: true },
      deep: "With 12 points, degree 9 has 10 numbers to set: enough to pass almost exactly through every point. Degree 11 would hit all 12 exactly (training error 0). More data, a simpler model, or regularisation (two lessons on) all fight overfitting."
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 520, H: 400, x: [-1.1, 1.1], y: [-2, 2], clip: true });
    let g = P.axes({ nx: 4, ny: 4, xl: "x", yl: "y" });
    if (v.truth) g += P.curve(mlTruth, "tr", "ml-true", 80, -1.05, 1.05);
    if (v.m) g += mlPolyPath(P, v.m, "cv");
    if (v.T) v.T.xs.forEach((x, i) => g += P.dot("t" + i, x, v.T.ys[i], "ml-pt t", 3.5));
    v.D.xs.forEach((x, i) => g += P.dot("p" + i, x, v.D.ys[i], "ml-pt", 6));
    const main = P.svg(g, "Training points and the fitted curve");
    if (!v.chart) return mlStage([[main, 1]]);
    const c = v.chart, top = Math.min(1.2, Math.max(...c.te.slice(0, 8)) * 1.1), R = mlPlot({ W: 340, H: 300, x: [-0.5, 9.5], y: [0, top], pad: [16, 12, 30, 40], clip: true });
    let r = R.axes({ nx: 9, ny: 3, xl: "degree", yl: "error" });
    r += `<path class="ml-curve" d="M${c.tr.map((e, k) => R.X(k).toFixed(1) + " " + R.clampY(R.Y(e)).toFixed(1)).join("L")}"/><path class="ml-curve b" d="M${c.te.map((e, k) => R.X(k).toFixed(1) + " " + R.clampY(R.Y(Math.min(e, top * 1.5))).toFixed(1)).join("L")}"/>`;
    r += R.line("yd", v.deg, 0, v.deg, top, "ml-mark a") + R.dot("bd", c.best, c.te[c.best], "ml-star", 6);
    return mlStage([[main, 1.4], [R.svg(r, "Training and test error for every degree") + mlLegend([["line", "training"], ["b line", "test"], ["a line", "your degree"]]), 1]]);
  }
};
ML_SIMS["bias-variance"] = {
  title: "Wrong on average, or different every time",
  engine: "train",
  controls: [{ k: "deg", type: "seg", label: "Model", opts: [["1", "Straight line"], ["3", "Degree 3"], ["9", "Degree 9"]], def: 3 }],
  run(p) {
    p = Object.assign({}, p, { deg: +p.deg });
    const K = 8, sets = Array.from({ length: K }, (_, s) => mlWave(12, 100 + s)), fits = sets.map((S) => ML.polyFit(S.xs, S.ys, p.deg)), grid = Array.from({ length: 41 }, (_, i) => -0.95 + 1.9 * i / 40), steps = [];
    const P = fits.map((m) => grid.map((x) => ML.polyAt(m, x))), avg = grid.map((_, j) => ML.mean(P.map((r) => r[j])));
    const bias2 = ML.mean(grid.map((x, j) => (avg[j] - mlTruth(x)) ** 2)), vari = ML.mean(grid.map((_, j) => ML.mean(P.map((r) => (r[j] - avg[j]) ** 2))));
    [1, 2, 4, 8].forEach((k) => steps.push({
      note: k === 1 ? `Collect 12 points and fit a ${p.deg === 1 ? "straight line" : "degree-" + p.deg + " curve"}.` : `Collect a fresh set of 12 points from the same pattern and fit again. ${k} fits so far.`,
      why: k === 1 ? "Imagine you could repeat the whole data collection. Every time, the noise would come out differently." : k === 2 ? "Same pattern, same model, different noise: the fitted curve changes." : "",
      view: { sets, k, deg: p.deg },
      metrics: [["Datasets", k]]
    }));
    steps.push({
      note: `The thick line is the <b>average</b> of the 8 fits; the green dashes are the truth. The gap between them is the <b>bias</b>: ${mlNum(bias2, 4)}.`,
      why: p.deg === 1 ? "A straight line cannot bend with the wave, so even on average it is wrong. High bias." : "On average the curve lands close to the truth: low bias.",
      view: { sets, k: K, deg: p.deg, avg: true },
      calc: [`bias² = average over x of (mean fit − truth)² = ${mlNum(bias2, 5)}`]
    });
    steps.push({
      note: `How far the 8 fits scatter around their average is the <b>variance</b>: ${mlNum(vari, 4)}.`,
      why: p.deg === 9 ? "Each fit chases its own noise, so they disagree wildly. High variance: the model depends too much on which data it happened to get." : p.deg === 1 ? "The lines barely differ: low variance, but they are all wrong in the same way." : "The fits stay close to each other: modest variance.",
      view: { sets, k: K, deg: p.deg, avg: true },
      calc: [`variance = average over x of the spread of the 8 fits = ${mlNum(vari, 5)}`],
      metrics: [["Bias²", mlNum(bias2, 4), bias2 > 0.05 ? "bad" : "ok"], ["Variance", mlNum(vari, 4), vari > 0.05 ? "bad" : "ok"], ["Bias² + variance", mlNum(bias2 + vari, 4)]],
      deep: "Expected test error = bias² + variance + the noise nobody can remove (here 0.25² = 0.0625). Simple models: high bias, low variance. Flexible models: low bias, high variance. More data lowers variance; regularisation trades a little bias for a lot less variance."
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 620, H: 420, x: [-1.05, 1.05], y: [-2, 2], clip: true });
    let g = P.axes({ nx: 4, ny: 4, xl: "x", yl: "y" });
    const fits = v.sets.map((S2) => ML.polyFit(S2.xs, S2.ys, v.deg));
    if (v.avg) g += P.curve(mlTruth, "tr", "ml-true", 80, -0.95, 0.95);
    fits.slice(0, v.k).forEach((m, s) => g += P.curve((x) => ML.polyAt(m, x), "f" + s, "ml-curve thin" + (s === v.k - 1 && !v.avg ? " a" : ""), 80, -0.95, 0.95));
    if (v.avg) g += P.curve((x) => ML.mean(fits.map((m) => ML.polyAt(m, x))), "avg", "ml-curve a thick", 80, -0.95, 0.95);
    const S = v.sets[v.k - 1];
    if (!v.avg) S.xs.forEach((x, i) => g += P.dot("p" + i, x, S.ys[i], "ml-pt", 5.5));
    return mlStage([[P.svg(g, "Fits from different datasets") + (v.avg ? mlLegend([["line", "one fit each"], ["a line", "average fit"], ["true", "truth"]]) : ""), 1]]);
  }
};
var ML_LAMS = ["0", "0.00001", "0.0001", "0.001", "0.01", "0.1", "1"];
ML_SIMS["regularization"] = {
  title: "Calm a wiggly model down",
  engine: "train",
  controls: [
    { k: "lam", type: "seg", label: "Penalty strength λ", opts: ML_LAMS.map((l) => [l, l]), def: "0.001" },
    { k: "seed", type: "range", label: "Data (seed)", min: 1, max: 8, def: 2 }
  ],
  run(p) {
    const D = mlWave(12, p.seed), T = mlWave(60, p.seed + 40), deg = 9, lam = +p.lam, steps = [];
    const all = ML_LAMS.map((l) => ML.polyFit(D.xs, D.ys, deg, +l)), m0 = all[0], m = all[ML_LAMS.indexOf(p.lam)];
    const te = all.map((f) => mlPolyMse(f, T)), tr = all.map((f) => mlPolyMse(f, D)), big = (f) => Math.max(...f.w.map(Math.abs)), best = te.indexOf(Math.min(...te));
    steps.push({ note: "A degree-9 curve on 12 points, fitted with no penalty: it overfits, swinging hard between points.", view: { D, m: m0, m0 }, calc: [`biggest weight = ${mlNum(big(m0), 1)}`], metrics: [["Training error", mlNum(tr[0], 3)], ["Test error", mlNum(te[0], 3), "bad"]] });
    steps.push({ note: "Look at its weights: some are huge, pushing and pulling against each other to hit every point.", why: "Wild wiggles need big weights. Small weights can only make gentle curves.", view: { D, m: m0, m0, bars: true }, calc: m0.w.map((w, j) => `x^${j + 1}: ${mlNum(w, 2)}`) });
    steps.push({
      note: `Add a <b>penalty</b> to the loss: λ × (sum of squared weights), with λ = ${p.lam}. Training now balances fitting the points against keeping weights small.`,
      why: "This is ridge (L2) regularisation. The intercept is not penalised.",
      view: { D, m, m0, bars: true },
      calc: [`loss = mean squared error + ${p.lam} × Σ w²`, `biggest weight: ${mlNum(big(m0), 1)} → ${mlNum(big(m), 2)}`],
      metrics: [["λ", p.lam], ["Biggest weight", mlNum(big(m), 2)]]
    });
    steps.push({
      note: `${lam === 0 ? "With no penalty nothing changes." : "The curve calms down."} Training error ${mlNum(tr[0], 3)} → ${mlNum(tr[ML_LAMS.indexOf(p.lam)], 3)}; test error ${mlNum(te[0], 3)} → <b>${mlNum(te[ML_LAMS.indexOf(p.lam)], 3)}</b>.`,
      why: lam === 0 ? "λ = 0 is no penalty at all: still overfitting." : lam >= 0.1 ? "So strong that the curve is flattened too far: now it underfits." : "The training error rose a little, the test error fell a lot: a good trade.",
      view: { D, T, m, m0, bars: true },
      metrics: [["Training error", mlNum(tr[ML_LAMS.indexOf(p.lam)], 3)], ["Test error", mlNum(te[ML_LAMS.indexOf(p.lam)], 3), te[ML_LAMS.indexOf(p.lam)] < te[0] / 2 ? "ok" : "bad"]]
    });
    steps.push({
      note: `Across every λ, the best test error here is at λ = <b>${ML_LAMS[best]}</b>.`,
      why: "λ is a setting you choose, not a weight the model learns. Choose it on validation data, never on the test set.",
      view: { D, T, m, m0, bars: true },
      calc: ML_LAMS.map((l, k) => `λ = ${l}: train ${mlNum(tr[k], 3)}, test ${mlNum(te[k], 3)}`),
      metrics: [["Best λ", ML_LAMS[best], "ok"]],
      deep: 'Lasso (L1) fines the absolute size of weights instead, and drives some of them to exactly zero, which also picks features. Neural networks use the same idea as "weight decay", plus dropout and early stopping.'
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 500, H: 400, x: [-1.1, 1.1], y: [-2, 2], clip: true });
    let g = P.axes({ nx: 4, ny: 4, xl: "x", yl: "y" }) + mlPolyPath(P, v.m, "cv");
    if (v.T) v.T.xs.forEach((x, i) => g += P.dot("t" + i, x, v.T.ys[i], "ml-pt t", 3.5));
    v.D.xs.forEach((x, i) => g += P.dot("p" + i, x, v.D.ys[i], "ml-pt", 6));
    const main = P.svg(g, "Training points and the fitted curve");
    if (!v.bars) return mlStage([[main, 1]]);
    const sq = (w) => Math.sign(w) * Math.sqrt(Math.abs(w)), top = Math.max(1, ...v.m0.w.map((w) => Math.sqrt(Math.abs(w)))) * 1.08, R = mlPlot({ W: 340, H: 400, x: [-0.5, 8.5], y: [-top, top], pad: [18, 10, 30, 44] });
    let r = R.axes({ nx: 1, ny: 2, nox: true, noy: true }) + R.line("z", -0.5, 0, 8.5, 0, "ml-grid zero");
    v.m.w.forEach((w, j) => {
      const t = R.Y(Math.max(0, sq(w))), b = R.Y(Math.min(0, sq(w)));
      r += `<rect data-k="w${j}" class="ml-bar on" x="${(R.X(j) - 12).toFixed(1)}" y="${t.toFixed(1)}" width="24" height="${Math.max(1, b - t).toFixed(1)}"/><text class="ml-tick" x="${R.X(j).toFixed(1)}" y="${R.b + 18}" text-anchor="middle">x${"¹²³⁴⁵⁶⁷⁸⁹"[j]}</text>`;
    });
    return mlStage([[main, 1.3], [`<div class="ml-stack"><p class="ml-cap">Weights (square-root scale)</p>${R.svg(r, "The curve's weights")}</div>`, 1]]);
  }
};
ML_SIMS["logistic-regression"] = {
  title: "A straight line that gives chances",
  engine: "train",
  controls: [
    { k: "rate", type: "seg", label: "Learning rate", opts: [["0.05", "0.05"], ["0.5", "0.5"], ["2", "2"]], def: "0.5" },
    { k: "seed", type: "range", label: "Data (seed)", min: 1, max: 8, def: 3 }
  ],
  run(p) {
    const D = ML.blobs([[2, 2], [4.5, 4]], 20, 1, p.seed), H = ML.logisticGD(D.X, D.y, [0, 0], 0, +p.rate, 1e3), steps = [];
    steps.push({ note: "40 emails described by two scores (links and shouting); 20 are spam (violet), 20 are not (orange). Can a model give each email a <b>chance</b> of being spam?", view: { D, h: null } });
    steps.push({
      note: "Logistic regression first adds up a weighted score, like linear regression: z = w₁x₁ + w₂x₂ + b. Then it squeezes z into 0 to 1 with the <b>sigmoid</b>: 1 ÷ (1 + e^−z).",
      why: "Big positive z gives nearly 1 (surely spam), big negative z nearly 0, and z = 0 exactly 50%.",
      view: { D, h: H[0] },
      calc: ["σ(−4) = 0.018, σ(0) = 0.5, σ(4) = 0.982"],
      metrics: [["Weights", "0, 0, 0"], ["Every chance", "50%"]]
    });
    [1, 10, 100, 1e3].forEach((i) => {
      const h = H[i];
      steps.push({
        note: `Step ${i}: log loss ${mlNum(h.loss, 3)}, ${mlPctS(h.acc, 0)} correct. The line where the chance is exactly 50% is the <b>decision boundary</b>.`,
        why: i === 1 ? "Each step nudges the weights against the gradient of the log loss, which is (chance − truth) × features, averaged." : i === 1e3 ? "Far from the boundary the colour is deep (confident); near it, pale (unsure)." : "",
        view: { D, h },
        calc: [`z = ${mlNum(h.w[0], 3)}x₁ ${h.w[1] < 0 ? "−" : "+"} ${mlNum(Math.abs(h.w[1]), 3)}x₂ ${h.b < 0 ? "−" : "+"} ${mlNum(Math.abs(h.b), 3)}`, `∂loss/∂b = average(chance − truth) = ${mlNum(h.gb, 4)}`],
        metrics: [["Step", i], ["Log loss", mlNum(h.loss, 3)], ["Accuracy", mlPctS(h.acc, 0)]],
        deep: i === 1e3 ? "Log loss punishes confident mistakes hardest: saying 1% for an email that is spam costs −ln(0.01) = 4.6, saying 40% costs only 0.92. Despite the name, logistic regression is a classifier." : ""
      });
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 460, H: 420, x: [-0.5, 7], y: [-0.5, 7], clip: true });
    let g = (v.h ? mlRegion(P, (x, y) => ({ p: ML.sigmoid(v.h.w[0] * x + v.h.w[1] * y + v.h.b) }), 30) : "") + P.axes({ nx: 7, ny: 7, xl: "links", yl: "shouting" });
    if (v.h && Math.abs(v.h.w[1]) > 1e-9) g += P.line("bd", -0.5, -(v.h.b + v.h.w[0] * -0.5) / v.h.w[1], 7, -(v.h.b + v.h.w[0] * 7) / v.h.w[1], "ml-fit a");
    v.D.X.forEach((r, i) => g += P.dot("p" + i, r[0], r[1], "ml-pt " + ML_CL[v.D.y[i]], 5.5));
    const map = P.svg(g, "Emails and the chance of spam at every spot") + mlLegend([["a", "not spam"], ["b", "spam"]]);
    if (!v.h) return mlStage([[map, 1]]);
    const S = mlPlot({ W: 320, H: 420, x: [-8, 8], y: [-0.1, 1.1], pad: [18, 12, 34, 40], clip: true });
    let s = S.axes({ nx: 4, ny: 2, xl: "score z", yl: "chance of spam" }) + S.curve(ML.sigmoid, "sg", "ml-curve a");
    v.D.X.forEach((r, i) => {
      const z = Math.max(-7.8, Math.min(7.8, v.h.w[0] * r[0] + v.h.w[1] * r[1] + v.h.b));
      s += S.dot("z" + i, z, ML.sigmoid(z), "ml-pt " + ML_CL[v.D.y[i]], 4.5);
    });
    return mlStage([[map, 1.4], [S.svg(s, "Every email on the sigmoid"), 1]]);
  }
};
var ML_DB_DATA = { blobs: (s) => ML.blobs([[-1, -0.6], [1, 0.8]], s.n, 0.8, s.seed), moons: (s) => ML.moons(s.n, 0.18, s.seed), rings: (s) => ML.rings(s.n, s.seed) };
var ML_DB_BOX = { blobs: [-3.5, 3.5, -3, 3.5], moons: [-1.6, 2.6, -1.2, 1.7], rings: [-3.6, 3.6, -3.6, 3.6] };
ML_SIMS["decision-boundary"] = {
  title: "Where a model changes its mind",
  engine: "train",
  controls: [
    { k: "data", type: "seg", label: "Data", opts: [["blobs", "Two clouds"], ["moons", "Two moons"], ["rings", "Rings"]], def: "moons" },
    { k: "model", type: "seg", label: "Model", opts: [["lin", "Logistic regression"], ["k1", "1 nearest neighbour"], ["k15", "15 nearest neighbours"]], def: "lin" }
  ],
  run(p) {
    const D = ML_DB_DATA[p.data]({ n: 30, seed: 6 }), T = ML_DB_DATA[p.data]({ n: 100, seed: 60 }), steps = [];
    let predict, desc, how;
    if (p.model === "lin") {
      const H = ML.logisticGD(D.X, D.y, [0, 0], 0, 0.5, 2e3), h = H[H.length - 1];
      predict = (x, y) => +(ML.sigmoid(h.w[0] * x + h.w[1] * y + h.b) >= 0.5);
      desc = "Logistic regression: one straight cut.";
      how = [`trained: z = ${mlNum(h.w[0], 3)}x₁ ${h.w[1] < 0 ? "−" : "+"} ${mlNum(Math.abs(h.w[1]), 3)}x₂ ${h.b < 0 ? "−" : "+"} ${mlNum(Math.abs(h.b), 3)}`, "class B wherever z ≥ 0 (a chance of 50% or more)"];
    } else {
      const k = p.model === "k1" ? 1 : 15;
      predict = (x, y) => ML.knn(D.X, D.y, [x, y], k).label;
      desc = k === 1 ? "One nearest neighbour: copy the label of the closest training point." : "15 nearest neighbours: a vote among the 15 closest.";
      const q = [(ML_DB_BOX[p.data][0] + ML_DB_BOX[p.data][1]) / 2, (ML_DB_BOX[p.data][2] + ML_DB_BOX[p.data][3]) / 2], R = ML.knn(D.X, D.y, q, k);
      how = [`at the centre (${mlNum(q[0], 2)}, ${mlNum(q[1], 2)}): ${R.votes[0] || 0} vote A, ${R.votes[1] || 0} vote B → ${"AB"[R.label]}`, "the same vote at every spot of the map"];
    }
    const tr = ML.accuracy(D.y, D.X.map((r) => predict(r[0], r[1]))), te = ML.accuracy(T.y, T.X.map((r) => predict(r[0], r[1])));
    steps.push({ note: `60 training points, two classes. ${desc}`, view: { D, map: 0 } });
    steps.push({ note: "Ask the trained model about every spot on the map and colour it by the answer. The edge between the colours is the <b>decision boundary</b>.", why: "Every classifier carves the space of inputs into regions. Its boundary shows what it has really learned.", view: { D, map: 1, predict }, calc: how });
    steps.push({ note: `On its own training points it is right <b>${mlPctS(tr, 0)}</b> of the time.${tr === 1 && p.model === "k1" ? " Of course: each point is its own nearest neighbour." : ""}`, view: { D, map: 1, predict, miss: true }, calc: [`right on ${Math.round(tr * 60)} of 60 training points`], metrics: [["Training accuracy", mlPctS(tr, 0)]] });
    steps.push({
      note: `On 200 new points from the same shapes: <b>${mlPctS(te, 0)}</b>.`,
      why: p.model === "lin" ? p.data !== "blobs" ? "A straight boundary cannot follow curved classes: underfitting." : "Two clouds really are split by a straight line, so the simplest model is enough." : p.model === "k1" ? te >= 0.97 ? "The classes here sit far apart, so copying the nearest point works. On noisier data its little islands around single points cost accuracy." : "The boundary bends round single noisy points, little islands that new points fall into: overfitting." : te < 0.85 ? "A vote of 15 blurs small shapes away: the inner ring is too small for it, so it is now too smooth." : "Smoother than one neighbour, yet still free to bend with the data.",
      view: { D, T, map: 1, predict },
      calc: [`right on ${Math.round(te * 200)} of 200 new points`],
      metrics: [["Training accuracy", mlPctS(tr, 0)], ["Accuracy on new points", mlPctS(te, 0), te >= 0.9 ? "ok" : "bad"]],
      deep: "Trees cut the map into rectangles, neural networks into smooth curved shapes, SVMs with kernels into curves with the widest margin. The Algorithms track draws each of them on these same datasets."
    });
    return { steps };
  },
  draw(v, p) {
    const [a, b, c, d] = ML_DB_BOX[p.data], P = mlPlot({ W: 560, H: 440, x: [a, b], y: [c, d], clip: true });
    let g = (v.map ? mlRegion(P, v.predict, 34) : "") + P.axes({ nx: 6, ny: 6, xl: "x₁", yl: "x₂" });
    if (v.T) v.T.X.forEach((r, i) => g += P.dot("t" + i, r[0], r[1], "ml-pt t " + ML_CL[v.T.y[i]], 3));
    v.D.X.forEach((r, i) => {
      const wrong = v.miss && v.predict(r[0], r[1]) !== v.D.y[i];
      g += P.dot("p" + i, r[0], r[1], "ml-pt " + ML_CL[v.D.y[i]] + (wrong ? " miss" : ""), wrong ? 7.5 : 5.5);
    });
    return mlStage([[P.svg(g, "Training points and the model's regions") + mlLegend([["a", "class A"], ["b", "class B"]].concat(v.miss ? [["miss", "wrong"]] : [])), 1]]);
  }
};

// src/js/52-ml-5-algo.js
var mlAcc = (predict, D) => ML.accuracy(D.y, D.X.map((r) => predict(r)));
var ML_MOONS = { box: [-1.6, 2.6, -1.2, 1.7] };
var mlMoonPlot = (W = 520, H = 400) => {
  const [a, b, c, d] = ML_MOONS.box;
  return mlPlot({ W, H, x: [a, b], y: [c, d], clip: true });
};
var mlDots = (P, D, cls = "", r = 5.5, k = "p") => D.X.map((x, i) => P.dot(k + i, x[0], x[1], "ml-pt " + ML_CL[D.y[i]] + cls, r)).join("");
ML_SIMS["k-nearest-neighbours"] = {
  title: "Ask the neighbours",
  engine: "train",
  controls: [{ k: "k", type: "range", label: "Neighbours that vote (k)", min: 1, max: 25, step: 2, def: 5 }, { k: "seed", type: "range", label: "Data (seed)", min: 1, max: 8, def: 2 }],
  run(p) {
    const D = ML.moons(30, 0.25, p.seed), T = ML.moons(100, 0.25, p.seed + 50), q = [0.5, 0.25], R = ML.knn(D.X, D.y, q, p.k), steps = [];
    const ks = Array.from({ length: 13 }, (_, i2) => 1 + 2 * i2), tr = ks.map((k) => mlAcc((r) => ML.knn(D.X, D.y, r, k).label, D)), te = ks.map((k) => mlAcc((r) => ML.knn(D.X, D.y, r, k).label, T));
    const i = ks.indexOf(p.k), best = ks[te.indexOf(Math.max(...te))];
    steps.push({ note: "60 labelled points in two interlocking moons. k-nearest neighbours does no training at all: it simply keeps them.", why: 'All the work happens when a question arrives, so it is called a "lazy" learner.', view: { D, k: p.k } });
    steps.push({
      note: `A new point arrives at (${q.join(", ")}). Draw the smallest circle that holds its ${p.k} nearest ${p.k === 1 ? "neighbour" : "neighbours"}: ${R.votes[0] || 0} orange, ${R.votes[1] || 0} violet. It is labelled <b>${R.label ? "violet" : "orange"}</b>.`,
      view: { D, k: p.k, q, R },
      calc: R.nbrs.slice(0, 5).map((o) => `${mlNum(o.d, 3)} away: ${D.y[o.i] ? "violet" : "orange"}`).concat(R.nbrs.length > 5 ? ["…"] : []),
      metrics: [["Orange votes", R.votes[0] || 0], ["Violet votes", R.votes[1] || 0]]
    });
    steps.push({
      note: `Ask the same question at every spot on the map. With k = ${p.k} the boundary is ${p.k === 1 ? "jagged, with islands around single points" : p.k >= 15 ? "very smooth" : "fairly smooth"}.`,
      why: "Small k listens to the closest point only, noise included. Large k averages over a wide area and can blur real detail.",
      view: { D, k: p.k, map: true }
    });
    steps.push({
      note: `Training accuracy ${mlPctS(tr[i], 0)}, accuracy on 200 new points <b>${mlPctS(te[i], 0)}</b>. Across every odd k from 1 to 25, the best on new points is k = ${best}.`,
      why: p.k === 1 ? "k = 1 is always 100% on its own training points: each point is its own nearest neighbour." : "Pick k by checking new (validation) points, never by the training score.",
      view: { D, k: p.k, map: true, T, chart: { ks, tr, te, best } },
      calc: ks.map((k, j) => `k = ${k}: training ${mlPctS(tr[j], 0)}, new ${mlPctS(te[j], 0)}`),
      metrics: [["Training accuracy", mlPctS(tr[i], 0)], ["New points", mlPctS(te[i], 0), te[i] >= Math.max(...te) - 0.02 ? "ok" : ""], ["Best k", best]],
      deep: "Distances need features on similar scales, or the widest feature decides everything. Finding neighbours among millions of points uses index structures (k-d trees, or approximate search as in vector databases)."
    });
    return { steps };
  },
  draw(v) {
    const P = mlMoonPlot();
    let g = (v.map ? mlRegion(P, (x, y) => ML.knn(v.D.X, v.D.y, [x, y], v.k).label, 30) : "") + P.axes({ nx: 4, ny: 3, xl: "x₁", yl: "x₂" });
    if (v.T) g += mlDots(P, v.T, " t", 2.5, "t");
    if (v.R) {
      const rad = v.R.nbrs[v.R.nbrs.length - 1].d;
      g += `<circle data-k="ring" class="ml-reach" cx="${P.X(v.q[0]).toFixed(1)}" cy="${P.Y(v.q[1]).toFixed(1)}" r="${(P.X(v.q[0] + rad) - P.X(v.q[0])).toFixed(1)}"/>`;
      v.R.nbrs.forEach((o) => g += P.line("l" + o.i, v.q[0], v.q[1], v.D.X[o.i][0], v.D.X[o.i][1], "ml-link on"));
    }
    g += mlDots(P, v.D);
    if (v.q) g += P.dot("q", v.q[0], v.q[1], "ml-pt q " + ML_CL[v.R.label], 9);
    const map = P.svg(g, "Points and the neighbours' vote") + mlLegend([["a", "orange class"], ["b", "violet class"]]);
    if (!v.chart) return mlStage([[map, 1]]);
    const c = v.chart, R = mlPlot({ W: 320, H: 300, x: [0, 26], y: [0.6, 1.02], pad: [16, 12, 30, 44] });
    let r = R.axes({ nx: 5, ny: 4, xl: "k", yl: "accuracy" }) + `<path class="ml-curve" d="M${c.ks.map((k, j) => R.X(k).toFixed(1) + " " + R.Y(Math.max(0.6, c.tr[j])).toFixed(1)).join("L")}"/><path class="ml-curve b" d="M${c.ks.map((k, j) => R.X(k).toFixed(1) + " " + R.Y(Math.max(0.6, c.te[j])).toFixed(1)).join("L")}"/>`;
    r += R.line("kk", v.k, 0.6, v.k, 1.02, "ml-mark a");
    return mlStage([[map, 1.4], [R.svg(r, "Accuracy for every k") + mlLegend([["line", "training"], ["b line", "new points"]]), 1]]);
  }
};
ML_SIMS["naive-bayes"] = {
  title: "Multiply the clues",
  engine: "train",
  controls: [{ k: "links", type: "range", label: "New email: links", min: 0, max: 7, step: 0.5, def: 3 }, { k: "caps", type: "range", label: "New email: shouting", min: 0, max: 7, step: 0.5, def: 3.5 }],
  run(p) {
    const D = ML.blobs([[1.8, 2], [4, 4.2]], 25, 1, 7), m = ML.nbFit(D.X, D.y), x = [p.links, p.caps], s = ML.nbScores(m, x), pr = ML.nbProba(m, x), steps = [];
    const nm = ["normal", "spam"], h = (c, j, v) => ML.normPdf(v, m.cls[c].mu[j], Math.sqrt(m.cls[c].v[j]));
    steps.push({ note: "50 emails, each scored for links and shouting: 25 normal (orange), 25 spam (violet).", view: { D } });
    steps.push({
      note: "Naive Bayes looks at one feature at a time. For each class it fits a bell curve to that feature alone: these are the curves along the edges.",
      why: '"Naive" because it pretends the features are unrelated within a class. That is rarely true, yet it often works well.',
      view: { D, curves: true },
      calc: m.cls.map((c) => `${nm[c.k]}: links ~ mean ${mlNum(c.mu[0], 2)}, spread ${mlNum(Math.sqrt(c.v[0]), 2)}; shouting ~ mean ${mlNum(c.mu[1], 2)}, spread ${mlNum(Math.sqrt(c.v[1]), 2)}`)
    });
    steps.push({
      note: `A new email: ${mlNum(p.links)} links, shouting ${mlNum(p.caps)}. Read the height of each curve at those values.`,
      view: { D, curves: true, x },
      calc: [0, 1].map((c) => `${nm[c]}: height for links ${mlNum(h(c, 0, x[0]), 4)}, for shouting ${mlNum(h(c, 1, x[1]), 4)}`)
    });
    steps.push({
      note: `Multiply: share of emails in the class × height for links × height for shouting. Normal ${mlNum(Math.exp(s[0]), 5)}, spam ${mlNum(Math.exp(s[1]), 5)}. Scaled to add up to 1: <b>${mlPctS(pr[1], 0)} spam</b>.`,
      why: "This is Bayes' rule: prior times evidence, then normalise. Real filters add up logarithms instead of multiplying tiny numbers.",
      view: { D, curves: true, x, pr },
      calc: [0, 1].map((c) => `${nm[c]}: 0.5 × ${mlNum(h(c, 0, x[0]), 4)} × ${mlNum(h(c, 1, x[1]), 4)} = ${mlNum(Math.exp(s[c]), 6)}`).concat([`spam = ${mlNum(Math.exp(s[1]), 6)} ÷ (${mlNum(Math.exp(s[0]), 6)} + ${mlNum(Math.exp(s[1]), 6)}) = ${mlNum(pr[1], 4)}`]),
      metrics: [["Chance of spam", mlPctS(pr[1], 0)], ["Answer", nm[ML.nbPredict(m, x)]]]
    });
    const acc = mlAcc((r) => ML.nbPredict(m, r), D);
    steps.push({
      note: `The same sum at every spot gives the map. On these emails it is right ${mlPctS(acc, 0)} of the time.`,
      why: "With bell curves the boundary is a smooth curve, not always a straight line, because each class has its own spreads.",
      view: { D, curves: true, x, pr, map: m },
      metrics: [["Training accuracy", mlPctS(acc, 0)]],
      deep: "Naive Bayes trains in one pass (just counts, means and spreads), so it handles millions of words. Text versions count words instead of fitting bell curves (multinomial naive Bayes), the classic early spam filter."
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 540, H: 440, x: [-1, 7.5], y: [-1, 7.5], pad: [18, 70, 70, 44] });
    let g = (v.map ? mlRegion(P, (x, y) => ({ p: ML.nbProba(v.map, [x, y])[1] }), 30) : "") + P.axes({ nx: 4, ny: 4, xl: "links", yl: "shouting" });
    if (v.curves) {
      const m = ML.nbFit(v.D.X, v.D.y);
      [0, 1].forEach((c) => {
        const mu = m.cls[c].mu, sd = m.cls[c].v.map(Math.sqrt);
        let d = "";
        for (let i = 0; i <= 60; i++) {
          const x = -1 + 8.5 * i / 60;
          d += (i ? "L" : "M") + P.X(x).toFixed(1) + " " + (P.b + 62 - 120 * ML.normPdf(x, mu[0], sd[0])).toFixed(1);
        }
        g += `<path data-k="bx${c}" class="ml-curve ${ML_CL[c]}" d="${d}"/>`;
        d = "";
        for (let i = 0; i <= 60; i++) {
          const y = -1 + 8.5 * i / 60;
          d += (i ? "L" : "M") + (P.r + 8 + 120 * ML.normPdf(y, mu[1], sd[1])).toFixed(1) + " " + P.Y(y).toFixed(1);
        }
        g += `<path data-k="by${c}" class="ml-curve ${ML_CL[c]}" d="${d}"/>`;
      });
      if (v.x) g += `<line class="ml-mark b" x1="${P.X(v.x[0]).toFixed(1)}" y1="${P.t}" x2="${P.X(v.x[0]).toFixed(1)}" y2="${P.b + 64}"/><line class="ml-mark b" x1="${P.l}" y1="${P.Y(v.x[1]).toFixed(1)}" x2="${P.r + 64}" y2="${P.Y(v.x[1]).toFixed(1)}"/>`;
    }
    g += mlDots(P, v.D);
    if (v.x) g += P.dot("q", v.x[0], v.x[1], "ml-pt q" + (v.pr ? " " + ML_CL[v.pr[1] >= 0.5 ? 1 : 0] : ""), 9);
    return mlStage([[P.svg(g, "Emails, the bell curves and the chance of spam") + mlLegend([["a", "normal"], ["b", "spam"]]), 1]]);
  }
};
function mlTreeDiagram(T, upTo, names) {
  const shown = T.nodes.filter((n) => n.id === 0 || n.parent != null && n.parent < upTo && T.nodes[n.parent].f != null), pos = {}, rowH = 62;
  const depth = Math.max(...shown.map((n) => n.depth)), on = new Set(shown.map((n) => n.id)), kids = (n) => [n.l, n.r].filter((c) => c != null && on.has(c));
  let leaf = 0;
  const place = (id) => {
    const n = T.nodes[id], c = kids(n);
    pos[id] = c.length ? c.map(place).reduce((a, b) => a + b) / c.length : 46 + 92 * leaf++;
    return pos[id];
  };
  place(0);
  const W = Math.max(460, 92 * leaf);
  if (92 * leaf < W) Object.keys(pos).forEach((k) => pos[k] += (W - 92 * leaf) / 2);
  let s = "";
  shown.forEach((n) => {
    if (n.id) {
      s += `<line class="ml-edge" x1="${pos[n.parent].toFixed(1)}" y1="${(T.nodes[n.parent].depth * rowH + 34).toFixed(1)}" x2="${pos[n.id].toFixed(1)}" y2="${(n.depth * rowH + 12).toFixed(1)}"/>`;
    }
  });
  shown.forEach((n) => {
    const split = n.f != null && n.id < upTo, x = pos[n.id], y = n.depth * rowH + 12;
    s += `<g data-k="n${n.id}"><rect class="ml-node-box ${split ? "" : ML_CL[n.label]}" x="${(x - 42).toFixed(1)}" y="${y}" width="84" height="24" rx="6"/><text class="ml-node-t" x="${x.toFixed(1)}" y="${y + 16}" text-anchor="middle">${split ? `${names[n.f]} ≤ ${mlNum(n.t, 2)}?` : n.c.join(" : ")}</text></g>`;
  });
  return `<svg class="ml-svg" viewBox="0 0 ${W} ${(depth + 1) * rowH}" role="img" aria-label="The tree of questions">${s}</svg>`;
}
ML_SIMS["decision-trees"] = {
  title: "Twenty questions, learned",
  engine: "train",
  controls: [{ k: "depth", type: "range", label: "Maximum depth", min: 1, max: 6, step: 1, def: 3 }, { k: "seed", type: "range", label: "Data (seed)", min: 1, max: 8, def: 3 }],
  run(p) {
    const D = ML.moons(30, 0.25, p.seed), T = ML.moons(100, 0.25, p.seed + 50), M = ML.treeFit(D.X, D.y, { depth: p.depth }), n = ML.treeSplits(M), steps = [];
    steps.push({ note: "60 points, two classes. A decision tree will split the map with yes/no questions, one feature at a time.", why: "Trees are easy to read, need no feature scaling, and handle mixed kinds of data.", view: { D, M, upTo: 0 } });
    const splits = M.nodes.filter((nd) => nd.f != null), show = splits.length <= 6 ? splits : splits.slice(0, 3).concat(splits.slice(-1));
    show.forEach((nd, j) => {
      const upTo = nd.id + 1;
      steps.push({
        note: j === 0 ? `The first question is the one that best separates the classes: <b>is x${nd.f === 0 ? "₁" : "₂"} ≤ ${mlNum(nd.t, 2)}?</b> It lowers the impurity by ${mlNum(nd.gain, 3)}.` : `Split ${splits.indexOf(nd) + 1} of ${n}: inside one region, ask <b>x${nd.f === 0 ? "₁" : "₂"} ≤ ${mlNum(nd.t, 2)}?</b>`,
        why: j === 0 ? "The tree tries every feature and every cut, and keeps the one whose two sides are purest (lowest Gini impurity, next lesson)." : j === 1 ? "Each region is split on its own, so the tree builds up a staircase boundary." : "",
        view: { D, M, upTo },
        calc: [`region before: ${nd.c.join(" orange : ")} violet, impurity ${mlNum(nd.imp, 3)}`, `gain = ${mlNum(nd.gain, 4)}`],
        metrics: [["Splits so far", splits.indexOf(nd) + 1], ["Depth limit", p.depth]]
      });
    });
    const tr = mlAcc((r) => ML.treePredict(M, r), D), te = mlAcc((r) => ML.treePredict(M, r), T);
    steps.push({
      note: `The full tree has ${n} ${n === 1 ? "question" : "questions"}. Training accuracy ${mlPctS(tr, 0)}, on 200 new points <b>${mlPctS(te, 0)}</b>.`,
      why: p.depth <= 1 ? "One question cannot follow the moons: underfitting." : p.depth >= 6 ? "Deep trees carve out boxes around single points: near-perfect training accuracy, worse on new points." : "A few questions capture the shape without memorising the noise.",
      view: { D, M, upTo: Infinity, T },
      metrics: [["Questions", n], ["Training accuracy", mlPctS(tr, 0)], ["New points", mlPctS(te, 0)]],
      deep: "Without a depth limit a tree keeps splitting until every leaf is pure, which is pure memorisation. Limits on depth, leaf size or pruning stop that; forests and boosting (two lessons on) combine many trees instead."
    });
    return { steps };
  },
  draw(v) {
    const P = mlMoonPlot(460, 400);
    let g = (v.upTo ? mlRegion(P, (x, y) => ML.treePredict(v.M, [x, y], v.upTo), 34) : "") + P.axes({ nx: 4, ny: 3, xl: "x₁", yl: "x₂" });
    if (v.T) g += mlDots(P, v.T, " t", 2.5, "t");
    g += mlDots(P, v.D);
    return mlStage([[P.svg(g, "Points and the tree's regions"), 1.15], [`<div class="ml-stack"><p class="ml-cap">The questions (counts are orange : violet)</p>${mlTreeDiagram(v.M, v.upTo, ["x₁", "x₂"])}</div>`, 1]]);
  }
};
ML_SIMS["split-quality"] = {
  title: "Which cut is best?",
  engine: "maths",
  controls: [{ k: "crit", type: "seg", label: "Impurity measure", opts: [["gini", "Gini"], ["entropy", "Entropy"]], def: "gini" }, { k: "seed", type: "range", label: "Data (seed)", min: 1, max: 8, def: 1 }],
  run(p) {
    const r = ML.rng(p.seed), X = [], y = [];
    for (let i = 0; i < 16; i++) {
      const x = +(10 * (i + 0.2 + 0.6 * r()) / 16).toFixed(2);
      X.push([x]);
      y.push(+(x + 2.2 * ML.gauss(r) > 5));
    }
    const all = y.map((_, i) => i), I = p.crit === "gini" ? ML.gini : ML.entropy, c0 = [y.filter((v) => !v).length, y.filter((v) => v).length], C = ML.cuts(X, y, all, 0, 2, p.crit), best = C.reduce((a, b) => b.w < a.w - 1e-12 ? b : a), steps = [];
    const nm = p.crit === "gini" ? "Gini impurity" : "entropy";
    steps.push({ note: `16 sensor readings along one line, ${c0[0]} labelled "ok" (orange) and ${c0[1]} "fault" (violet). Where should a tree cut the line?`, view: { X, y, C } });
    steps.push({
      note: `Measure how mixed the whole group is. ${p.crit === "gini" ? "Gini: the chance two random picks disagree" : "Entropy: how many yes/no questions, on average, to learn a label"}. Here it is <b>${mlNum(I(c0), 3)}</b>.`,
      why: p.crit === "gini" ? "Gini is 0 for a pure group and 0.5 for a 50:50 mix of two classes." : "Entropy is 0 for a pure group and 1 bit for a 50:50 mix of two classes.",
      view: { X, y, C },
      calc: [p.crit === "gini" ? `1 − (${c0[0]}/16)² − (${c0[1]}/16)² = ${mlNum(I(c0), 4)}` : `−(${c0[0]}/16)·log₂(${c0[0]}/16) − (${c0[1]}/16)·log₂(${c0[1]}/16) = ${mlNum(I(c0), 4)}`]
    });
    [C[0], C[Math.floor(C.length / 2)]].forEach((c, j) => steps.push({
      note: `Try a cut at ${mlNum(c.t, 2)}: left ${c.L.join(":")}, right ${c.R.join(":")}. The weighted ${nm} of the two sides is ${mlNum(c.w, 3)}.`,
      why: j === 0 ? "Each side is scored on its own, then weighted by how many points it holds. Lower is better." : "",
      view: { X, y, C, cut: c },
      calc: [`left ${nm} = ${mlNum(c.il, 4)} (${c.nl} points)`, `right ${nm} = ${mlNum(c.ir, 4)} (${c.nr} points)`, `weighted = (${c.nl}×${mlNum(c.il, 3)} + ${c.nr}×${mlNum(c.ir, 3)}) ÷ 16 = ${mlNum(c.w, 4)}`]
    }));
    steps.push({
      note: `Try every cut between neighbouring readings (${C.length} of them). The lowest weighted ${nm} is at <b>${mlNum(best.t, 2)}</b>: ${mlNum(best.w, 3)}, a gain of ${mlNum(I(c0) - best.w, 3)}.`,
      why: "Trees do exactly this for every feature at every node, then keep the overall best.",
      view: { X, y, C, cut: best, curve: true },
      calc: [`best cut ${mlNum(best.t, 3)}: left ${best.L.join(":")}, right ${best.R.join(":")}`, `gain = ${mlNum(I(c0), 4)} − ${mlNum(best.w, 4)} = ${mlNum(I(c0) - best.w, 4)}`],
      metrics: [["Best cut", mlNum(best.t, 2)], ["Weighted " + nm, mlNum(best.w, 3)], ["Gain", mlNum(I(c0) - best.w, 3), "ok"]],
      deep: "Gini and entropy nearly always pick the same cut; Gini is a little cheaper (no logarithm), so it is scikit-learn's default. For predicting numbers, trees use the drop in squared error instead."
    });
    return { steps };
  },
  draw(v, p) {
    const I = p.crit === "gini" ? ML.gini : ML.entropy, top = p.crit === "gini" ? 0.55 : 1.05, P = mlPlot({ W: 620, H: 380, x: [0, 10], y: [-0.25, top], pad: [18, 18, 34, 48] });
    let g = P.axes({ nx: 10, ny: 4, xl: "reading", yl: "weighted impurity" });
    if (v.curve) g += `<path class="ml-curve a" d="M${v.C.map((c) => P.X(c.t).toFixed(1) + " " + P.Y(c.w).toFixed(1)).join("L")}"/>`;
    if (v.cut) g += P.line("cut", v.cut.t, -0.25, v.cut.t, top, "ml-mark b") + P.dot("cw", v.cut.t, v.cut.w, "ml-pt a", 6);
    v.X.forEach((x, i) => g += P.dot("p" + i, x[0], -0.14, "ml-pt " + ML_CL[v.y[i]], 7));
    return mlStage([[P.svg(g, "Readings on a line and the impurity of every cut") + mlLegend([["a", "ok"], ["b", "fault"]]), 1]]);
  }
};
ML_SIMS["random-forests"] = {
  title: "A crowd of trees",
  engine: "train",
  controls: [{ k: "trees", type: "seg", label: "Trees", opts: [["1", "1"], ["5", "5"], ["25", "25"]], def: 25 }, { k: "seed", type: "range", label: "Bootstrap (seed)", min: 1, max: 8, def: 3 }],
  run(p) {
    p = Object.assign({}, p, { trees: +p.trees });
    const D = ML.moons(40, 0.32, 5), T = ML.moons(150, 0.32, 55), F = ML.forestFit(D.X, D.y, p.trees, 6, p.seed), steps = [];
    const one = mlAcc((r) => ML.treePredict(F.trees[0].T, r), T), all = mlAcc((r) => ML.forestPredict(F, r), T);
    const uniq = F.trees[0].pick.filter((v, i, a) => a.indexOf(v) === i).length;
    steps.push({ note: "80 noisy points. One deep tree (depth 6) memorises the noise. Can many trees do better than one?", view: { D, F, upto: 0 } });
    steps.push({
      note: `Tree 1 learns from a <b>bootstrap sample</b>: 80 picks with replacement, so some points come twice and ${80 - uniq} are left out. Its map has odd islands.`,
      why: "Each tree sees slightly different data, so each makes different mistakes.",
      view: { D, F, upto: 1, pick: F.trees[0].pick },
      calc: [`distinct points in sample = ${uniq} of 80`],
      metrics: [["One tree on new points", mlPctS(one, 0)]]
    });
    if (p.trees > 1) {
      steps.push({ note: "Tree 2 gets a different sample, and draws different islands.", view: { D, F, upto: 1, only: 1, pick: F.trees[1].pick } });
      steps.push({
        note: `All ${p.trees} trees vote at every spot; the majority wins. Islands that only one tree drew are outvoted.`,
        why: "Averaging many noisy but independent guesses cancels much of the noise. This is bagging (bootstrap aggregating).",
        view: { D, F, upto: p.trees }
      });
    }
    steps.push({
      note: `On 300 new points: one tree ${mlPctS(one, 0)}, the forest of ${p.trees} <b>${mlPctS(all, 0)}</b>.`,
      why: p.trees === 1 ? "A forest of one is just a tree. Try 25." : all > one ? "The crowd beats its typical member: lower variance, the same low bias." : "Here the vote did not help; with more trees it usually does.",
      view: { D, F, upto: p.trees, T },
      metrics: [["One tree", mlPctS(one, 0)], [`Forest of ${p.trees}`, mlPctS(all, 0), all >= one ? "ok" : "bad"]],
      deep: "Real random forests also let each split consider only a random few of the features, which makes the trees even more different. With two features here, every split may use both. Forests are a strong default for table data."
    });
    return { steps };
  },
  draw(v) {
    const P = mlMoonPlot();
    let g = (v.upto ? mlRegion(P, (x, y) => v.only != null ? ML.treePredict(v.F.trees[v.only].T, [x, y]) : ML.forestPredict(v.F, [x, y], v.upto), 30) : "") + P.axes({ nx: 4, ny: 3, xl: "x₁", yl: "x₂" });
    if (v.T) g += mlDots(P, v.T, " t", 2.2, "t");
    const inS = v.pick ? new Set(v.pick) : null;
    g += v.D.X.map((x, i) => P.dot("p" + i, x[0], x[1], "ml-pt " + ML_CL[v.D.y[i]] + (inS && !inS.has(i) ? " out" : ""), 5)).join("");
    return mlStage([[P.svg(g, "Points and the forest's vote") + mlLegend([["a", "class A"], ["b", "class B"]].concat(v.pick ? [["out", "left out of this sample"]] : [])), 1]]);
  }
};
ML_SIMS["gradient-boosting"] = {
  title: "Fix the leftovers, one small tree at a time",
  engine: "train",
  controls: [{ k: "rate", type: "seg", label: "Learning rate", opts: [["0.1", "0.1"], ["0.3", "0.3"], ["1", "1"]], def: "0.3" }, { k: "depth", type: "seg", label: "Tree depth", opts: [["1", "1 (stumps)"], ["2", "2"]], def: 1 }],
  run(p) {
    p = Object.assign({}, p, { depth: +p.depth });
    const D = mlWave(40, 9, 0.2), T = mlWave(80, 99, 0.2), X = D.xs.map((x) => [x]), G = ML.boost(X, D.ys, 60, +p.rate, p.depth), steps = [];
    const te = (m) => ML.mse(T.ys, T.xs.map((x) => G.at([x], m)));
    steps.push({ note: `40 points. Round 0: predict the average, ${mlNum(G.base, 3)}, everywhere. Squared error ${mlNum(G.hist[0].loss, 3)}.`, why: "Boosting starts with something simple and improves it step by step.", view: { D, G, m: 0 } });
    [1, 2, 3, 10, 60].forEach((m, j) => {
      const h = G.hist[m], T0 = G.trees[m - 1], sp = T0.nodes.filter((n) => n.f != null).map((n) => mlNum(n.t, 2));
      steps.push({
        note: j === 0 ? `Round 1: fit a tiny tree (${p.depth === 1 ? "one question" : "two levels of questions"}) to the <b>leftovers</b>, the gaps between the data and the current prediction. Add ${p.rate} of it.` : `Round ${m}: error ${mlNum(h.loss, 4)} on the training points, ${mlNum(te(m), 4)} on new ones.`,
        why: j === 0 ? "The leftovers show what is still wrong. Each tree only has to fix part of it." : j === 1 ? "Each round the prediction gains one more step in its staircase, in the place where it was most wrong." : j === 4 ? +p.rate === 1 ? "A full-size step each round chases the noise quickly: watch the training error fall below the new-point error." : "Small steps over many rounds build a smooth fit." : "",
        view: { D, G, m, T: m === 60 ? T : null },
        calc: [`tree ${m} cuts at x = ${sp.join(", ")}`, `prediction ← prediction + ${p.rate} × tree ${m}`, `training squared error = ${mlNum(h.loss, 4)}`],
        metrics: [["Round", m], ["Training error", mlNum(h.loss, 4)], ["New points", mlNum(te(m), 4)]],
        deep: m === 60 ? "Gradient boosting libraries (XGBoost, LightGBM, CatBoost) win most competitions on table data. They add tricks such as random row samples, careful regularisation and early stopping on validation data." : ""
      });
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 620, H: 400, x: [-1.05, 1.05], y: [-1.8, 1.8], clip: true });
    let g = P.axes({ nx: 4, ny: 4, xl: "x", yl: "y" });
    const F = v.D.xs.map((x) => v.G.at([x], v.m));
    v.D.xs.forEach((x, i) => g += P.line("r" + i, x, v.D.ys[i], x, F[i], "ml-res bad"));
    g += P.curve((x) => v.G.at([x], v.m), "fit", "ml-curve a thick", 120, -1.05, 1.05);
    if (v.T) v.T.xs.forEach((x, i) => g += P.dot("t" + i, x, v.T.ys[i], "ml-pt t", 3));
    v.D.xs.forEach((x, i) => g += P.dot("p" + i, x, v.D.ys[i], "ml-pt k", 5));
    return mlStage([[P.svg(g, "Data and the boosted prediction"), 1]]);
  }
};
var ML_SVM_C = [["0.01", "0.01"], ["0.1", "0.1"], ["1", "1"], ["100", "100"]];
ML_SIMS["svm"] = {
  title: "The widest street between the classes",
  engine: "train",
  controls: [{ k: "C", type: "seg", label: "Penalty for points in the street (C)", opts: ML_SVM_C, def: "1" }, { k: "seed", type: "range", label: "Data (seed)", min: 1, max: 8, def: 4 }],
  run(p) {
    const D = ML.blobs([[2, 2], [4.3, 4.1]], 20, 1, p.seed), S = ML.svmFit(D.X, D.y, +p.C), steps = [];
    const width = 2 / Math.hypot(...S.w), inside = D.X.filter((x) => Math.abs(S.f(x)) < 1 - 1e-6).length, wrong = D.X.filter((x, i) => S.f(x) >= 0 !== (D.y[i] === 1)).length;
    const cx = ML.mean(S.sv.map((i) => D.X[i][0])), cy = ML.mean(S.sv.map((i) => D.X[i][1])), tries = [];
    [[-14, 0.35], [11, -0.3], [-6, -0.45], [18, 0.2]].forEach(([deg, off]) => {
      const a = Math.atan2(S.w[1], S.w[0]) + deg * Math.PI / 180, w = [Math.cos(a), Math.sin(a)], b = -(w[0] * cx + w[1] * cy) + off;
      if (tries.length < 3 && D.X.every((x, i) => w[0] * x[0] + w[1] * x[1] + b >= 0 === (D.y[i] === 1))) tries.push({ w, b });
    });
    steps.push({ note: tries.length ? `40 points in two classes. Many straight lines separate them: here are ${tries.length} that all get every point right. Which one should we trust?` : "40 points in two classes. Which straight line between them should we trust?", view: { D, tries } });
    steps.push({ note: "A support vector machine picks the line with the <b>widest street</b> around it: the biggest gap to the nearest points on each side.", why: "A wide margin leaves room for new points that land a little off from the training ones.", view: { D, S } });
    steps.push({
      note: `The street is ${mlNum(width, 2)} wide. Only the points on its edges or inside it (ringed) hold it in place: the <b>${S.sv.length} support vectors</b>. Move any other point and nothing changes.`,
      why: "The solution depends on a handful of points, which is what makes SVMs efficient and gave them their name.",
      view: { D, S, sv: true },
      calc: [`line: ${mlNum(S.w[0], 3)}·x₁ ${S.w[1] < 0 ? "−" : "+"} ${mlNum(Math.abs(S.w[1]), 3)}·x₂ ${S.b < 0 ? "−" : "+"} ${mlNum(Math.abs(S.b), 3)} = 0`, `street width = 2 ÷ |w| = ${mlNum(width, 3)}`],
      metrics: [["Street width", mlNum(width, 2)], ["Support vectors", S.sv.length]]
    });
    steps.push({
      note: `C sets the price of points inside the street or on the wrong side. With C = ${p.C}: ${inside} ${inside === 1 ? "point sits" : "points sit"} in the street and ${wrong} ${wrong === 1 ? "is" : "are"} misclassified.`,
      why: +p.C <= 0.1 ? "A low C accepts many points in the street in return for a wide, calm boundary." : +p.C >= 100 ? "A high C allows almost no violations: a narrow street squeezed between the closest points." : "A middle C trades a few violations for a wider street.",
      view: { D, S, sv: true },
      metrics: [["C", p.C], ["Points in the street", inside], ["Misclassified", wrong], ["Street width", mlNum(width, 2)]],
      deep: "The solver (the same pair-at-a-time method as LIBSVM, which scikit-learn uses) found this in " + S.iters + " steps. Next lesson: kernels let the same machine draw curved streets."
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 560, H: 440, x: [-0.5, 7], y: [-0.5, 7], clip: true });
    let g = P.axes({ nx: 7, ny: 7, xl: "x₁", yl: "x₂" });
    if (v.S) {
      const [w1, w2] = v.S.w, b = v.S.b, L = (c) => [[-0.5, (c - b - w1 * -0.5) / w2], [7, (c - b - w1 * 7) / w2]];
      const [a1, a2] = L(1), [c1, c2] = L(-1);
      g += `<path data-k="street" class="ml-street" d="M${P.X(a1[0]).toFixed(1)} ${P.Y(a1[1]).toFixed(1)}L${P.X(a2[0]).toFixed(1)} ${P.Y(a2[1]).toFixed(1)}L${P.X(c2[0]).toFixed(1)} ${P.Y(c2[1]).toFixed(1)}L${P.X(c1[0]).toFixed(1)} ${P.Y(c1[1]).toFixed(1)}Z"/>`;
      [[1, "up"], [-1, "dn"]].forEach(([c, k]) => {
        const [e1, e2] = L(c);
        g += P.line(k, e1[0], e1[1], e2[0], e2[1], "ml-mark b");
      });
      const [m1, m2] = L(0);
      g += P.line("bd", m1[0], m1[1], m2[0], m2[1], "ml-fit a");
    } else (v.tries || []).forEach((t, i) => g += P.line("try" + i, -0.5, -(t.b + t.w[0] * -0.5) / t.w[1], 7, -(t.b + t.w[0] * 7) / t.w[1], "ml-fit b"));
    if (v.sv) v.S.sv.forEach((i) => g += P.dot("s" + i, v.D.X[i][0], v.D.X[i][1], "ml-ring k", 10));
    g += mlDots(P, v.D);
    return mlStage([[P.svg(g, "Two classes and the widest street") + (v.sv ? mlLegend([["a", "class A"], ["b", "class B"], ["ring k", "support vector"]]) : ""), 1]]);
  }
};
ML_SIMS["kernel-trick"] = {
  title: "Curved boundaries from the same machine",
  engine: "train",
  controls: [{ k: "kernel", type: "seg", label: "Kernel", opts: [["linear", "Straight (linear)"], ["rbf", "Curved (RBF)"]], def: "rbf" }, { k: "gamma", type: "seg", label: "Reach of each point (γ)", opts: [["0.3", "0.3 (wide)"], ["2", "2"], ["20", "20 (narrow)"]], def: "2" }],
  run(p) {
    const D = ML.moons(30, 0.2, 6), T = ML.moons(100, 0.2, 60), S = ML.svmFit(D.X, D.y, 3, p.kernel, +p.gamma), steps = [];
    const tr = mlAcc((r) => +(S.f(r) >= 0), D), te = mlAcc((r) => +(S.f(r) >= 0), T);
    steps.push({ note: "Two moons: no straight street separates them.", view: { D } });
    steps.push({
      note: p.kernel === "linear" ? "A linear SVM still draws the widest straight street it can, and many points end up on the wrong side." : `An RBF kernel measures similarity as a bump around each point: e^(−γ·distance²). Here γ = ${p.gamma}. The SVM builds its boundary out of these bumps.`,
      why: p.kernel === "linear" ? "Linear: the decision is a weighted sum of the features themselves." : "Mathematically this is a straight street in a space with infinitely many features, without ever computing them: the kernel trick.",
      view: { D, S, map: true },
      calc: p.kernel === "rbf" ? [`similarity of two points 1 apart = e^(−${p.gamma}) = ${mlNum(Math.exp(-p.gamma), 4)}`] : []
    });
    steps.push({ note: p.kernel === "linear" ? `${S.sv.length} of the 60 points are support vectors (ringed). A straight line is the best this kernel can do.` : `${S.sv.length} of the 60 points are support vectors (ringed): the boundary is a weighted sum of bumps around just these.`, view: { D, S, map: true, sv: true }, metrics: [["Support vectors", S.sv.length]] });
    steps.push({
      note: `Training accuracy ${mlPctS(tr, 0)}; on 200 new points <b>${mlPctS(te, 0)}</b>.`,
      why: p.kernel === "linear" ? "Too simple for this shape." : +p.gamma >= 20 ? "Narrow bumps hug each training point: islands appear and new points suffer. That is overfitting." : +p.gamma <= 0.3 ? "Wide bumps blur together into an almost straight boundary." : "Bumps of the right reach follow the moons smoothly.",
      view: { D, S, map: true, sv: true, T },
      metrics: [["Training accuracy", mlPctS(tr, 0)], ["New points", mlPctS(te, 0), Math.round(te * 100) >= 90 ? "ok" : "bad"], ["Support vectors", S.sv.length]],
      deep: "Kernels work for any method written in terms of dot products between examples. They shine on small and medium datasets; with millions of points the n × n similarity table becomes too big, and neural networks usually take over."
    });
    return { steps };
  },
  draw(v) {
    const P = mlMoonPlot();
    let g = (v.map ? mlRegion(P, (x, y) => ({ p: ML.sigmoid(2 * v.S.f([x, y])) }), 34) : "") + P.axes({ nx: 4, ny: 3, xl: "x₁", yl: "x₂" });
    if (v.T) g += mlDots(P, v.T, " t", 2.5, "t");
    if (v.sv) v.S.sv.forEach((i) => g += P.dot("s" + i, v.D.X[i][0], v.D.X[i][1], "ml-ring k", 9));
    g += mlDots(P, v.D);
    return mlStage([[P.svg(g, "Moons and the SVM's boundary") + (v.sv ? mlLegend([["a", "class A"], ["b", "class B"], ["ring k", "support vector"]]) : ""), 1]]);
  }
};

// src/js/52-ml-6-unsup.js
var ML_SHOP = ML.blobs([[1.5, 1.5], [5, 1.8], [3, 5], [6.2, 5.6]], 12, 0.65, 21);
ML_SIMS["k-means"] = {
  title: "Centres that walk to their groups",
  engine: "train",
  controls: [{ k: "k", type: "range", label: "Groups (k)", min: 1, max: 7, step: 1, def: 4 }],
  run(p) {
    const X = ML_SHOP.X, B = ML.kmeansBest(X, p.k, 10, 3), H = B.H, steps = [];
    const ks = [1, 2, 3, 4, 5, 6, 7], inert = ks.map((k) => ML.kmeansBest(X, k, 10, 3).end.inertia);
    steps.push({ note: `48 shoppers: visits a month across, spend up. Ask k-means for ${p.k} ${p.k === 1 ? "group" : "groups"}. It starts from ${p.k} shoppers picked at random.`, view: { X, h: { C: H[0].C, a: null } } });
    H.filter((h) => h.kind === "move").slice(0, 4).forEach((h, j) => steps.push({
      note: `Round ${h.it + 1}: every shopper joins the nearest centre, then each centre moves to the middle of its group. Total squared distance ${mlNum(h.inertia, 2)}.`,
      why: j === 0 ? "Both moves can only lower the total squared distance, so k-means always settles, though not always on the best answer." : "",
      view: { X, h },
      metrics: [["Round", h.it + 1], ["Squared distance", mlNum(h.inertia, 2)]]
    }));
    steps.push({ note: `Settled. k-means was run from 10 different starts and kept the best: total squared distance <b>${mlNum(B.end.inertia, 2)}</b>.`, why: "Different starts can settle on different groups, so libraries run several and keep the lowest.", view: { X, h: B.end }, metrics: [["Groups", p.k], ["Squared distance", mlNum(B.end.inertia, 2)]] });
    const drop = inert.slice(1).map((v, i) => inert[i] - v);
    steps.push({
      note: `More groups always lower the distance, so it cannot choose k by itself. Plot it for k = 1 to 7: the bend (the <b>elbow</b>) is where extra groups stop helping much. Here the drops are ${drop.map((d) => mlNum(d, 0)).join(", ")}.`,
      why: "The elbow is a rule of thumb. The real test is whether the groups are useful: do they suggest different actions?",
      view: { X, h: B.end, elbow: { ks, inert } },
      calc: ks.map((k, j) => `k = ${k}: ${mlNum(inert[j], 2)}`),
      metrics: [["Your k", p.k], ["Squared distance", mlNum(B.end.inertia, 2)]],
      deep: 'scikit-learn starts with "k-means++", which spreads the first centres apart, and runs it several times. k-means assumes round, similar-sized groups; DBSCAN (two lessons on) handles other shapes.'
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 500, H: 420, x: [-0.5, 8], y: [-0.5, 8], clip: true });
    let g = P.axes({ nx: 4, ny: 4, xl: "visits a month", yl: "spend" });
    v.X.forEach((x, i) => g += P.dot("p" + i, x[0], x[1], "ml-pt" + (v.h.a ? " " + ML_CL[v.h.a[i] % 4] + (v.h.a[i] >= 4 ? " alt" : "") : " k"), 5.5));
    v.h.C.forEach((c, j) => g += P.dot("c" + j, c[0], c[1], "ml-cen " + ML_CL[j % 4], 11));
    const main = P.svg(g, "Shoppers and the group centres");
    if (!v.elbow) return mlStage([[main, 1]]);
    const e = v.elbow, R = mlPlot({ W: 320, H: 300, x: [0.5, 7.5], y: [0, Math.max(...e.inert) * 1.05], pad: [16, 12, 30, 48] });
    let r = R.axes({ nx: 6, ny: 3, xl: "k", yl: "squared distance" }) + `<path class="ml-curve a" d="M${e.ks.map((k, j) => R.X(k).toFixed(1) + " " + R.Y(e.inert[j]).toFixed(1)).join("L")}"/>`;
    e.ks.forEach((k, j) => r += R.dot("e" + j, k, e.inert[j], "ml-pt" + (k === v.h.C.length ? " a" : ""), k === v.h.C.length ? 7 : 4.5));
    return mlStage([[main, 1.3], [R.svg(r, "The elbow chart"), 1]]);
  }
};
var ML_HC = ML.blobs([[1, 1], [1.8, 4.2], [5, 2.5]], 5, 0.6, 13).X;
ML_SIMS["hierarchical-clustering"] = {
  title: "Merge the closest, again and again",
  engine: "train",
  controls: [{ k: "link", type: "seg", label: "Distance between groups", opts: [["single", "Closest pair"], ["complete", "Farthest pair"], ["average", "Average"]], def: "average" }, { k: "k", type: "range", label: "Groups to keep", min: 1, max: 6, step: 1, def: 3 }],
  run(p) {
    const X = ML_HC, n = X.length, Ms = ML.agglomerate(X, p.link), steps = [], lab = ML.cutTree(n, Ms, p.k);
    steps.push({ note: `${n} points, each its own group. Repeatedly merge the two closest groups until one is left.`, why: "The result is a whole family tree of groupings (a dendrogram), not one fixed answer.", view: { X, Ms, m: 0 } });
    [1, 2, 3, 6, 9, n - 2, n - 1].filter((m, i, a) => m >= 1 && m < n && a.indexOf(m) === i).forEach((m) => {
      const last = Ms[m - 1];
      steps.push({
        note: `Merge ${m}: two groups ${mlNum(last.d, 2)} apart join into a group of ${last.size}.${m === n - 1 ? " Everything is now one group." : ""}`,
        why: m === 1 ? p.link === "single" ? '"Closest pair": two groups are as close as their two nearest members. It can chain along thin trails.' : p.link === "complete" ? '"Farthest pair": two groups are as far as their two most distant members. It favours compact, round groups.' : '"Average": the mean distance over every pair, a middle ground.' : "",
        view: { X, Ms, m },
        calc: [`merge height ${mlNum(last.d, 3)}`],
        metrics: [["Merges", m], ["Groups left", n - m]]
      });
    });
    const h = p.k > 1 ? Ms[n - p.k].d : null;
    steps.push({
      note: `Cut the tree to keep <b>${p.k}</b> ${p.k === 1 ? "group" : "groups"}${h != null ? `: a horizontal cut below the merge at height ${mlNum(h, 2)}` : ""}.`,
      why: "The tall gaps in the dendrogram show where groups are clearly separate: a cut there is natural.",
      view: { X, Ms, m: n - p.k, lab, cut: p.k },
      metrics: [["Groups", p.k]],
      deep: "scikit-learn's AgglomerativeClustering and SciPy's linkage give these exact merge heights (Learners Room tests it). It needs every pairwise distance, so it suits thousands of points, not millions."
    });
    return { steps };
  },
  draw(v) {
    const n = v.X.length, P = mlPlot({ W: 420, H: 400, x: [-0.5, 6.5], y: [-0.5, 6], clip: true });
    let g = P.axes({ nx: 4, ny: 4, xl: "x₁", yl: "x₂" });
    const cen = (pts) => [ML.mean(pts.map((i) => v.X[i][0])), ML.mean(pts.map((i) => v.X[i][1]))], members = {};
    v.X.forEach((_, i) => members[i] = [i]);
    v.Ms.slice(0, v.m).forEach((m, j) => {
      const a = cen(members[m.a]), b = cen(members[m.b]);
      members[n + j] = m.pts;
      g += P.line("m" + j, a[0], a[1], b[0], b[1], "ml-merge");
    });
    v.X.forEach((x, i) => g += P.dot("p" + i, x[0], x[1], "ml-pt " + (v.lab ? ML_CL[v.lab[i] % 4] : "k"), 6));
    const order = v.Ms[v.Ms.length - 1].pts, top = v.Ms[v.Ms.length - 1].d * 1.08, D = mlPlot({ W: 380, H: 400, x: [-0.5, n - 0.5], y: [0, top], pad: [16, 12, 26, 44] });
    let d = D.axes({ nx: 1, ny: 4, nox: true, yl: "merge height" });
    const xAt = {}, hAt = {};
    order.forEach((i, k) => {
      xAt[i] = k;
      hAt[i] = 0;
    });
    v.Ms.forEach((m, j) => {
      const id = n + j, xa = xAt[m.a], xb = xAt[m.b], on = j < v.m;
      d += `<path data-k="dg${j}" class="ml-dendro${on ? " on" : ""}" d="M${D.X(xa).toFixed(1)} ${D.Y(hAt[m.a]).toFixed(1)}V${D.Y(m.d).toFixed(1)}H${D.X(xb).toFixed(1)}V${D.Y(hAt[m.b]).toFixed(1)}"/>`;
      xAt[id] = (xa + xb) / 2;
      hAt[id] = m.d;
    });
    if (v.cut > 1) {
      const y = (v.Ms[n - v.cut].d + (v.Ms[n - v.cut - 1] ? v.Ms[n - v.cut - 1].d : 0)) / 2;
      d += D.line("cut", -0.5, y, n - 0.5, y, "ml-mark b");
    }
    return mlStage([[P.svg(g, "Points and the merges so far"), 1], [D.svg(d, "The dendrogram"), 1]]);
  }
};
ML_SIMS["dbscan"] = {
  title: "Crowds grow, loners stay out",
  engine: "train",
  controls: [{ k: "eps", type: "seg", label: "Reach (eps)", opts: [["0.2", "0.2"], ["0.3", "0.3"], ["0.5", "0.5"]], def: "0.3" }, { k: "min", type: "seg", label: "Neighbours to be a core", opts: [["3", "3"], ["5", "5"], ["8", "8"]], def: 3 }],
  run(p) {
    p = Object.assign({}, p, { min: +p.min });
    const M = ML.moons(40, 0.1, 8), r = ML.rng(5), X = M.X.concat(Array.from({ length: 6 }, () => [+(-1.4 + 4 * r()).toFixed(2), +(-1 + 2.6 * r()).toFixed(2)])), eps = +p.eps, R = ML.dbscan(X, eps, p.min), steps = [];
    const cores = R.core.filter(Boolean).length, noise = R.lab.filter((v) => v < 0).length, km = ML.kmeansBest(X, 2, 5, 1).end;
    steps.push({ note: `${X.length} points: two moons and a few strays. Nobody says how many groups there are.`, view: { X, R, show: 0 } });
    const ex = R.core.indexOf(true);
    steps.push({ note: `Draw a circle of radius ${p.eps} around each point. A point with at least ${p.min} points inside (itself included) is a <b>core</b>: it sits in a crowd.`, why: "Density, not distance to a centre, decides membership. Groups can be any shape.", view: { X, R, show: 1, ex }, calc: [ex >= 0 ? `point ${ex + 1} has ${R.nb[ex].length} points within ${p.eps}: core` : "no point has enough neighbours"], metrics: [["Core points", cores]] });
    const half = Math.ceil(R.order.length / 2);
    if (R.clusters) [half, R.order.length].forEach((k, j) => steps.push({
      note: j === 0 ? "Start at a core and spread: its neighbours join, and every core among them spreads further." : `Every reachable point is placed: <b>${R.clusters} ${R.clusters === 1 ? "cluster" : "clusters"}</b>.`,
      why: j === 0 ? void 0 : R.clusters === 2 ? "Two clusters, one per moon, found without being told how many." : R.clusters === 1 ? "The reach is so wide that the two moons touch and merge into one." : "The reach is too small for this density: a moon breaks into pieces.",
      view: { X, R, show: 2, upto: k },
      metrics: [["Placed", k], ["Clusters", R.clusters]]
    }));
    steps.push({
      note: `${noise} ${noise === 1 ? "point is" : "points are"} reached by no core: marked as <b>noise</b> (crossed).`,
      why: "DBSCAN refuses to force outliers into a group, which k-means always does.",
      view: { X, R, show: 3, upto: R.order.length },
      metrics: [["Clusters", R.clusters], ["Noise", noise]],
      deep: `For comparison, k-means with k = 2 cuts these moons with a straight-ish line (squared distance ${mlNum(km.inertia, 2)}), mixing the two shapes. DBSCAN's weak spot: one eps must suit every cluster, so groups of very different density are hard. HDBSCAN relaxes that.`
    });
    return { steps };
  },
  draw(v, p) {
    const P = mlPlot({ W: 560, H: 420, x: [-1.6, 2.7], y: [-1.2, 1.7], clip: true }), eps = +p.eps, placed = new Set(v.upto ? v.R.order.slice(0, v.upto) : []);
    let g = P.axes({ nx: 4, ny: 3, xl: "x₁", yl: "x₂" });
    if (v.show === 1 && v.ex >= 0) {
      const c = v.X[v.ex];
      g += `<circle data-k="reach" class="ml-reach" cx="${P.X(c[0]).toFixed(1)}" cy="${P.Y(c[1]).toFixed(1)}" r="${(P.X(c[0] + eps) - P.X(c[0])).toFixed(1)}"/>`;
    }
    if (v.show >= 2) v.R.order.slice(0, v.upto).forEach((i) => {
      if (v.R.core[i]) g += `<circle class="ml-reach soft ${ML_CL[v.R.lab[i] % 4]}" cx="${P.X(v.X[i][0]).toFixed(1)}" cy="${P.Y(v.X[i][1]).toFixed(1)}" r="${(P.X(v.X[i][0] + eps) - P.X(v.X[i][0])).toFixed(1)}"/>`;
    });
    v.X.forEach((x, i) => {
      const lab = v.R.lab[i];
      if (v.show === 3 && lab < 0) {
        g += `<path data-k="p${i}" class="ml-noise" d="M${(P.X(x[0]) - 6).toFixed(1)} ${(P.Y(x[1]) - 6).toFixed(1)}l12 12m0 -12l-12 12"/>`;
        return;
      }
      const cls = placed.has(i) ? ML_CL[lab % 4] : "k", core = v.show >= 1 && v.R.core[i];
      g += P.dot("p" + i, x[0], x[1], "ml-pt " + cls + (core ? "" : " edge"), core ? 6 : 4.5);
    });
    return mlStage([[P.svg(g, "Points, their reach and the clusters") + mlLegend([["k", "not placed yet"], ["a", "cluster 1"], ["b", "cluster 2"]].concat(v.show === 3 ? [["noise", "noise"]] : [])), 1]]);
  }
};
ML_SIMS["pca"] = {
  title: "Find the direction that matters",
  engine: "maths",
  controls: [{ k: "corr", type: "seg", label: "How tightly the two measurements move together", opts: [["0.3", "Loosely"], ["0.8", "Closely"], ["0.97", "Almost exactly"]], def: "0.8" }, { k: "seed", type: "range", label: "Data (seed)", min: 1, max: 8, def: 2 }],
  run(p) {
    const c = +p.corr, r = ML.rng(p.seed), X = Array.from({ length: 40 }, () => {
      const a = ML.gauss(r), b = ML.gauss(r);
      return [+(5 + 1.6 * a).toFixed(2), +(4 + 1.6 * (c * a + Math.sqrt(1 - c * c) * b)).toFixed(2)];
    });
    const R = ML.pca(X), steps = [], proj = X.map((x) => R.project(x, 1)[0]);
    steps.push({ note: "40 people measured twice: arm span across, height up (scaled units). Two numbers each. Do we really need both?", view: { X, R, st: 0 } });
    steps.push({ note: `Centre the data on its average (${mlNum(R.mu[0], 2)}, ${mlNum(R.mu[1], 2)}). PCA looks for the direction along which the points spread the most.`, view: { X, R, st: 1 } });
    steps.push({
      note: `That direction is the <b>first principal component</b>: (${mlNum(R.comps[0][0], 3)}, ${mlNum(R.comps[0][1], 3)}). It carries <b>${mlPctS(R.share[0], 1)}</b> of all the spread.`,
      why: "It is the best single line through the cloud: the one that keeps the points' spread and loses the least when they are squashed onto it.",
      view: { X, R, st: 2 },
      calc: [`spread (variance) along it = ${mlNum(R.vars[0], 3)}`, `along the second, at right angles = ${mlNum(R.vars[1], 3)}`, `share = ${mlNum(R.vars[0], 3)} ÷ ${mlNum(R.vars[0] + R.vars[1], 3)} = ${mlNum(R.share[0], 4)}`],
      metrics: [["First component", mlPctS(R.share[0], 1)], ["Second", mlPctS(R.share[1], 1)]]
    });
    steps.push({
      note: `Slide every point onto that line. Each person is now <b>one number</b> instead of two, keeping ${mlPctS(R.share[0], 1)} of the information about how people differ.`,
      why: R.share[0] > 0.9 ? "The two measurements say almost the same thing, so one number loses very little." : R.share[0] < 0.7 ? "The measurements move loosely together, so dropping the second direction throws away a lot." : "A fair trade: half the numbers, most of the spread.",
      view: { X, R, st: 3 },
      calc: X.slice(0, 3).map((x, i) => `(${x.join(", ")}) → ${mlNum(proj[i], 3)}`).concat(["…"]),
      metrics: [["Numbers per person", "2 → 1"], ["Spread kept", mlPctS(R.share[0], 1), R.share[0] > 0.85 ? "ok" : ""]],
      deep: "With hundreds of features, PCA finds the few directions that carry most of the spread: for plotting high-dimensional data, compressing it, or removing noise before another model. Scale the features first, or the widest one dominates."
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 560, H: 440, x: [-0.5, 10.5], y: [-1.5, 9.5], clip: true });
    let g = P.axes({ nx: 5, ny: 5, xl: "arm span", yl: "height" });
    const [u1, u2] = v.R.comps, mu = v.R.mu, s1 = Math.sqrt(v.R.vars[0]), s2 = Math.sqrt(v.R.vars[1]);
    if (v.st >= 2) {
      g += P.line("ax1", mu[0] - 8 * u1[0], mu[1] - 8 * u1[1], mu[0] + 8 * u1[0], mu[1] + 8 * u1[1], "ml-mark a") + P.arrow("pc1", mu[0], mu[1], mu[0] + 2 * s1 * u1[0], mu[1] + 2 * s1 * u1[1], "a") + P.arrow("pc2", mu[0], mu[1], mu[0] + 2 * s2 * u2[0], mu[1] + 2 * s2 * u2[1], "b");
    }
    v.X.forEach((x, i) => {
      let q = x;
      if (v.st >= 3) {
        const t = v.R.project(x, 1)[0];
        q = [mu[0] + t * u1[0], mu[1] + t * u1[1]];
        g += P.line("d" + i, x[0], x[1], q[0], q[1], "ml-res");
      }
      g += P.dot("p" + i, q[0], q[1], "ml-pt " + (v.st >= 3 ? "a" : "k"), 5);
    });
    if (v.st >= 1) g += P.dot("mu", mu[0], mu[1], "ml-star", 7);
    return mlStage([[P.svg(g, "People measured twice, and their main direction") + (v.st >= 2 ? mlLegend([["a", "first component"], ["b", "second component"]]) : ""), 1]]);
  }
};
var ML_LASSO = (() => {
  const r = ML.rng(31), X = [], y = [], Xt = [], yt = [], f = (x) => 3 * x[0] - 2 * x[1] + 1.5 * x[2];
  for (let i = 0; i < 70; i++) {
    const x = Array.from({ length: 8 }, () => +ML.gauss(r).toFixed(3)), v = +(f(x) + 1.2 * ML.gauss(r)).toFixed(3);
    if (i < 30) {
      X.push(x);
      y.push(v);
    } else {
      Xt.push(x);
      yt.push(v);
    }
  }
  return { X, y, Xt, yt };
})();
var ML_ALPHAS = ["0", "0.05", "0.2", "0.5", "1", "2"];
ML_SIMS["lasso"] = {
  title: "A fine that switches features off",
  engine: "train",
  controls: [{ k: "alpha", type: "seg", label: "Penalty strength (alpha)", opts: ML_ALPHAS.map((a) => [a, a]), def: "0.05" }],
  run(p) {
    const D = ML_LASSO, fits = ML_ALPHAS.map((a) => +a ? ML.lasso(D.X, D.y, +a) : ML.linearFit(D.X, D.y)), j = ML_ALPHAS.indexOf(p.alpha), m = fits[j], steps = [];
    const te = fits.map((f) => ML.mse(D.yt, ML.linearPredict(f, D.Xt))), zeros = (f) => f.w.filter((w) => Math.abs(w) < 1e-12).length, best = te.indexOf(Math.min(...te));
    steps.push({ note: "30 examples with 8 features. Secretly only the first three matter (true weights 3, −2 and 1.5); the other five are noise.", why: "Real datasets often have many columns of which few help. Finding them makes a model simpler and more trustworthy.", view: { fits, j: 0, show: "ols" } });
    steps.push({ note: `Plain least squares gives every feature some weight, even the useless ones: the largest of those is ${mlNum(Math.max(...fits[0].w.slice(3).map(Math.abs)), 3)}.`, view: { fits, j: 0, show: "ols" }, calc: fits[0].w.map((w, i) => `feature ${i + 1}: ${mlNum(w, 3)}`) });
    steps.push({
      note: `Lasso adds a fine of alpha × the sum of the weights' sizes. With alpha = ${p.alpha}, <b>${zeros(m)} of 8</b> weights become exactly zero.`,
      why: "Unlike ridge (which shrinks weights towards zero), lasso's sharp corner at zero pins small weights there: it selects features.",
      view: { fits, j, show: "cur" },
      calc: m.w.map((w, i) => `feature ${i + 1}: ${Math.abs(w) < 1e-12 ? "0 (switched off)" : mlNum(w, 3)}`),
      metrics: [["Alpha", p.alpha], ["Zero weights", zeros(m)]]
    });
    steps.push({
      note: `The weight of each feature as alpha grows (the lasso path). Error on 40 new examples: ${mlNum(te[0], 3)} with no penalty, <b>${mlNum(te[j], 3)}</b> with alpha = ${p.alpha}. Best here: alpha = ${ML_ALPHAS[best]}.`,
      why: j === 0 ? "No fine: every noise feature keeps a little weight." : te[j] < te[0] ? "Switching the noise features off made the model better on new data." : zeros(m) > 5 ? "Too strong: real features are switched off too, and the error climbs." : "The fine also shrinks the real weights. Here that cost more than dropping the noise saved: lasso is a trade, not a free win.",
      view: { fits, j, show: "path" },
      calc: ML_ALPHAS.map((a, k) => `alpha ${a}: ${zeros(fits[k])} zeros, new-data error ${mlNum(te[k], 3)}`),
      metrics: [["New-data error", mlNum(te[j], 3), j === best ? "ok" : ""], ["Best alpha", ML_ALPHAS[best]]],
      deep: "Learners Room solves lasso by coordinate descent, one weight at a time, like scikit-learn's Lasso (tested to match). Elastic net mixes the lasso and ridge fines."
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 600, H: 400, x: [-0.6, 7.6], y: [-3, 3.6], pad: [18, 14, 34, 44] });
    let g = P.axes({ nx: 1, ny: 6, nox: true, yl: "weight" }) + P.line("z", -0.6, 0, 7.6, 0, "ml-grid zero");
    if (v.show === "path") {
      const X = (i) => -0.3 + 7.6 * i / (ML_ALPHAS.length - 1);
      for (let f = 0; f < 8; f++) g += `<path data-k="lp${f}" class="ml-curve ${f < 3 ? ML_CL[f] : "thin"}" d="M${v.fits.map((m2, i) => P.X(X(i)).toFixed(1) + " " + P.Y(m2.w[f]).toFixed(1)).join("L")}"/>`;
      ML_ALPHAS.forEach((a, i) => g += `<text class="ml-tick" x="${P.X(X(i)).toFixed(1)}" y="${P.b + 18}" text-anchor="middle">α ${a}</text>`);
      g += P.line("cur", X(v.j), -3, X(v.j), 3.6, "ml-mark k");
      return mlStage([[P.svg(g, "The lasso path") + mlLegend([["a", "feature 1"], ["b", "feature 2"], ["c", "feature 3"], ["line", "noise features"]]), 1]]);
    }
    const m = v.fits[v.j];
    m.w.forEach((w, i) => {
      const t = P.Y(Math.max(0, w)), b = P.Y(Math.min(0, w)), zero = Math.abs(w) < 1e-12;
      g += `<rect data-k="w${i}" class="ml-bar${i < 3 ? " on" : ""}" x="${(P.X(i) - 22).toFixed(1)}" y="${t.toFixed(1)}" width="44" height="${Math.max(zero ? 0 : 1, b - t).toFixed(1)}"/>`;
      g += `<text class="ml-tick" x="${P.X(i).toFixed(1)}" y="${P.b + 18}" text-anchor="middle">f${i + 1}</text>` + (zero ? `<text class="ml-lab" x="${P.X(i).toFixed(1)}" y="${(P.Y(0) - 8).toFixed(1)}" text-anchor="middle">0</text>` : "");
    });
    [3, -2, 1.5].forEach((w, i) => g += P.line("tw" + i, i - 0.3, w, i + 0.3, w, "ml-true"));
    return mlStage([[P.svg(g, "The weight of each feature") + mlLegend([["a", "useful feature"], ["", "noise feature"], ["true", "true weight"]]), 1]]);
  }
};
ML_SIMS["anomaly-detection"] = {
  title: "Spot the odd one out",
  engine: "stats",
  controls: [{ k: "cut", type: "seg", label: "Flag beyond", opts: [["2", "2 spreads"], ["3", "3 spreads"], ["4", "4 spreads"]], def: "3" }],
  run(p) {
    const r = ML.rng(17), X = Array.from({ length: 60 }, () => {
      const a = ML.gauss(r), b = ML.gauss(r);
      return [+(50 + 12 * a).toFixed(1), +(40 + 10 * (0.9 * a + 0.44 * b)).toFixed(1)];
    });
    const odd = [[78, 18], [30, 62], [50, 41], [95, 85]], A = X.concat(odd), G = ML.gaussFit(X), cut = +p.cut, steps = [];
    const sd = [0, 1].map((j) => ML.std(X.map((x) => x[j]), 1)), z = (x) => Math.max(...x.map((v, j) => Math.abs(v - G.mu[j]) / sd[j])), d = A.map(G.dist);
    const byAxis = A.map(z), flag = d.map((v) => v > cut), flagAxis = byAxis.map((v) => v > cut);
    steps.push({ note: "60 normal card payments: amount across, distance from home up (scaled). They lean together: bigger payments tend to be further away. Then 4 new payments arrive (diamonds).", view: { A, G, n: 60, st: 0 } });
    steps.push({ note: `Simple check: is either number more than ${p.cut} standard deviations from its average? That flags ${flagAxis.slice(60).filter(Boolean).length} of the 4.`, why: "Checking each feature on its own ignores how they relate.", view: { A, G, n: 60, st: 1, box: sd }, calc: odd.map((x, i) => `new ${i + 1}: worst single feature ${mlNum(byAxis[60 + i], 2)} spreads`) });
    steps.push({ note: "Better: learn the <b>shape</b> of normal data (an ellipse that leans with it) and measure distance in that shape: the Mahalanobis distance.", why: "A point can be ordinary on each axis yet impossible as a combination, like a tiny payment very far from home.", view: { A, G, n: 60, st: 2, cut } });
    steps.push({
      note: `Flag anything beyond ${p.cut} on that scale: <b>${flag.slice(60).filter(Boolean).length} of the 4</b> new payments, and ${flag.slice(0, 60).filter(Boolean).length} of the 60 normal ones (false alarms).`,
      why: "Raising the cut means fewer false alarms but more missed fraud. The business has to choose the balance.",
      view: { A, G, n: 60, st: 3, cut, flag },
      calc: odd.map((x, i) => `new ${i + 1} (${x.join(", ")}): distance ${mlNum(d[60 + i], 2)} → ${flag[60 + i] ? "flag" : "ok"}`),
      metrics: [["Flagged new", flag.slice(60).filter(Boolean).length + " of 4"], ["False alarms", flag.slice(0, 60).filter(Boolean).length]],
      deep: "Other detectors: isolation forests (odd points are easy to isolate with random cuts), one-class SVMs, and autoencoders (odd inputs reconstruct badly). Fraud labels are rare, so unsupervised scores like this often come first."
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 560, H: 440, x: [15, 100], y: [5, 92], clip: true });
    let g = P.axes({ nx: 4, ny: 4, xl: "amount", yl: "distance from home" });
    if (v.st === 1) {
      const [s1, s2] = v.box, m = v.G.mu;
      g += `<rect class="ml-box pos" x="${P.X(m[0] - 3 * s1).toFixed(1)}" y="${P.Y(m[1] + 3 * s2).toFixed(1)}" width="${(P.X(m[0] + 3 * s1) - P.X(m[0] - 3 * s1)).toFixed(1)}" height="${(P.Y(m[1] - 3 * s2) - P.Y(m[1] + 3 * s2)).toFixed(1)}"/>`;
    }
    if (v.st >= 2) {
      const E = ML.symEigen(v.G.C), ang = Math.atan2(E[0].vec[1], E[0].vec[0]);
      [1, 2, 3, 4].forEach((k) => {
        let d = "";
        for (let i = 0; i <= 72; i++) {
          const t = 2 * Math.PI * i / 72, a = k * Math.sqrt(E[0].value) * Math.cos(t), b = k * Math.sqrt(E[1].value) * Math.sin(t);
          d += (i ? "L" : "M") + P.X(v.G.mu[0] + a * Math.cos(ang) - b * Math.sin(ang)).toFixed(1) + " " + P.Y(v.G.mu[1] + a * Math.sin(ang) + b * Math.cos(ang)).toFixed(1);
        }
        g += `<path data-k="el${k}" class="ml-ell${k === v.cut ? " on" : ""}" d="${d}Z"/>`;
      });
    }
    v.A.forEach((x, i) => {
      const f = v.flag && v.flag[i];
      if (i >= v.n) g += `<path data-k="o${i}" class="ml-diamond${f ? " hot" : ""}" d="M${P.X(x[0]).toFixed(1)} ${(P.Y(x[1]) - 9).toFixed(1)}l9 9l-9 9l-9 -9Z"/>`;
      else g += P.dot("p" + i, x[0], x[1], "ml-pt " + (f ? "miss a" : "k"), 4.5);
    });
    return mlStage([[P.svg(g, "Payments and the shape of normal") + mlLegend([["k", "normal payment"], ["dia", "new payment"], ["dia hot", "flagged"]]), 1]]);
  }
};
var ML_FILMS = ["Space saga", "Star quest", "Love in Paris", "Wedding plans", "Robot war", "Sunset kiss"];
var ML_RATERS = ["Ana", "Ben", "Chen", "Dee", "Eli", "Fay"];
var ML_RATINGS = [[5, 5, 1, null, 4, 1], [4, null, 1, 1, 5, null], [1, 1, 5, 4, null, 5], [null, 2, 4, 5, 1, 4], [5, 4, null, 2, 5, 1], [2, null, 5, 5, 1, null]];
ML_SIMS["recommender-systems"] = {
  title: "Fill in the missing ratings",
  engine: "train",
  controls: [{ k: "f", type: "seg", label: "Hidden tastes per person", opts: [["1", "1"], ["2", "2"], ["3", "3"]], def: 2 }, { k: "who", type: "seg", label: "Recommend for", opts: ML_RATERS.map((n, i) => [String(i), n]), def: "1" }],
  run(p) {
    p = Object.assign({}, p, { f: +p.f });
    const who = +p.who;
    const A = ML.als(ML_RATINGS, p.f, 0.1, 20, 4), steps = [], blanks = ML_RATINGS.flatMap((row, u) => row.map((v, i) => v == null ? [u, i] : null).filter(Boolean));
    const pred = A.hist.map((h) => (u, i) => ML.dot(h.U[u], h.V[i])), last = A.hist[A.hist.length - 1];
    steps.push({ note: `Six people rated six films from 1 to 5. ${blanks.length} ratings are missing. Which film should we suggest to ${ML_RATERS[who]}?`, view: { A, r: null, who } });
    steps.push({ note: `Give every person and every film ${p.f} hidden "taste" ${p.f === 1 ? "number" : "numbers"}, starting at random. A predicted rating is person · film (a dot product).`, why: "Nobody labels the tastes. If they explain the known ratings, they will probably explain the missing ones too.", view: { A, r: 0, who }, metrics: [["Error on known ratings", mlNum(A.hist[0].rmse, 3)]] });
    [1, 2, 5, 20].forEach((t) => steps.push({
      note: `Round ${t}: fix the films' tastes and solve each person's best tastes, then the other way round. Typical error on known ratings: ${mlNum(A.hist[t].rmse, 3)}.`,
      why: t === 1 ? "Each half is an ordinary (ridge) least-squares problem, so it is solved exactly. Alternating keeps lowering the error." : "",
      view: { A, r: t, who },
      metrics: [["Round", t], ["Error on known ratings", mlNum(A.hist[t].rmse, 3)]]
    }));
    const mine = ML_RATINGS[who].map((v, i) => v == null ? { i, s: pred[20](who, i) } : null).filter(Boolean).sort((a, b) => b.s - a.s);
    const facts = last.V.map((v) => v.map((x) => mlNum(x, 2)).join(", "));
    steps.push({
      note: mine.length ? `The blanks are now filled. For ${ML_RATERS[who]} the best unseen film is <b>${ML_FILMS[mine[0].i]}</b> (predicted ${mlNum(mine[0].s, 1)})${mine[0].s < 3 ? ", but even that is a low score: nothing left suits them" : ""}.` : `${ML_RATERS[who]} has rated every film already.`,
      why: p.f === 1 ? "One taste number can only capture one kind of preference (say, action against romance)." : "On the taste map the action films and the romances drift apart, though nobody told it which is which.",
      view: { A, r: 20, who, sug: mine.length ? mine[0].i : -1 },
      calc: mine.map((o) => `${ML_FILMS[o.i]}: ${mlNum(o.s, 2)}`).concat(ML_FILMS.map((f, i) => `${f} tastes: ${facts[i]}`)),
      metrics: [["Suggestion", mine.length ? ML_FILMS[mine[0].i] : "none"], ["Error on known ratings", mlNum(last.rmse, 3)]],
      deep: "This is matrix factorisation by alternating least squares, as used in large recommenders; Learners Room checks every round against a NumPy replay. Real systems add biases (some people rate everything high), implicit signals such as watch time, and test on held-out ratings."
    });
    return { steps };
  },
  draw(v) {
    const h = v.r != null ? v.A.hist[v.r] : null;
    const head = `<tr><th></th>${ML_FILMS.map((f) => `<th>${mlE(f)}</th>`).join("")}</tr>`;
    const body = ML_RATINGS.map((row, u) => `<tr class="${u === v.who ? "on" : ""}"><th>${ML_RATERS[u]}</th>${row.map((x, i) => {
      if (x != null) return `<td>${x}</td>`;
      if (!h) return '<td class="blank">?</td>';
      const s = ML.dot(h.U[u], h.V[i]);
      return `<td class="lab" data-num="1" data-k="g${u}-${i}">${mlNum(s, 1)}</td>`;
    }).join("")}</tr>`).join("");
    const H = h || v.A.hist[0], two = H.V[0].length > 1, fin = v.A.hist[v.A.hist.length - 1], all = fin.U.concat(fin.V), ex = (j) => Math.max(1, ...all.map((q) => Math.abs(q[j] || 0))) * 1.25;
    const P = mlPlot({ W: 600, H: two ? 300 : 150, x: [-ex(0), ex(0)], y: two ? [-ex(1), ex(1)] : [-1, 1], pad: [14, 14, 26, 30], clip: true }), sug = v.sug;
    let g = P.axes({ nx: 4, ny: two ? 4 : 1, noy: !two, xl: "taste 1", yl: two ? "taste 2" : "" });
    const dy = (two ? ex(1) : 1) * 0.1;
    H.U.forEach((q, u) => g += P.dot("u" + u, q[0], two ? q[1] : 0, "ml-pt k" + (u === v.who ? " q" : ""), u === v.who ? 7 : 4.5) + (u === v.who ? P.text("ul", q[0], (two ? q[1] : 0) - dy * 1.4, ML_RATERS[u], "ml-lab") : ""));
    H.V.forEach((q, i) => g += P.dot("f" + i, q[0], two ? q[1] : 0, "ml-pt " + (i === 1 || i === 0 || i === 4 ? "a" : "b"), 6) + (i === sug ? P.text("fl" + i, q[0], (two ? q[1] : 0) + dy, ML_FILMS[i], "ml-lab " + (i === 1 || i === 0 || i === 4 ? "a" : "b")) : ""));
    const map = P.svg(g, h ? "Taste map: films and people by their learned tastes" : "Taste map: random starting tastes") + mlLegend([["a", "action film"], ["b", "romance"], ["k", "person"]]);
    return mlStage([[`<table class="ml-tab ml-ratings">${head}${body}</table><p class="ml-cap">Known ratings in plain type; filled-in guesses in violet</p>`, 1, "ml-pane-html"], [map, 1]], "col");
  }
};

// src/js/52-ml-7-eval.js
function mlPayments(n, nFraud, sep, seed) {
  const r = ML.rng(seed), order = ML.shuffle(n, seed + 7), fraud = new Set(order.slice(0, nFraud)), X = [], y = [];
  for (let i = 0; i < n; i++) {
    const f = fraud.has(i);
    X.push([+(ML.gauss(r) + (f ? sep : 0)).toFixed(3), +(ML.gauss(r) + (f ? 0.9 * sep : 0)).toFixed(3)]);
    y.push(+f);
  }
  return { X, y };
}
var ML_DET = {};
function mlDetector(share = 0.1, sep = 1.8, seed = 1, n = 200) {
  const key = [share, sep, seed, n].join();
  if (ML_DET[key]) return ML_DET[key];
  const tr = mlPayments(600, Math.round(600 * share), sep, seed), te = mlPayments(n, Math.round(n * share), sep, seed + 100), m = ML.nbFit(tr.X, tr.y);
  return ML_DET[key] = { tr, te, m, s: te.X.map((x) => +ML.nbProba(m, x)[1].toFixed(6)) };
}
var mlR = (c, k) => ({ acc: "accuracy", prec: "precision", rec: "recall", f1: "F1" })[k];
var mlCnt = (c) => `${c.tp} caught · ${c.fn} missed · ${c.fp} false alarms · ${c.tn} correctly passed`;
function mlStrip(D, t, o = {}) {
  const P = mlPlot({ W: o.W || 640, H: o.H || 230, x: [0, 1], y: [-0.6, 2.1], pad: [14, 16, 34, 70] });
  let g = P.axes({ nx: 10, noy: true, xl: "the model's fraud score" });
  g += P.text("ln", -0.01, 1.42, "normal", "ml-lab a", "end") + P.text("lf", -0.01, 0.12, "fraud", "ml-lab b", "end");
  D.s.forEach((s, i) => {
    const f = D.te.y[i], jit = i * 37 % 17 / 17 * 0.8, on = t != null && s >= t;
    g += P.dot("p" + i, s, (f ? 0 : 1.3) + jit - 0.4 + 0.2, "ml-pt " + (f ? "b" : "a") + (t != null && !on ? " dim" : ""), f ? 5.5 : 4);
  });
  if (t != null) {
    g += P.line("thr", t, -0.6, t, 2.1, "ml-mark k") + P.text("thrl", t, 1.98, `threshold ${mlNum(t, 2)}`, "ml-lab", t > 0.8 ? "end" : "start");
  }
  return P.svg(g, "Every test payment by its fraud score");
}
var mlConf = (c, on) => `<table class="ml-tab ml-conf"><tr><th></th><th>flagged fraud</th><th>passed as normal</th></tr>
  <tr><th>really fraud</th><td class="${on === "tp" ? "on" : ""} good" data-num data-k="ctp">${c.tp}</td><td class="${on === "fn" ? "on" : ""} bad" data-num data-k="cfn">${c.fn}</td></tr>
  <tr><th>really normal</th><td class="${on === "fp" ? "on" : ""} bad" data-num data-k="cfp">${c.fp}</td><td class="${on === "tn" ? "on" : ""} good" data-num data-k="ctn">${c.tn}</td></tr></table>`;
ML_SIMS["accuracy-paradox"] = {
  title: "Highly accurate, and useless",
  engine: "train",
  controls: [{ k: "share", type: "seg", label: "Share of payments that are fraud", opts: [["0.01", "1%"], ["0.05", "5%"], ["0.2", "20%"], ["0.5", "50%"]], def: "0.05" }],
  run(p) {
    const share = +p.share, D = mlDetector(share, 1.8, 1), y = D.te.y, n = y.length, nf = ML.sum(y), steps = [];
    const lazy = y.map(() => 0), real = ML.threshold(D.s, 0.5), cl = ML.confusion(y, lazy), cr = ML.confusion(y, real), rl = ML.rates(cl), rr = ML.rates(cr);
    steps.push({ note: `200 test payments. <b>${nf}</b> of them ${nf === 1 ? "is" : "are"} fraud (violet). We want a model that catches fraud.`, view: { y, show: 0 }, metrics: [["Payments", n], ["Frauds", nf]] });
    steps.push({
      note: `A lazy "model" that says <b>normal</b> every time. It scores <b>${mlPctS(rl.acc, 1)}</b> accuracy and catches ${cl.tp} of the ${nf} frauds.`,
      why: "When one class is rare, always guessing the common one is right almost every time. Accuracy rewards it anyway.",
      view: { y, pred: lazy, show: 1 },
      calc: [`accuracy = right ÷ all = ${cl.tn + cl.tp} ÷ ${n} = ${mlNum(rl.acc, 3)}`, `frauds caught = ${cl.tp} of ${nf}`],
      metrics: [["Accuracy", mlPctS(rl.acc, 1)], ["Frauds caught", `${cl.tp} of ${nf}`, "bad"]]
    });
    steps.push({
      note: `A real model, trained on 600 other payments, flags anything it scores 50% or more. Accuracy ${mlPctS(rr.acc, 1)}, and it catches <b>${cr.tp} of ${nf}</b> frauds.`,
      why: cr.tp === 0 ? "With so few frauds to learn from, the real model never scores one at 50% either: same accuracy, nothing caught." : rr.acc < rl.acc ? "The useful model has the LOWER accuracy: its few false alarms cost more accuracy than the lazy model loses by missing every fraud." : rr.acc - rl.acc < 0.03 ? "Accuracy barely separates a useless model from a useful one." : "With this many frauds, accuracy does tell the two apart.",
      view: { y, pred: real, show: 2 },
      calc: [`accuracy = ${cr.tn + cr.tp} ÷ ${n} = ${mlNum(rr.acc, 3)}`, mlCnt(cr)],
      metrics: [["Accuracy", mlPctS(rr.acc, 1)], ["Frauds caught", `${cr.tp} of ${nf}`, cr.tp ? "ok" : "bad"]]
    });
    steps.push({
      note: `Accuracy: lazy ${mlPctS(rl.acc, 1)}, real ${mlPctS(rr.acc, 1)}. Share of frauds caught (recall): lazy ${mlPctS(rl.rec, 0)}, real <b>${mlPctS(rr.rec, 0)}</b>.`,
      why: "For rare events, count the cases you care about: how many were caught, and how many alarms were false. The next lessons give those counts names.",
      view: { y, pred: real, show: 3, cmp: [rl, rr] },
      metrics: [["Lazy accuracy", mlPctS(rl.acc, 1)], ["Real accuracy", mlPctS(rr.acc, 1)], ["Real recall", mlPctS(rr.rec, 0), rr.rec ? "ok" : "bad"]],
      deep: "This is why fraud, disease screening and fault detection are judged with recall, precision, F1 or a cost, never accuracy alone. Balanced accuracy (the average of each class's accuracy) is another fix: here the lazy model scores exactly 50% on it."
    });
    return { steps };
  },
  draw(v) {
    const cols = 20, s = 26, P = mlPlot({ W: 20 * s + 20, H: 10 * s + 20, x: [0, 20 * s + 20], y: [10 * s + 20, 0], pad: [0, 0, 0, 0] });
    let g = "";
    v.y.forEach((f, i) => {
      const x = 10 + i % cols * s + s / 2, yy = 10 + Math.floor(i / cols) * s + s / 2, fl = v.pred && v.pred[i];
      g += `<rect data-k="c${i}" class="ml-waf ${f ? "b" : "a"}${v.show >= 1 && !fl ? " pass" : ""}" x="${x - 10}" y="${yy - 10}" width="20" height="20" rx="4"/>`;
      if (fl) g += `<circle data-k="f${i}" class="ml-ring k" cx="${x}" cy="${yy}" r="12.5"/>`;
    });
    const svg = P.svg(g, "Each square is one payment") + mlLegend([["a", "normal"], ["b", "fraud"]].concat(v.show >= 1 ? [["ring k", "flagged as fraud"]] : []));
    if (!v.cmp) return mlStage([[svg, 1]]);
    const B = mlPlot({ W: 300, H: 260, x: [-0.5, 3.5], y: [0, 1], pad: [16, 10, 40, 40] });
    let b = B.axes({ nox: true, ny: 4 });
    [[v.cmp[0].acc, "k", 0], [v.cmp[1].acc, "k", 1], [v.cmp[0].rec, "b", 2], [v.cmp[1].rec, "b", 3]].forEach(([h, c, i]) => {
      b += `<rect data-k="cb${i}" class="ml-bar on ${c}" x="${(B.X(i) - 26).toFixed(1)}" y="${B.Y(h).toFixed(1)}" width="52" height="${(B.Y(0) - B.Y(h)).toFixed(1)}"/>`;
    });
    b += ["lazy", "real", "lazy", "real"].map((t, i) => `<text class="ml-tick" x="${B.X(i).toFixed(1)}" y="${B.b + 16}" text-anchor="middle">${t}</text>`).join("") + `<text class="ml-lab" x="${B.X(0.5).toFixed(1)}" y="${B.b + 34}" text-anchor="middle">accuracy</text><text class="ml-lab b" x="${B.X(2.5).toFixed(1)}" y="${B.b + 34}" text-anchor="middle">frauds caught</text>`;
    return mlStage([[svg, 1.6], [B.svg(b, "Accuracy against frauds caught"), 1]]);
  }
};
ML_SIMS["confusion-matrix"] = {
  title: "Sort every answer into four boxes",
  engine: "train",
  controls: [{ k: "t", type: "seg", label: "Flag when the score is at least", opts: [["0.2", "0.2"], ["0.5", "0.5"], ["0.8", "0.8"]], def: "0.5" }, { k: "seed", type: "range", label: "Data (seed)", min: 1, max: 8, def: 1 }],
  run(p) {
    const t = +p.t, D = mlDetector(0.1, 1.8, p.seed, 120), y = D.te.y, pred = ML.threshold(D.s, t), c = ML.confusion(y, pred), steps = [];
    steps.push({ note: `120 test payments; ${ML.sum(y)} are fraud. The model flags a payment when its fraud score is at least ${p.t}.`, view: { D, pred, box: 0 } });
    const boxes = [
      ["tp", `<b>True positives: ${c.tp}</b>. Fraud, and flagged. These are the catches.`, 'Positive means "flagged as the class we hunt". True means the flag was right.'],
      ["fn", `<b>False negatives: ${c.fn}</b>. Fraud that slipped through as normal.`, "Missed cases. In medicine: a sick patient sent home."],
      ["fp", `<b>False positives: ${c.fp}</b>. Normal payments flagged as fraud.`, "False alarms. Each one annoys a real customer."],
      ["tn", `<b>True negatives: ${c.tn}</b>. Normal, and passed.`, "The quiet majority. Accuracy is (TP + TN) ÷ all, so these swamp it."]
    ];
    boxes.forEach(([k, note, why], i) => steps.push({ note, why, view: { D, pred, box: i + 1, on: k, c }, metrics: [["True positives", c.tp], ["False negatives", c.fn], ["False positives", c.fp], ["True negatives", c.tn]].slice(0, i + 1) }));
    const r = ML.rates(c);
    steps.push({
      note: `Every metric is built from these four numbers. With threshold ${p.t}: accuracy ${mlPctS(r.acc, 1)}, ${c.tp} of ${c.tp + c.fn} frauds caught, ${c.fp} false ${c.fp === 1 ? "alarm" : "alarms"}.`,
      why: t <= 0.2 ? "A low threshold flags a lot: few misses, many false alarms." : t >= 0.8 ? "A high threshold flags little: few false alarms, more misses." : "Moving the threshold trades one kind of mistake for the other.",
      view: { D, pred, box: 5, c },
      calc: [`accuracy = (${c.tp} + ${c.tn}) ÷ 120 = ${mlNum(r.acc, 3)}`, mlCnt(c)],
      metrics: [["Caught", c.tp, "ok"], ["Missed", c.fn, c.fn ? "bad" : ""], ["False alarms", c.fp, c.fp ? "bad" : ""], ["Accuracy", mlPctS(r.acc, 1)]],
      deep: "scikit-learn's confusion_matrix prints the same counts with true classes as rows (negative class first). With more than two classes the matrix grows to one row and column per class, and its off-diagonal cells show which classes get confused with which."
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 680, H: 380, x: [0, 680], y: [380, 0], pad: [0, 0, 0, 0] }), S = mlPlot({ W: 680, H: 380, x: [-3.2, 4.6], y: [-3, 4.4], pad: [20, 400, 36, 34] });
    const cell = { tp: [360, 50], fn: [520, 50], fp: [360, 210], tn: [520, 210] }, fill = { tp: 0, fn: 0, fp: 0, tn: 0 };
    let g = S.axes({ nx: 4, ny: 4, xl: "unusual amount", yl: "distance from home" });
    Object.entries(cell).forEach(([k, [x, y]]) => {
      g += `<rect class="ml-cbox ${k}${v.on === k ? " on" : ""}" x="${x}" y="${y}" width="150" height="150" rx="10"/>`;
    });
    g += `<text class="ml-lab" x="435" y="38" text-anchor="middle">flagged fraud</text><text class="ml-lab" x="595" y="38" text-anchor="middle">passed</text>
      <text class="ml-lab b" x="352" y="130" text-anchor="end">fraud</text><text class="ml-lab a" x="352" y="290" text-anchor="end">normal</text>`;
    if (v.box && v.c) [["tp", "TP"], ["fn", "FN"], ["fp", "FP"], ["tn", "TN"]].forEach(([k, t], i) => {
      if (i < v.box) g += `<text class="ml-node-t" x="${cell[k][0] + 8}" y="${cell[k][1] + 18}">${t} ${v.c[k]}</text>`;
    });
    const order = ["tp", "fn", "fp", "tn"];
    v.D.te.X.forEach((x, i) => {
      const f = v.D.te.y[i], p = v.pred[i], k = f ? p ? "tp" : "fn" : p ? "fp" : "tn", placed = v.box && order.indexOf(k) < v.box;
      let cx, cy;
      if (placed) {
        const j = fill[k]++, [bx, by] = cell[k];
        cx = bx + 12 + j % 12 * 11.5;
        cy = by + 30 + Math.floor(j / 12) * 11;
      } else {
        cx = S.X(x[0]);
        cy = S.Y(x[1]);
      }
      g += `<circle data-k="p${i}" class="ml-pt ${f ? "b" : "a"}${p ? " flag" : ""}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${placed ? 4.2 : f ? 5.5 : 4.2}"/>`;
    });
    return mlStage([[P.svg(g, "Payments sorted into the confusion matrix") + mlLegend([["a", "really normal"], ["b", "really fraud"], ["flag", "flagged by the model"]]), 1]]);
  }
};
ML_SIMS["precision-recall"] = {
  title: "Two questions about every alarm",
  engine: "train",
  controls: [{ k: "t", type: "range", label: "Threshold", min: 0.05, max: 0.95, step: 0.05, def: 0.5 }],
  run(p) {
    const t = +(+p.t).toFixed(2), D = mlDetector(0.1, 1.8, 2), y = D.te.y, c = ML.confusion(y, ML.threshold(D.s, t)), r = ML.rates(c), steps = [];
    const sweep = [0.1, 0.3, 0.5, 0.7, 0.9].map((u) => ({ u, r: ML.rates(ML.confusion(y, ML.threshold(D.s, u))) }));
    steps.push({ note: `200 test payments placed by the model's fraud score. Frauds (violet, lower lane) mostly score high, but not all.`, view: { D, t: null } });
    steps.push({ note: `Flag everything scoring at least ${mlNum(t, 2)}: ${c.tp + c.fp} alarms.`, view: { D, t, c }, calc: [mlCnt(c)] });
    steps.push({
      note: `<b>Precision</b> = of the alarms, the share that were fraud: ${c.tp} ÷ ${c.tp + c.fp} = <b>${mlPctS(r.prec, 0)}</b>.`,
      why: "High precision: when it raises an alarm, you can trust it.",
      view: { D, t, c, on: "prec" },
      calc: [`precision = TP ÷ (TP + FP) = ${c.tp} ÷ (${c.tp} + ${c.fp}) = ${mlNum(r.prec, 3)}`],
      metrics: [["Precision", mlPctS(r.prec, 0)]]
    });
    steps.push({
      note: `<b>Recall</b> = of the frauds, the share that were caught: ${c.tp} ÷ ${c.tp + c.fn} = <b>${mlPctS(r.rec, 0)}</b>.`,
      why: "High recall: few frauds get through.",
      view: { D, t, c, on: "rec" },
      calc: [`recall = TP ÷ (TP + FN) = ${c.tp} ÷ (${c.tp} + ${c.fn}) = ${mlNum(r.rec, 3)}`],
      metrics: [["Precision", mlPctS(r.prec, 0)], ["Recall", mlPctS(r.rec, 0)]]
    });
    steps.push({
      note: "Slide the threshold and the two pull against each other: a lower threshold catches more fraud (recall up) but raises more false alarms (precision down).",
      why: "You cannot max both with one model. Which one matters more depends on what a miss and a false alarm cost.",
      view: { D, t, c, on: "both", sweep },
      calc: sweep.map((o) => `threshold ${o.u}: precision ${mlPctS(o.r.prec, 0)}, recall ${mlPctS(o.r.rec, 0)}`),
      metrics: [["Threshold", mlNum(t, 2)], ["Precision", mlPctS(r.prec, 0)], ["Recall", mlPctS(r.rec, 0)]],
      deep: "Recall is also called sensitivity or the true positive rate. Precision is the positive predictive value. In search: precision is how many results are relevant, recall is how many relevant documents were found."
    });
    return { steps };
  },
  draw(v) {
    let side = "";
    if (v.c) {
      const r = ML.rates(v.c), bar = (k, lab, val, tone) => `<div class="ml-meter${v.on === k || v.on === "both" ? " on" : ""}"><span>${lab}</span><i style="--w:${(100 * val).toFixed(1)}%" class="${tone}"></i><b data-num data-k="m${k}">${mlPctS(val, 0)}</b></div>`;
      side = mlConf(v.c, v.on === "prec" ? "fp" : v.on === "rec" ? "fn" : "") + `<div class="ml-meters">${bar("prec", "precision", r.prec, "a") + bar("rec", "recall", r.rec, "b")}</div>`;
    }
    return mlStage(side ? [[mlStrip(v.D, v.t), 1], [`<div class="ml-pr-side">${side}</div>`, 1, "ml-pane-html"]] : [[mlStrip(v.D, v.t), 1]], "col");
  }
};
var ML_F1_MODELS = [["all", "Flag everything"], ["none", "Flag nothing"], ["half", "Real model, threshold 0.5"], ["best", "Real model, best threshold"]];
ML_SIMS["f1-score"] = {
  title: "One score that needs both",
  engine: "train",
  controls: [{ k: "m", type: "seg", label: "Model", opts: ML_F1_MODELS, def: "half" }],
  run(p) {
    const D = mlDetector(0.1, 1.8, 2), y = D.te.y, ts = Array.from({ length: 19 }, (_, i) => +(0.05 + 0.05 * i).toFixed(2));
    const curve = ts.map((u) => ({ u, r: ML.rates(ML.confusion(y, ML.threshold(D.s, u))) })), best = curve.reduce((a, b) => b.r.f1 > a.r.f1 ? b : a);
    const pred = p.m === "all" ? y.map(() => 1) : p.m === "none" ? y.map(() => 0) : ML.threshold(D.s, p.m === "best" ? best.u : 0.5), c = ML.confusion(y, pred), r = ML.rates(c), am = (r.prec + r.rec) / 2, name = ML_F1_MODELS.find((o) => o[0] === p.m)[1].toLowerCase(), steps = [];
    steps.push({ note: `Model: ${name}. Precision ${mlPctS(r.prec, 0)}, recall ${mlPctS(r.rec, 0)}.`, view: { r, am, show: 0 }, calc: [mlCnt(c)], metrics: [["Precision", mlPctS(r.prec, 0)], ["Recall", mlPctS(r.rec, 0)]] });
    steps.push({ note: `Their plain average is ${mlPctS(am, 1)}.${p.m === "all" ? " A model that flags every payment looks half good." : ""}`, why: "An ordinary average lets one excellent number hide a terrible one.", view: { r, am, show: 1 }, calc: [`(${mlNum(r.prec, 3)} + ${mlNum(r.rec, 3)}) ÷ 2 = ${mlNum(am, 3)}`] });
    steps.push({
      note: `<b>F1</b> is the harmonic mean: 2 × P × R ÷ (P + R) = <b>${mlNum(r.f1, 3)}</b>. It is only high when both are high.`,
      why: p.m === "none" ? "It never raises an alarm: recall is 0, precision is counted as 0, and F1 is 0." : r.f1 < am - 0.1 ? "Far below the plain average: F1 is dragged towards the weaker number." : "Close to the plain average, because precision and recall are balanced.",
      view: { r, am, show: 2 },
      calc: [`2 × ${mlNum(r.prec, 3)} × ${mlNum(r.rec, 3)} ÷ (${mlNum(r.prec, 3)} + ${mlNum(r.rec, 3)}) = ${mlNum(r.f1, 3)}`],
      metrics: [["Plain average", mlNum(am, 3)], ["F1", mlNum(r.f1, 3), r.f1 >= 0.6 ? "ok" : "bad"]]
    });
    steps.push({
      note: `F1 for the real model at every threshold. It peaks at <b>${mlNum(best.r.f1, 3)}</b> with threshold ${best.u}.`,
      why: "Picking the threshold with the best F1 is a common default when misses and false alarms matter about equally.",
      view: { r, am, show: 3, curve, best, m: p.m },
      calc: curve.filter((_, i) => i % 3 === 0).map((o) => `threshold ${o.u}: F1 ${mlNum(o.r.f1, 3)}`),
      metrics: [["Best threshold", best.u], ["Best F1", mlNum(best.r.f1, 3), "ok"]],
      deep: "F-beta weights recall β times as much as precision: F2 for screening where misses are worse, F0.5 where false alarms are worse. For many classes, F1 is averaged per class (macro) or over all decisions (micro)."
    });
    return { steps };
  },
  draw(v) {
    const B = mlPlot({ W: 360, H: 300, x: [-0.6, 3.6], y: [0, 1], pad: [18, 10, 40, 40] });
    let b = B.axes({ nox: true, ny: 4 });
    const bars = [[v.r.prec, "precision", "a"], [v.r.rec, "recall", "b"], [v.am, "average", "k"], [v.r.f1, "F1", "c"]].slice(0, 2 + Math.min(2, v.show));
    bars.forEach(([h, t, c], i) => {
      b += `<rect data-k="fb${i}" class="ml-bar on ${c}" x="${(B.X(i) - 28).toFixed(1)}" y="${B.Y(h).toFixed(1)}" width="56" height="${Math.max(1, B.Y(0) - B.Y(h)).toFixed(1)}"/><text class="ml-tick" x="${B.X(i).toFixed(1)}" y="${B.b + 16}" text-anchor="middle">${t}</text><text class="ml-lab" x="${B.X(i).toFixed(1)}" y="${(B.Y(h) - 6).toFixed(1)}" text-anchor="middle">${mlNum(h, 2)}</text>`;
    });
    const left = B.svg(b, "Precision, recall and two ways to combine them");
    if (v.show < 3) return mlStage([[left, 1]]);
    const C = mlPlot({ W: 380, H: 300, x: [0, 1], y: [0, 1], pad: [18, 14, 40, 44] });
    let g = C.axes({ nx: 5, ny: 4, xl: "threshold", yl: "score" });
    const path = (k) => "M" + v.curve.map((o) => C.X(o.u).toFixed(1) + " " + C.Y(o.r[k]).toFixed(1)).join("L");
    g += `<path class="ml-curve a thin" d="${path("prec")}"/><path class="ml-curve b thin" d="${path("rec")}"/><path data-k="f1c" class="ml-curve c thick" d="${path("f1")}"/>`;
    g += C.dot("best", v.best.u, v.best.r.f1, "ml-pt q", 7);
    return mlStage([[left, 1], [C.svg(g, "F1 at every threshold") + mlLegend([["line a", "precision"], ["line b", "recall"], ["line c", "F1"]]), 1.1]]);
  }
};
ML_SIMS["decision-threshold"] = {
  title: "Set the threshold by what mistakes cost",
  engine: "train",
  controls: [{ k: "miss", type: "seg", label: "A missed fraud costs as much as … false alarms", opts: [["1", "1"], ["5", "5"], ["20", "20"], ["100", "100"]], def: "20" }],
  run(p) {
    const k = +p.miss, D = mlDetector(0.1, 1.8, 3), y = D.te.y, ts = Array.from({ length: 99 }, (_, i) => +(0.01 * (i + 1)).toFixed(2));
    const cost = ts.map((u) => {
      const c = ML.confusion(y, ML.threshold(D.s, u));
      return { u, c, cost: c.fp + k * c.fn };
    }), best = cost.reduce((a, b) => b.cost < a.cost ? b : a), half = cost[49], steps = [];
    steps.push({ note: `The model gives each payment a fraud score. Flagging at 0.5 is only a habit: ${half.c.tp} caught, ${half.c.fn} missed, ${half.c.fp} false alarms.`, view: { D, t: 0.5 }, calc: [mlCnt(half.c)] });
    steps.push({
      note: `Say one missed fraud costs as much as <b>${k}</b> false ${k === 1 ? "alarm" : "alarms"}. Cost = false alarms + ${k} × misses. At 0.5 that is ${half.c.fp} + ${k} × ${half.c.fn} = ${half.cost}.`,
      why: "The threshold is a business decision. Training gives scores; the costs of each kind of mistake decide where to cut them.",
      view: { D, t: 0.5, cost, show: true },
      calc: [`cost(0.5) = ${half.c.fp} + ${k} × ${half.c.fn} = ${half.cost}`]
    });
    steps.push({
      note: `Try every threshold from 0.01 to 0.99. The cheapest is <b>${best.u}</b>: cost ${best.cost} (${best.c.tp} caught, ${best.c.fn} missed, ${best.c.fp} false alarms).`,
      why: best.u < 0.5 ? "Misses are expensive, so it pays to flag more and accept extra false alarms." : best.u > 0.5 ? "False alarms dominate the cost, so flag only the clearest cases." : "Here the habit of 0.5 happens to be right.",
      view: { D, t: best.u, cost, show: true, best },
      calc: [`cost(${best.u}) = ${best.c.fp} + ${k} × ${best.c.fn} = ${best.cost}`, `saved against 0.5: ${half.cost - best.cost}`],
      metrics: [["Best threshold", best.u], ["Cost", best.cost, "ok"], ["Cost at 0.5", half.cost]],
      deep: "Choose the threshold on validation data, not on the test set. If the model's scores are well calibrated probabilities, theory gives the answer directly: flag when the chance of fraud exceeds 1 ÷ (1 + cost ratio)."
    });
    return { steps };
  },
  draw(v) {
    const strip = mlStrip(v.D, v.t, { W: 640, H: 210 });
    if (!v.show) return mlStage([[strip, 1]]);
    const top = Math.max(...v.cost.map((o) => o.cost)), C = mlPlot({ W: 640, H: 200, x: [0, 1], y: [0, top * 1.08], pad: [16, 16, 34, 70] });
    let g = C.axes({ nx: 10, ny: 3, xl: "threshold", yl: "total cost" }) + `<path data-k="cc" class="ml-curve a" d="M${v.cost.map((o) => C.X(o.u).toFixed(1) + " " + C.Y(o.cost).toFixed(1)).join("L")}"/>`;
    g += C.dot("cur", v.t, v.cost.find((o) => o.u === v.t).cost, "ml-pt q", 7);
    return mlStage([[strip, 1], [C.svg(g, "Total cost at every threshold"), 1]], "col");
  }
};
ML_SIMS["roc-auc"] = {
  title: "Every threshold at once",
  engine: "train",
  controls: [{ k: "sep", type: "seg", label: "How differently fraud behaves", opts: [["0.4", "Barely"], ["1.2", "Somewhat"], ["2.4", "Clearly"]], def: "1.2" }],
  run(p) {
    const sep = +p.sep, D = mlDetector(0.1, sep, 4), y = D.te.y, R = ML.roc(y, D.s), auc = ML.rocAuc(y, D.s), ap = ML.averagePrecision(y, D.s), C = ML.prc(y, D.s), steps = [];
    const at = (u) => {
      const r = ML.rates(ML.confusion(y, ML.threshold(D.s, u)));
      return { u, tpr: r.rec, fpr: r.fpr };
    }, marks = [0.6, 0.3, 0.1].map(at), n = R.fpr.length, upto = (u) => R.thr.filter((t) => t >= u).length;
    steps.push({ note: "Each threshold gives one pair: the share of frauds caught (true positive rate) and the share of normal payments falsely flagged (false positive rate).", view: { D, R, upto: 1, marks: [] } });
    marks.forEach((m, i) => steps.push({
      note: `Threshold ${m.u}: catches ${mlPctS(m.tpr, 0)} of frauds, falsely flags ${mlPctS(m.fpr, 0)} of normal payments.`,
      view: { D, R, upto: upto(m.u), marks: marks.slice(0, i + 1), t: m.u },
      calc: [`true positive rate = ${mlNum(m.tpr, 3)}`, `false positive rate = ${mlNum(m.fpr, 3)}`]
    }));
    steps.push({
      note: `Join the pairs for every threshold: the <b>ROC curve</b>. The area under it (<b>AUC</b>) is ${mlNum(auc, 3)}.`,
      why: "AUC is the chance that a random fraud scores higher than a random normal payment. 0.5 is coin-flipping (the diagonal); 1 is perfect ranking.",
      view: { D, R, upto: n, marks, fill: true },
      calc: [`AUC = area under the curve = ${mlNum(auc, 4)}`],
      metrics: [["AUC", mlNum(auc, 3), auc >= 0.85 ? "ok" : auc < 0.65 ? "bad" : ""]]
    });
    steps.push({
      note: `On rare classes also look at precision against recall. Average precision here: <b>${mlNum(ap, 3)}</b>, while a random model would score about ${mlNum(ML.sum(y) / y.length, 2)}.`,
      why: "ROC uses the false positive RATE, which stays small when normal cases vastly outnumber frauds, even if the alarms are mostly wrong. The precision-recall curve shows that cost directly.",
      view: { D, R, upto: n, marks, fill: true, C },
      metrics: [["AUC", mlNum(auc, 3)], ["Average precision", mlNum(ap, 3)]],
      deep: "scikit-learn: roc_auc_score and average_precision_score give these numbers (Learners Room tests that they match). AUC compares models without choosing a threshold, but it says nothing about which threshold to deploy."
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 360, H: 340, x: [0, 1], y: [0, 1], pad: [16, 14, 40, 44] });
    let g = P.axes({ nx: 4, ny: 4, xl: "false positive rate", yl: "true positive rate" }) + P.line("diag", 0, 0, 1, 1, "ml-mark k");
    const pts = v.R.fpr.map((f, i) => [f, v.R.tpr[i]]), shown = pts.slice(0, v.upto), path = "M" + shown.map(([f, t]) => P.X(f).toFixed(1) + " " + P.Y(t).toFixed(1)).join("L");
    if (v.fill) g += `<path class="ml-area" d="${path}L${P.X(1).toFixed(1)} ${P.Y(0).toFixed(1)}L${P.X(0).toFixed(1)} ${P.Y(0).toFixed(1)}Z"/>`;
    if (shown.length > 1) g += `<path class="ml-curve a" d="${path}"/>`;
    v.marks.forEach((m, i) => g += P.dot("m" + i, m.fpr, m.tpr, "ml-pt q", 6.5) + P.text("ml" + i, m.fpr + 0.03, m.tpr - 0.05, String(m.u), "ml-lab", "start"));
    const roc = P.svg(g, "ROC curve");
    if (!v.C) return mlStage([[mlStrip(v.D, v.t, { W: 440, H: 340 }), 1.2], [roc, 1]]);
    const Q = mlPlot({ W: 360, H: 340, x: [0, 1], y: [0, 1], pad: [16, 14, 40, 44] });
    let q = Q.axes({ nx: 4, ny: 4, xl: "recall", yl: "precision" });
    q += `<path class="ml-curve b" d="M${v.C.rec.map((r, i) => Q.X(r).toFixed(1) + " " + Q.Y(v.C.prec[i]).toFixed(1)).join("L")}"/>` + Q.line("base", 0, ML.sum(v.D.te.y) / v.D.te.y.length, 1, ML.sum(v.D.te.y) / v.D.te.y.length, "ml-mark k");
    return mlStage([[roc, 1], [Q.svg(q, "Precision against recall") + mlLegend([["line b", "this model"], ["line", "random model"]]), 1]]);
  }
};

// src/js/52-ml-8-valid.js
var ML_FLATS = (() => {
  const r = ML.rng(21), xs = [], ys = [];
  for (let i = 0; i < 16; i++) {
    const a = +(30 + 90 * (i + r()) / 16).toFixed(0);
    xs.push(a);
    ys.push(+(40 + 2.1 * a + 18 * ML.gauss(r)).toFixed(0));
  }
  return { xs, ys };
})();
ML_SIMS["regression-metrics"] = {
  title: "How far off, on average?",
  engine: "train",
  controls: [{ k: "model", type: "seg", label: "Prediction", opts: [["mean", "Always the average"], ["line", "Fitted line"]], def: "line" }, { k: "odd", type: "seg", label: "One flat priced far off", opts: [["0", "No"], ["1", "Yes"]], def: "0" }],
  run(p) {
    const xs = ML_FLATS.xs, ys = ML_FLATS.ys.map((v, i) => i === 11 && p.odd === "1" ? v + 150 : v);
    const m = p.model === "mean" ? { b: ML.mean(ys), w: [0] } : ML.polyFit(xs, ys, 1), pr = xs.map((x) => m.b + m.w[0] * x), e = ys.map((v, i) => v - pr[i]);
    const mae = ML.mae(ys, pr), rmse = ML.rmse(ys, pr), r2 = ML.r2(ys, pr), steps = [];
    steps.push({ note: `16 flats: size (m²) and price (thousands). The prediction is ${p.model === "mean" ? "the average price for every flat" : "a fitted straight line"}${p.odd === "1" ? "; one flat sold for 150 more than its neighbours" : ""}.`, view: { xs, ys, pr, show: 0 } });
    steps.push({ note: "Each vertical bar is one error: the real price minus the prediction.", view: { xs, ys, pr, show: 1 }, calc: e.slice(0, 4).map((v, i) => `flat ${i + 1}: ${ys[i]} − ${mlNum(pr[i], 1)} = ${mlNum(v, 1)}`).concat(["…"]) });
    steps.push({
      note: `<b>MAE</b>, the mean absolute error: the average size of the bars, <b>${mlNum(mae, 1)}</b>. "Typically about ${mlNum(mae, 0)} thousand off."`,
      why: "Easy to explain and in the same units as the price. Every error counts in proportion to its size.",
      view: { xs, ys, pr, show: 2 },
      calc: [`MAE = (|e₁| + … + |e₁₆|) ÷ 16 = ${mlNum(mae, 2)}`],
      metrics: [["MAE", mlNum(mae, 1)]]
    });
    steps.push({
      note: `<b>RMSE</b> squares the errors, averages, then takes the root: <b>${mlNum(rmse, 1)}</b>. It is always at least the MAE${rmse > 1.3 * mae ? "; here much bigger, because one error is huge" : ""}.`,
      why: "Squaring makes big errors count far more. Use RMSE when a few large misses are worse than many small ones.",
      view: { xs, ys, pr, show: 3 },
      calc: [`RMSE = √((e₁² + … + e₁₆²) ÷ 16) = ${mlNum(rmse, 2)}`],
      metrics: [["MAE", mlNum(mae, 1)], ["RMSE", mlNum(rmse, 1)]]
    });
    steps.push({
      note: `<b>R²</b> compares the squared errors with those of always guessing the average: <b>${mlNum(r2, 3)}</b>.`,
      why: p.model === "mean" ? "Always guessing the average scores exactly 0: R² measures how much better than that a model does." : r2 > 0.8 ? "Close to 1: the line explains most of how prices vary." : "The odd flat adds variation no line can explain, so R² falls.",
      view: { xs, ys, pr, show: 4 },
      calc: [`R² = 1 − Σe² ÷ Σ(y − ȳ)² = ${mlNum(r2, 4)}`],
      metrics: [["MAE", mlNum(mae, 1)], ["RMSE", mlNum(rmse, 1)], ["R²", mlNum(r2, 3), r2 > 0.7 ? "ok" : ""]],
      deep: "scikit-learn: mean_absolute_error, mean_squared_error (take the root for RMSE) and r2_score; Learners Room tests that the numbers match. R² can be negative on new data: a model worse than the average. MAPE (percentage error) is popular in forecasting but breaks near zero."
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 600, H: 400, x: [20, 130], y: [0, 480], clip: true });
    let g = P.axes({ nx: 6, ny: 6, xl: "size (m²)", yl: "price (thousands)" });
    if (v.show >= 1) v.xs.forEach((x, i) => g += P.line("e" + i, x, v.ys[i], x, v.pr[i], v.show === 3 ? "ml-res big" : "ml-res"));
    g += `<path data-k="fit" class="ml-fit a" d="M${v.xs.map((x, i) => P.X(x).toFixed(1) + " " + P.Y(v.pr[i]).toFixed(1)).join("L")}"/>`;
    v.xs.forEach((x, i) => g += P.dot("p" + i, x, v.ys[i], "ml-pt k", 5));
    if (v.show === 4) {
      const m = ML.mean(v.ys);
      g += P.line("avg", 20, m, 130, m, "ml-mark k");
    }
    return mlStage([[P.svg(g, "Flats, the prediction and each error") + mlLegend([["k", "flat"], ["line a", "prediction"]].concat(v.show === 4 ? [["line", "the average price"]] : [])), 1]]);
  }
};
var ML_CVDATA = mlWave(30, 9, 0.3);
var mlCvScore = (S, deg, lam = 0) => (tr, te) => {
  const m = ML.polyFit(tr.map((i) => S.xs[i]), tr.map((i) => S.ys[i]), deg, lam);
  return ML.mse(te.map((i) => S.ys[i]), te.map((i) => ML.polyAt(m, S.xs[i])));
};
ML_SIMS["cross-validation"] = {
  title: "Every point gets a turn as the test",
  engine: "train",
  controls: [{ k: "k", type: "seg", label: "Folds", opts: [["3", "3"], ["5", "5"], ["10", "10"]], def: "5" }, { k: "deg", type: "seg", label: "Polynomial degree", opts: [["1", "1"], ["3", "3"], ["9", "9"]], def: "3" }],
  run(p) {
    const k = +p.k, deg = +p.deg, S = ML_CVDATA, CV = ML.crossVal(30, k, 3, mlCvScore(S, deg)), steps = [];
    const single = [1, 2, 3, 4, 5].map((seed) => {
      const f = ML.split(30, 0.2, seed);
      return mlCvScore(S, deg)(f.train, f.test);
    });
    steps.push({
      note: `30 points. One train/test split gives one score, and a different split can give a very different one: across 5 random 80/20 splits the test error ranged from ${mlNum(Math.min(...single), 3)} to ${mlNum(Math.max(...single), 3)}.`,
      why: "With little data, a single test set is a small, lucky or unlucky sample.",
      view: { S, folds: CV.folds, f: -1, deg },
      calc: single.map((e, i) => `split ${i + 1}: test error ${mlNum(e, 3)}`)
    });
    steps.push({ note: `<b>${k}-fold cross-validation</b>: shuffle once and cut the data into ${k} folds (colours).`, view: { S, folds: CV.folds, f: -1, deg, col: true } });
    const show = k === 10 ? [0, 1, 9] : CV.folds.map((_, i) => i);
    show.forEach((f) => steps.push({
      note: `Round ${f + 1}: train on the other ${k - 1} folds, test on fold ${f + 1} (ringed). Test error ${mlNum(CV.scores[f], 3)}.`,
      view: { S, folds: CV.folds, f, deg, col: true },
      metrics: [["Round", `${f + 1} of ${k}`], ["Fold error", mlNum(CV.scores[f], 3)]]
    }));
    steps.push({
      note: `Average over the ${k} rounds: <b>${mlNum(CV.mean, 3)}</b> (spread ± ${mlNum(CV.sd, 3)}). Every point was tested exactly once.`,
      why: deg === 9 ? "The wiggly degree-9 curve does badly on held-out folds: cross-validation exposes overfitting." : deg === 1 ? "A straight line is too simple for this wave: every fold sees a large error." : "Degree 3 follows the wave without chasing noise, so its folds agree.",
      view: { S, folds: CV.folds, f: -1, deg, col: true, scores: CV.scores },
      calc: CV.scores.map((s, i) => `fold ${i + 1}: ${mlNum(s, 3)}`),
      metrics: [["Cross-validated error", mlNum(CV.mean, 3)], ["Spread", "± " + mlNum(CV.sd, 3)]],
      deep: "scikit-learn: cross_val_score(model, X, y, cv=KFold(5, shuffle=True)). k = 5 or 10 is the usual choice; leave-one-out (k = n) is the extreme. For time series, folds must respect time order; for rare classes use stratified folds."
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 620, H: 330, x: [-1.1, 1.1], y: [-1.9, 1.9], clip: true });
    let g = P.axes({ nx: 4, ny: 4, xl: "x", yl: "y" }), fold = Array(30).fill(0);
    v.folds.forEach((f, j) => f.test.forEach((i) => fold[i] = j));
    if (v.f >= 0) {
      const tr = v.folds[v.f].train, m = ML.polyFit(tr.map((i) => v.S.xs[i]), tr.map((i) => v.S.ys[i]), v.deg);
      g += mlPolyPath(P, m, "fit");
    }
    v.S.xs.forEach((x, i) => {
      const out = v.f >= 0 && fold[i] === v.f;
      g += P.dot("p" + i, x, v.S.ys[i], "ml-pt " + (v.col ? "f" + fold[i] % 10 : "k") + (v.f >= 0 && !out ? " dim2" : ""), 5.5);
      if (out) g += P.dot("r" + i, x, v.S.ys[i], "ml-ring k", 10);
    });
    let strip = "";
    if (v.col) {
      const W = 620, cw = (W - 40) / v.folds.length;
      strip = `<svg class="ml-svg" viewBox="0 0 ${W} 54" role="img" aria-label="The folds">` + v.folds.map((f, j) => `<rect data-k="fs${j}" class="ml-fold f${j % 10}${j === v.f ? " on" : ""}" x="${(20 + j * cw + 2).toFixed(1)}" y="8" width="${(cw - 4).toFixed(1)}" height="22" rx="5"/><text class="ml-tick" x="${(20 + j * cw + cw / 2).toFixed(1)}" y="46" text-anchor="middle">${v.scores ? mlNum(v.scores[j], 2) : "fold " + (j + 1)}</text>`).join("") + "</svg>";
    }
    return mlStage([[P.svg(g, "The data, coloured by fold") + strip, 1]]);
  }
};
var ML_LC = mlWave(160, 12, 0.3);
var ML_LC_VAL = mlWave(200, 13, 0.3);
var ML_LC_N = [10, 15, 20, 30, 45, 70, 100, 160];
ML_SIMS["learning-curves"] = {
  title: "Would more data help?",
  engine: "train",
  controls: [{ k: "deg", type: "seg", label: "Polynomial degree", opts: [["1", "1 (too simple)"], ["4", "4"], ["9", "9 (very flexible)"]], def: "4" }],
  run(p) {
    const deg = +p.deg, order = ML.shuffle(160, 5), steps = [];
    const pts = ML_LC_N.map((n) => {
      const I = order.slice(0, n), S = { xs: I.map((i) => ML_LC.xs[i]), ys: I.map((i) => ML_LC.ys[i]) }, m = ML.polyFit(S.xs, S.ys, deg);
      return { n, m, tr: mlPolyMse(m, S), va: mlPolyMse(m, ML_LC_VAL), I };
    });
    const last = pts[pts.length - 1], first = pts[0], gap = last.va - last.tr;
    steps.push({ note: `Train a degree-${deg} curve on just ${first.n} points: training error ${mlNum(first.tr, 3)}, error on 200 fresh points ${mlNum(first.va, 3)}.`, view: { pts, j: 0 }, metrics: [["Training points", first.n], ["Training error", mlNum(first.tr, 3)], ["Fresh-data error", mlNum(first.va, 3)]] });
    [2, 4, 7].forEach((j) => steps.push({ note: `${pts[j].n} points: training error ${mlNum(pts[j].tr, 3)}, fresh-data error ${mlNum(pts[j].va, 3)}.`, view: { pts, j }, metrics: [["Training points", pts[j].n], ["Training error", mlNum(pts[j].tr, 3)], ["Fresh-data error", mlNum(pts[j].va, 3)]] }));
    steps.push({
      note: deg === 1 ? `Both errors settle high and close together (${mlNum(last.tr, 3)} and ${mlNum(last.va, 3)}). More data will not help: the model is too simple (high bias).` : deg === 9 && first.va > 3 * last.va ? `With few points the flexible curve overfits wildly; with ${last.n} the two errors are within ${mlNum(Math.abs(gap), 3)} of each other. Here more data is exactly what helps (high variance).` : `The two curves meet near the noise level (${mlNum(last.va, 3)}). This model is about right for the data.`,
      why: "The noise in this data is 0.3, so no model can get the error much below 0.09.",
      view: { pts, j: 7, done: true },
      calc: pts.map((o) => `${o.n} points: train ${mlNum(o.tr, 3)}, fresh ${mlNum(o.va, 3)}`),
      metrics: [["Gap at 160 points", mlNum(Math.abs(gap), 3)], ["Fresh-data error", mlNum(last.va, 3)]],
      deep: `scikit-learn's learning_curve does this with cross-validation at each size. A big, closing gap says "collect more data"; two high, flat curves say "use a richer model or better features".`
    });
    return { steps };
  },
  draw(v) {
    const o = v.pts[v.j], P = mlPlot({ W: 330, H: 300, x: [-1.1, 1.1], y: [-1.9, 1.9], clip: true });
    let g = P.axes({ nx: 4, ny: 4, xl: "x", yl: "y" }) + mlPolyPath(P, o.m, "fit");
    ML_LC.xs.forEach((x, i) => {
      const on = o.I.includes(i);
      g += P.dot("p" + i, x, ML_LC.ys[i], on ? "ml-pt k" : "ml-pt ghost", on ? 4 : 2.5);
    });
    const C = mlPlot({ W: 360, H: 300, x: [0, 170], y: [0, 0.5], pad: [18, 14, 40, 44], clip: true });
    let c = C.axes({ nx: 4, ny: 5, xl: "training points", yl: "error" });
    const shown = v.pts.slice(0, v.j + 1), path = (k) => "M" + shown.map((q) => C.X(q.n).toFixed(1) + " " + C.Y(Math.min(q[k], 0.6)).toFixed(1)).join("L");
    c += C.line("noise", 0, 0.09, 170, 0.09, "ml-mark k") + `<path class="ml-curve" d="${path("tr")}"/><path class="ml-curve b" d="${path("va")}"/>` + shown.map((q, i) => C.dot("t" + i, q.n, Math.min(q.tr, 0.6), "ml-pt k", 4) + C.dot("v" + i, q.n, Math.min(q.va, 0.6), "ml-pt b", 4)).join("");
    return mlStage([[P.svg(g, "The fit on the points used so far"), 1], [C.svg(c, "Learning curves") + mlLegend([["line", "training error"], ["b line", "fresh-data error"]]), 1.1]]);
  }
};
var ML_TUNE = mlWave(40, 17, 0.3);
var ML_TUNE_TEST = mlWave(200, 18, 0.3);
var ML_TDEGS = [1, 2, 3, 5, 7, 9];
var ML_TLAMS = [0, 1e-3, 0.01, 0.1, 1];
ML_SIMS["hyperparameter-tuning"] = {
  title: "Search the settings, test once",
  engine: "train",
  controls: [{ k: "k", type: "seg", label: "Folds", opts: [["3", "3"], ["5", "5"]], def: "5" }],
  run(p) {
    const k = +p.k, grid = ML_TDEGS.map((d) => ML_TLAMS.map((l) => ML.crossVal(40, k, 2, mlCvScore(ML_TUNE, d, l)).mean)), steps = [];
    let bi = 0, bj = 0;
    grid.forEach((row, i) => row.forEach((v, j) => {
      if (v < grid[bi][bj]) {
        bi = i;
        bj = j;
      }
    }));
    const bm = ML.polyFit(ML_TUNE.xs, ML_TUNE.ys, ML_TDEGS[bi], ML_TLAMS[bj]), test = mlPolyMse(bm, ML_TUNE_TEST), worst = Math.max(...grid.flat());
    steps.push({
      note: `Two settings to choose before training: the polynomial degree and the ridge penalty λ. ${ML_TDEGS.length} × ${ML_TLAMS.length} = ${ML_TDEGS.length * ML_TLAMS.length} combinations.`,
      why: "Settings chosen before training are hyperparameters. The data cannot learn them directly; we have to try them.",
      view: { grid, upto: 0 }
    });
    [2, 4, 6].forEach((r) => steps.push({ note: `Score each combination by ${k}-fold cross-validation on the 40 training points only (darker cell = lower error). ${r * ML_TLAMS.length} of ${ML_TDEGS.length * ML_TLAMS.length} done.`, view: { grid, upto: r * ML_TLAMS.length } }));
    steps.push({
      note: `Best: degree ${ML_TDEGS[bi]} with λ = ${ML_TLAMS[bj]}, cross-validated error <b>${mlNum(grid[bi][bj], 3)}</b> (the worst cell: ${mlNum(worst, 3)}).`,
      why: "High degrees overfit unless λ reins them in; a large λ flattens every model. The good cells sit in between.",
      view: { grid, upto: 30, best: [bi, bj] },
      calc: grid.map((row, i) => `degree ${ML_TDEGS[i]}: ` + row.map((v) => mlNum(v, 3)).join(" · ")),
      metrics: [["Best degree", ML_TDEGS[bi]], ["Best λ", ML_TLAMS[bj]], ["CV error", mlNum(grid[bi][bj], 3), "ok"]]
    });
    steps.push({
      note: `Refit that choice on all 40 points and only now open the test set (200 fresh points): error <b>${mlNum(test, 3)}</b>.`,
      why: "The test set was never used to choose anything, so this number is an honest estimate. Choosing by test score would make it optimistic.",
      view: { grid, upto: 30, best: [bi, bj], fit: bm },
      metrics: [["CV error", mlNum(grid[bi][bj], 3)], ["Test error", mlNum(test, 3), "ok"]],
      deep: "scikit-learn: GridSearchCV tries every cell; RandomizedSearchCV samples cells, which finds good settings faster when there are many hyperparameters. Bayesian optimisation picks the next cell to try from the scores so far."
    });
    return { steps };
  },
  draw(v) {
    const cw = 74, ch = 38, W = 90 + cw * ML_TLAMS.length + 10, H = 40 + ch * ML_TDEGS.length + 10, lo = Math.log(Math.min(...v.grid.flat())), hi = Math.log(Math.max(...v.grid.flat()));
    let s = `<svg class="ml-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cross-validated error for every setting">`;
    ML_TLAMS.forEach((l, j) => s += `<text class="ml-tick" x="${90 + j * cw + cw / 2}" y="24" text-anchor="middle">λ ${l}</text>`);
    ML_TDEGS.forEach((d, i) => {
      s += `<text class="ml-tick" x="80" y="${40 + i * ch + ch / 2 + 4}" text-anchor="end">degree ${d}</text>`;
      ML_TLAMS.forEach((l, j) => {
        const idx = i * ML_TLAMS.length + j, on = idx < v.upto, val = v.grid[i][j], t = (Math.log(val) - lo) / (hi - lo || 1), best = v.best && v.best[0] === i && v.best[1] === j;
        s += `<rect data-k="g${idx}" class="ml-heat${best ? " best" : ""}" x="${90 + j * cw + 2}" y="${40 + i * ch + 2}" width="${cw - 4}" height="${ch - 4}" rx="5" style="--t:${on ? (1 - t).toFixed(3) : 0}"/>`;
        if (on) s += `<text class="ml-heat-t" x="${90 + j * cw + cw / 2}" y="${40 + i * ch + ch / 2 + 4}" text-anchor="middle">${mlNum(val, 3)}</text>`;
      });
    });
    s += "</svg>";
    const panels = [[s, 1.2]];
    if (v.fit) {
      const P = mlPlot({ W: 360, H: 300, x: [-1.1, 1.1], y: [-1.9, 1.9], clip: true });
      let g = P.axes({ nx: 4, ny: 4, xl: "x", yl: "y" });
      ML_TUNE_TEST.xs.forEach((x, i) => g += P.dot("t" + i, x, ML_TUNE_TEST.ys[i], "ml-pt t", 3));
      g += mlPolyPath(P, v.fit, "fit");
      panels.push([P.svg(g, "The chosen model on the test set") + mlLegend([["t", "test point"], ["line a", "chosen model"]]), 1]);
    }
    return mlStage(panels);
  }
};
ML_SIMS["data-leakage"] = {
  title: "A perfect score on pure noise",
  engine: "train",
  controls: [{ k: "d", type: "seg", label: "Noise columns", opts: [["100", "100"], ["500", "500"], ["2000", "2000"]], def: "500" }, { k: "seed", type: "range", label: "Data (seed)", min: 1, max: 6, def: 1 }],
  run(p) {
    const d = +p.d, N = ML.noiseData(40, d, p.seed), sub = (X, cols) => X.map((r) => cols.map((j) => r[j])), steps = [];
    const acc = (cols, tr, te) => {
      const C = ML.centroidFit(sub(tr.map((i) => N.X[i]), cols), tr.map((i) => N.y[i]));
      return ML.mean(te.map((i) => +(ML.centroidPredict(C, cols.map((j) => N.X[i][j])) === N.y[i])));
    };
    const leakCols = ML.topFeatures(N.X, N.y, 10), leak = ML.crossVal(40, 5, 1, (tr, te) => acc(leakCols, tr, te));
    const honest = ML.crossVal(40, 5, 1, (tr, te) => acc(ML.topFeatures(tr.map((i) => N.X[i]), tr.map((i) => N.y[i]), 10), tr, te));
    steps.push({ note: `40 people, ${d} columns of random numbers, and a yes/no label that is a coin flip. Nothing here can predict the label: the honest accuracy is 50%.`, view: { N, d, show: 0 } });
    steps.push({
      note: `The leak: using <b>all 40 rows</b>, pick the 10 columns most correlated with the label. With ${d} random columns, some match the coin flips by luck.`,
      why: "The label of every row, including the rows that will later be test rows, has just been used to choose the features.",
      view: { N, d, show: 1, cols: leakCols },
      calc: leakCols.slice(0, 4).map((j) => `column ${j + 1}: correlation ${mlNum(ML.corr(N.X.map((r) => r[j]), N.y), 3)}`).concat(["…"])
    });
    steps.push({
      note: `Then cross-validate a nearest-centroid classifier on those 10 columns: <b>${mlPctS(leak.mean, 0)}</b> accuracy. On pure noise.`,
      why: "The test folds were already used to choose the features, so they are not new data any more.",
      view: { N, d, show: 2, cols: leakCols, leak },
      metrics: [["Leaky accuracy", mlPctS(leak.mean, 0), "bad"]]
    });
    steps.push({
      note: `The honest way: inside each fold, choose the 10 columns using the training rows only. Accuracy: <b>${mlPctS(honest.mean, 0)}</b>, back near the coin flip (with only 8 test rows per fold it wobbles around 50%).`,
      why: "Every step that learns from data (choosing features, scaling, filling gaps) belongs inside the training fold.",
      view: { N, d, show: 3, cols: leakCols, leak, honest },
      calc: honest.scores.map((s, i) => `fold ${i + 1}: ${mlPctS(s, 0)}`),
      metrics: [["Leaky", mlPctS(leak.mean, 0), "bad"], ["Honest", mlPctS(honest.mean, 0), "ok"]],
      deep: `scikit-learn's Pipeline exists for this: put SelectKBest, scalers and imputers in the pipeline and cross_val_score refits them inside every fold. Other leaks: a column that is only filled in after the outcome (like "refund issued"), duplicate rows across train and test, and shuffling time series so the future trains the past.`
    });
    return { steps };
  },
  draw(v) {
    const rows = 40, cols = Math.min(v.d, 100), cw = 6, chh = 6, on = new Set(v.cols || []);
    let s = `<svg class="ml-svg" viewBox="0 0 ${cols * cw + 70} ${rows * chh + 30}" role="img" aria-label="The data: rows of random numbers">`;
    const shownCols = [.../* @__PURE__ */ new Set([...v.cols || [], ...Array.from({ length: cols }, (_, j) => j)])].slice(0, cols).sort((a, b) => a - b);
    shownCols.forEach((j, c) => v.N.X.forEach((r, i) => {
      const t = Math.max(0, Math.min(1, (r[j] + 2.5) / 5));
      s += `<rect class="ml-nz${on.has(j) ? " on" : ""}" x="${c * cw}" y="${i * chh}" width="${cw - 0.6}" height="${chh - 0.6}" style="--t:${t.toFixed(2)}"/>`;
    }));
    v.N.y.forEach((y, i) => s += `<rect class="ml-pt-lab ${y ? "b" : "a"}" x="${cols * cw + 10}" y="${i * chh}" width="18" height="${chh - 0.6}"/>`);
    s += `<text class="ml-tick" x="0" y="${rows * chh + 20}">${v.d > cols ? `${cols} of ${v.d} columns shown` : `${cols} columns`}${on.size ? ", the 10 chosen ones lit" : ""}</text><text class="ml-tick" x="${cols * cw + 4}" y="${rows * chh + 20}">label</text></svg>`;
    const panels = [[s, 1.3]];
    if (v.leak) {
      const B = mlPlot({ W: 300, H: 280, x: [-0.6, 1.6], y: [0, 1], pad: [18, 10, 40, 40] });
      let b = B.axes({ nox: true, ny: 4 }) + B.line("coin", -0.6, 0.5, 1.6, 0.5, "ml-mark k");
      [[v.leak.mean, "leaky", "bad"], [v.honest ? v.honest.mean : null, "honest", "c"]].forEach(([h, t, c], i) => {
        if (h == null) return;
        b += `<rect data-k="lb${i}" class="ml-bar on ${c}" x="${(B.X(i) - 34).toFixed(1)}" y="${B.Y(h).toFixed(1)}" width="68" height="${(B.Y(0) - B.Y(h)).toFixed(1)}"/><text class="ml-tick" x="${B.X(i).toFixed(1)}" y="${B.b + 16}" text-anchor="middle">${t}</text><text class="ml-lab" x="${B.X(i).toFixed(1)}" y="${(B.Y(h) - 6).toFixed(1)}" text-anchor="middle">${mlPctS(h, 0)}</text>`;
      });
      panels.push([B.svg(b, "Cross-validated accuracy") + mlLegend([["line", "coin flip (50%)"]]), 1]);
    }
    return mlStage(panels);
  }
};

// src/js/52-ml-8a-nets.js
var ML_NN = {};
var mlNNMemo = (key, make) => ML_NN[key] || (ML_NN[key] = make());
var mlP1 = (net, x) => ML.mlpPredict(net, [x])[0][0];
var mlNetMap = (P, net, n = 28) => mlRegion(P, (x, y) => ({ p: mlP1(net, [x, y]) }), n);
var mlNetAcc = (net, X, y) => ML.mean(X.map((x, i) => +(mlP1(net, x) >= 0.5 === (y[i] === 1))));
function mlGateData(gate, seed) {
  const r = ML.rng(seed), X = [], y = [], rule = { and: (a, b) => a & b, or: (a, b) => a | b, xor: (a, b) => a ^ b }[gate];
  [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([a, b]) => {
    for (let i = 0; i < 15; i++) {
      X.push([+(a + 0.13 * ML.gauss(r)).toFixed(3), +(b + 0.13 * ML.gauss(r)).toFixed(3)]);
      y.push(rule(a, b));
    }
  });
  return { X, y, Y: y.map((v) => [v]) };
}
var ML_GATE_BOX = { x: [-0.5, 1.5], y: [-0.5, 1.5] };
function mlNetDiagram(net, vals, o = {}) {
  const sizes = net.sizes, W = o.W || 340, H = o.H || 260, cols = sizes.length, X = (l) => 40 + (W - 80) * l / (cols - 1), Y = (l, j) => H / 2 + (j - (sizes[l] - 1) / 2) * Math.min(46, (H - 40) / Math.max(...sizes));
  let s = `<svg class="ml-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="The network">`, top = Math.max(...net.L.flatMap((L) => L.W.flat().map(Math.abs)), 1e-9);
  net.L.forEach((L, l) => L.W.forEach((w, j) => w.forEach((v, k) => {
    s += `<line data-k="e${l}-${j}-${k}" class="ml-wire ${v >= 0 ? "pos" : "neg"}${o.hot && o.hot[0] === l ? " hot" : ""}" x1="${X(l)}" y1="${Y(l, k).toFixed(1)}" x2="${X(l + 1)}" y2="${Y(l + 1, j).toFixed(1)}" stroke-width="${(0.6 + 5 * Math.abs(v) / top).toFixed(2)}"/>`;
  })));
  sizes.forEach((n, l) => {
    for (let j = 0; j < n; j++) {
      const v = vals && vals[l] ? vals[l][j] : null;
      s += `<circle data-k="n${l}-${j}" class="ml-neuron${v != null ? " on" : ""}" cx="${X(l)}" cy="${Y(l, j).toFixed(1)}" r="13" style="--v:${v == null ? 0 : Math.max(0, Math.min(1, Math.abs(v))).toFixed(3)}"/>`;
      if (v != null) s += `<text class="ml-neuron-t" x="${X(l)}" y="${(Y(l, j) + 4).toFixed(1)}" text-anchor="middle">${mlNum(v, 2)}</text>`;
    }
  });
  ["in", ...sizes.slice(1, -1).map((_, i) => "hidden " + (i + 1)), "out"].forEach((t, l) => s += `<text class="ml-tick" x="${X(l)}" y="${H - 6}" text-anchor="middle">${t}</text>`);
  return s + "</svg>";
}
ML_SIMS["perceptron"] = {
  title: "One neuron draws one line",
  engine: "train",
  controls: [{ k: "gate", type: "seg", label: "Teach it", opts: [["and", "AND"], ["or", "OR"], ["xor", "XOR"]], def: "and" }],
  run(p) {
    const D = mlGateData(p.gate, 4), T = mlNNMemo("pc" + p.gate, () => ML.mlpTrain(ML.mlpInit([2, 1], { seed: 2 }), D.X, D.Y, { opt: "adam", lr: 0.1, epochs: 300, snaps: [0, 10, 40, 300] })), steps = [];
    const at = (e) => T.snaps[e], acc = (e) => mlNetAcc(at(e), D.X, D.y), L = T.net.L[0], name = p.gate.toUpperCase();
    steps.push({
      note: `Points near the four corners of a square, coloured by ${name} of the two inputs. A neuron computes w₁x₁ + w₂x₂ + b, then squashes it with a sigmoid into a chance between 0 and 1.`,
      why: "One neuron is logistic regression: its decision is a straight line where w₁x₁ + w₂x₂ + b = 0.",
      view: { D, net: at(0), e: 0 },
      metrics: [["Accuracy", mlPctS(acc(0), 0)]]
    });
    [10, 40, 300].forEach((e) => steps.push({
      note: `After ${e} training steps: accuracy ${mlPctS(acc(e), 0)}.`,
      view: { D, net: at(e), e },
      metrics: [["Steps", e], ["Accuracy", mlPctS(acc(e), 0)], ["Loss", mlNum(T.hist[e].loss, 3)]],
      calc: [`w₁ = ${mlNum(at(e).L[0].W[0][0], 3)}, w₂ = ${mlNum(at(e).L[0].W[0][1], 3)}, b = ${mlNum(at(e).L[0].b[0], 3)}`]
    }));
    steps.push({
      note: p.gate === "xor" ? `XOR is stuck at ${mlPctS(acc(300), 0)}: no single straight line puts (0,1) and (1,0) on one side and (0,0) and (1,1) on the other.` : `${name} is solved: one line separates the two groups. Final rule: ${mlNum(L.W[0][0], 2)}·x₁ ${L.W[0][1] < 0 ? "−" : "+"} ${mlNum(Math.abs(L.W[0][1]), 2)}·x₂ ${L.b[0] < 0 ? "−" : "+"} ${mlNum(Math.abs(L.b[0]), 2)} > 0.`,
      why: p.gate === "xor" ? "This limit (Minsky and Papert, 1969) stalled neural networks for years. The fix is a hidden layer: next lessons." : "Change the weights and the line tilts; change the bias and it slides.",
      view: { D, net: T.net, e: 300, line: true },
      metrics: [["Final accuracy", mlPctS(acc(300), 0), acc(300) > 0.95 ? "ok" : "bad"]],
      deep: "Rosenblatt's 1958 perceptron used a hard step and its own update rule; here the neuron uses a sigmoid and gradient descent (Adam), as modern networks do. The limit is the same: one neuron can only draw one straight boundary."
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 420, H: 380, ...ML_GATE_BOX, clip: true }), L = v.net.L[0], w = L.W[0], b = L.b[0];
    let g = P.axes({ nx: 4, ny: 4, xl: "x₁", yl: "x₂" }) + mlNetMap(P, v.net);
    if (Math.abs(w[1]) > 1e-9) g += P.line("bd", -0.5, (-b - w[0] * -0.5) / w[1], 1.5, (-b - w[0] * 1.5) / w[1], "ml-fit");
    g += v.D.X.map((x, i) => P.dot("p" + i, x[0], x[1], "ml-pt " + ML_CL[v.D.y[i]], 4.5)).join("");
    return mlStage([[P.svg(g, "The data and the neuron's line") + mlLegend([["a", "output 0"], ["b", "output 1"], ["line", "where the neuron says 50%"]]), 1.2], [mlNetDiagram(v.net, null, { W: 240, H: 200 }), 0.8]]);
  }
};
var ML_ACT_DATA = (() => {
  const r = ML.rng(8), X = [], Y = [];
  for (let i = 0; i < 40; i++) {
    const x = -2 + 4 * (i + r()) / 40;
    X.push([+x.toFixed(3)]);
    Y.push([+(Math.sin(2 * x) + 0.5 * x + 0.1 * ML.gauss(r)).toFixed(3)]);
  }
  return { X, Y };
})();
ML_SIMS["activation-functions"] = {
  title: "The bend that makes networks powerful",
  engine: "train",
  controls: [{ k: "act", type: "seg", label: "Activation", opts: [["linear", "None (linear)"], ["sigmoid", "Sigmoid"], ["tanh", "Tanh"], ["relu", "ReLU"]], def: "relu" }],
  run(p) {
    const A = ML.ACT[p.act], T = mlNNMemo("act" + p.act, () => ML.mlpTrain(ML.mlpInit([1, 12, 1], { act: p.act, out: "linear", seed: 5 }), ML_ACT_DATA.X, ML_ACT_DATA.Y, { opt: "adam", lr: 0.03, epochs: 600, snaps: [0, 50, 600] })), steps = [];
    const mse = (net) => 2 * ML.mlpLoss(net, ML.mlpPredict(net, ML_ACT_DATA.X), ML_ACT_DATA.Y), names = { linear: "no activation", sigmoid: "sigmoid", tanh: "tanh", relu: "ReLU" };
    steps.push({
      note: `Each neuron adds up its inputs and then applies an activation. ${p.act === "relu" ? "ReLU keeps positive values and turns negatives into 0." : p.act === "sigmoid" ? "Sigmoid squashes any number into 0 to 1." : p.act === "tanh" ? "Tanh squashes any number into −1 to 1." : "With no activation, the output is just the sum."}`,
      view: { act: p.act, show: "fn" },
      calc: [-2, 0, 2].map((z) => `f(${z}) = ${mlNum(A.f(z), 3)}, slope ${mlNum(A.d(z), 3)}`)
    });
    steps.push({
      note: `The slope matters for learning: gradients are multiplied by it. ${p.act === "sigmoid" ? "Sigmoid's slope is at most 0.25 and almost 0 for large inputs." : p.act === "tanh" ? "Tanh's slope is at most 1 and near 0 for large inputs." : p.act === "relu" ? "ReLU's slope is exactly 1 for positive inputs and 0 for negative ones." : "The slope is always 1."}`,
      why: "Tiny slopes shrink the learning signal as it passes back through many layers.",
      view: { act: p.act, show: "slope" }
    });
    [50, 600].forEach((e) => steps.push({ note: `A network with 12 ${names[p.act]} neurons fitting a wavy curve, after ${e} training steps: error ${mlNum(mse(T.snaps[e]), 3)}.`, view: { act: p.act, show: "fit", net: T.snaps[e] }, metrics: [["Steps", e], ["Error (MSE)", mlNum(mse(T.snaps[e]), 3)]] }));
    steps.push({
      note: p.act === "linear" ? `Without an activation, 12 neurons are no better than one: the best it can draw is a straight line (error ${mlNum(mse(T.net), 3)}).` : `With ${names[p.act]}, the 12 neurons bend and add up into the curve: error ${mlNum(mse(T.net), 3)}.`,
      why: p.act === "linear" ? "Stacking linear steps gives another linear step. The bend (non-linearity) is what lets networks fit curves." : p.act === "relu" ? "ReLU builds the curve from straight pieces joined at kinks." : "Smooth S-shapes add up to a smooth curve.",
      view: { act: p.act, show: "fit", net: T.net },
      metrics: [["Error (MSE)", mlNum(mse(T.net), 3), p.act === "linear" ? "bad" : "ok"]],
      deep: 'ReLU is the default in hidden layers today: cheap, and its slope of 1 keeps gradients alive. Variants such as leaky ReLU and GELU avoid "dead" neurons stuck at 0. Sigmoid survives at outputs that must be a probability.'
    });
    return { steps };
  },
  draw(v, p) {
    if (v.show !== "fit") {
      const A = ML.ACT[v.act], P2 = mlPlot({ W: 560, H: 360, x: [-4, 4], y: [-1.5, 2.5] });
      let g2 = P2.axes({ nx: 8, ny: 4, xl: "input z", yl: "" });
      g2 += P2.curve(A.f, "f", "ml-curve a" + (v.show === "slope" ? " thin" : ""), 120) + (v.show === "slope" ? P2.curve(A.d, "d", "ml-curve b", 120) : "");
      return mlStage([[P2.svg(g2, "The activation and its slope") + mlLegend([["line a", "activation f(z)"]].concat(v.show === "slope" ? [["line b", "slope"]] : [])), 1]]);
    }
    const P = mlPlot({ W: 560, H: 360, x: [-2.2, 2.2], y: [-2.6, 2.6], clip: true });
    let g = P.axes({ nx: 4, ny: 4, xl: "x", yl: "y" });
    g += P.curve((x) => mlP1(v.net, [x]), "fit", "ml-curve a", 120) + ML_ACT_DATA.X.map((x, i) => P.dot("p" + i, x[0], ML_ACT_DATA.Y[i][0], "ml-pt k", 4)).join("");
    return mlStage([[P.svg(g, "The network's curve through the data") + mlLegend([["k", "data"], ["line a", "network"]]), 1]]);
  }
};
ML_SIMS["neural-networks"] = {
  title: "Hidden neurons draw several lines",
  engine: "train",
  controls: [{ k: "h", type: "seg", label: "Hidden neurons", opts: [["1", "1"], ["2", "2"], ["4", "4"]], def: "4" }],
  run(p) {
    p = Object.assign({}, p, { h: +p.h });
    const D = mlGateData("xor", 4), T = mlNNMemo("xor" + p.h, () => ML.mlpTrain(ML.mlpInit([2, p.h, 1], { act: "tanh", seed: 3 }), D.X, D.Y, { opt: "adam", lr: 0.05, epochs: 600, snaps: [0, 600] })), acc = mlNetAcc(T.net, D.X, D.y), steps = [];
    const q = [0, 1], F = ML.mlpForward(T.net, [q]), vals = [q, F.cache[1].A[0], F.out[0]];
    steps.push({ note: `XOR again, now with a hidden layer of ${p.h} ${p.h === 1 ? "neuron" : "neurons"} between the inputs and the output.`, view: { D, net: T.snaps[0] } });
    steps.push({
      note: `Trained for 600 steps: accuracy <b>${mlPctS(acc, 0)}</b>.`,
      why: acc > 0.95 ? "Each hidden neuron draws its own line; the output neuron combines them into a shape no single line can make." : "One hidden neuron is still one line: not enough for XOR.",
      view: { D, net: T.net, lines: true },
      metrics: [["Hidden neurons", p.h], ["Accuracy", mlPctS(acc, 0), acc > 0.95 ? "ok" : "bad"]]
    });
    steps.push({
      note: `Follow one input, (0, 1), through the network: hidden values ${vals[1].map((v) => mlNum(v, 2)).join(", ")}, output ${mlNum(vals[2][0], 3)}.`,
      why: "A forward pass is just: multiply by the weights, add the bias, apply the activation, layer after layer.",
      view: { D, net: T.net, lines: true, vals },
      calc: T.net.L[0].W.map((w, j) => `hidden ${j + 1}: tanh(${mlNum(w[0], 2)}·0 + ${mlNum(w[1], 2)}·1 ${T.net.L[0].b[j] < 0 ? "−" : "+"} ${mlNum(Math.abs(T.net.L[0].b[j]), 2)}) = ${mlNum(vals[1][j], 3)}`),
      deep: "With enough hidden neurons, a network with one hidden layer can approximate any smooth function (the universal approximation theorem). In practice, deeper networks reach the same shapes with far fewer neurons."
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 400, H: 360, ...ML_GATE_BOX, clip: true });
    let g = P.axes({ nx: 4, ny: 4, xl: "x₁", yl: "x₂" }) + mlNetMap(P, v.net);
    if (v.lines) v.net.L[0].W.forEach((w, j) => {
      const b = v.net.L[0].b[j];
      if (Math.abs(w[1]) > 1e-9) g += P.line("hl" + j, -0.5, (-b - w[0] * -0.5) / w[1], 1.5, (-b - w[0] * 1.5) / w[1], "ml-mark k");
    });
    g += v.D.X.map((x, i) => P.dot("p" + i, x[0], x[1], "ml-pt " + ML_CL[v.D.y[i]], 4.5)).join("");
    return mlStage([[P.svg(g, "XOR and the network's regions") + mlLegend([["a", "output 0"], ["b", "output 1"]].concat(v.lines ? [["line", "each hidden neuron's line"]] : [])), 1.1], [mlNetDiagram(v.net, v.vals, { W: 300, H: 240 }), 0.9]]);
  }
};
ML_SIMS["backpropagation"] = {
  title: "Blame flows backwards",
  engine: "maths",
  controls: [{ k: "y", type: "seg", label: "The right answer", opts: [["1", "1"], ["0", "0"]], def: "1" }, { k: "lr", type: "seg", label: "Learning rate", opts: [["0.5", "0.5"], ["2", "2"]], def: "0.5" }],
  run(p) {
    const net = ML.mlpInit([2, 2, 1], { act: "sigmoid", seed: 11 }), x = [1, 0.5], y = +p.y, lr = +p.lr, F = ML.mlpForward(net, [x]), G = ML.mlpBackward(net, F, [[y]]), out = F.out[0][0], h = F.cache[1].A[0], steps = [];
    const loss = ML.mlpLoss(net, F.out, [[y]]), L1 = net.L[0], L2 = net.L[1];
    steps.push({ note: `A tiny network: 2 inputs, 2 hidden sigmoid neurons, 1 output. Input (1, 0.5); the right answer is ${y}.`, view: { net, vals: null } });
    steps.push({
      note: `Forward pass: hidden values ${h.map((v) => mlNum(v, 3)).join(" and ")}, output <b>${mlNum(out, 3)}</b>. Log loss ${mlNum(loss, 3)}.`,
      view: { net, vals: [x, h, [out]] },
      calc: L1.W.map((w, j) => `h${j + 1} = σ(${mlNum(w[0], 3)}·1 + ${mlNum(w[1], 3)}·0.5 + 0) = ${mlNum(h[j], 4)}`).concat([`out = σ(${mlNum(L2.W[0][0], 3)}·${mlNum(h[0], 3)} + ${mlNum(L2.W[0][1], 3)}·${mlNum(h[1], 3)}) = ${mlNum(out, 4)}`])
    });
    steps.push({
      note: `Backward, step 1: the output's blame is (output − answer) = <b>${mlNum(out - y, 3)}</b>. Each output weight's gradient is that blame × the value feeding it.`,
      why: "For a sigmoid output with log loss, the chain rule collapses to this simple difference.",
      view: { net, vals: [x, h, [out]], hot: [1] },
      calc: L2.W[0].map((w, k) => `∂loss/∂w(h${k + 1}→out) = ${mlNum(out - y, 3)} × ${mlNum(h[k], 3)} = ${mlNum(G[1].W[0][k], 4)}`)
    });
    const dh = L2.W[0].map((w, k) => (out - y) * w * h[k] * (1 - h[k]));
    steps.push({
      note: "Step 2: pass the blame back through each output weight and multiply by each hidden neuron's slope, σ(1 − σ). Then gradient = blame × input.",
      why: "This is the chain rule: how much the loss changes with a weight = product of the local slopes along the path.",
      view: { net, vals: [x, h, [out]], hot: [0] },
      calc: dh.map((d, j) => `blame at h${j + 1} = ${mlNum(out - y, 3)} × ${mlNum(L2.W[0][j], 3)} × ${mlNum(h[j] * (1 - h[j]), 3)} = ${mlNum(d, 4)}`).concat(G[0].W.flatMap((w, j) => w.map((g, k) => `∂loss/∂w(x${k + 1}→h${j + 1}) = ${mlNum(g, 4)}`)))
    });
    const n2 = ML.deepClone(net);
    ML.optimiser("sgd", lr).step(ML.mlpParams(n2, G));
    const out2 = ML.mlpPredict(n2, [x])[0][0], loss2 = ML.mlpLoss(n2, [[out2]], [[y]]);
    steps.push({
      note: `Update every weight: w ← w − ${p.lr} × gradient. Run the same input again: output ${mlNum(out, 3)} → <b>${mlNum(out2, 3)}</b>, loss ${mlNum(loss, 3)} → ${mlNum(loss2, 3)}.`,
      why: loss2 < loss ? "One step of gradient descent moved the answer towards the target. Training repeats this millions of times." : "Too big a step overshot: the loss went up.",
      view: { net: n2, vals: [x, ML.mlpForward(n2, [x]).cache[1].A[0], [out2]] },
      metrics: [["Output", `${mlNum(out, 3)} → ${mlNum(out2, 3)}`], ["Loss", `${mlNum(loss, 3)} → ${mlNum(loss2, 3)}`, loss2 < loss ? "ok" : "bad"]],
      deep: "Learners Room checks these gradients against finite differences: nudge one weight by a millionth and measure the loss change. Libraries like PyTorch compute the same chain rule automatically (autograd) for any network."
    });
    return { steps };
  },
  draw(v) {
    return mlStage([[mlNetDiagram(v.net, v.vals, { W: 520, H: 300, hot: v.hot }) + mlLegend([["wpos", "positive weight"], ["wneg", "negative weight"]]), 1]]);
  }
};
ML_SIMS["training-a-network"] = {
  title: "Watch the boundary bend into shape",
  engine: "train",
  controls: [{ k: "h", type: "seg", label: "Neurons per hidden layer", opts: [["2", "2"], ["8", "8"], ["32", "32"]], def: "8" }, { k: "data", type: "seg", label: "Data", opts: [["moons", "Moons"], ["rings", "Rings"]], def: "moons" }],
  run(p) {
    p = Object.assign({}, p, { h: +p.h });
    const D = p.data === "rings" ? ML.rings(60, 3) : ML.moons(60, 0.2, 3), T = p.data === "rings" ? ML.rings(100, 33) : ML.moons(100, 0.2, 33), box = p.data === "rings" ? [-3.4, 3.4, -3.4, 3.4] : [-1.6, 2.6, -1.2, 1.7];
    const R = mlNNMemo(`tr${p.h}${p.data}`, () => ML.mlpTrain(ML.mlpInit([2, p.h, p.h, 1], { act: "tanh", seed: 4 }), D.X, D.y.map((v) => [v]), { opt: "adam", lr: 0.02, epochs: 400, snaps: [0, 20, 80, 400] })), steps = [];
    [0, 20, 80, 400].forEach((e, i) => {
      const net = R.snaps[e], tr = mlNetAcc(net, D.X, D.y), te2 = mlNetAcc(net, T.X, T.y);
      steps.push({
        note: i === 0 ? `A network with two hidden layers of ${p.h} tanh neurons, random weights. Its map is a guess.` : `Epoch ${e}: loss ${mlNum(R.hist[e].loss, 3)}, training accuracy ${mlPctS(tr, 0)}, new points ${mlPctS(te2, 0)}.`,
        why: i === 1 ? "Each epoch: forward pass on every point, backpropagation, then one Adam step for every weight." : void 0,
        view: { D, net, box, e, hist: R.hist },
        metrics: [["Epoch", e], ["Loss", mlNum(R.hist[e].loss, 3)], ["New points", mlPctS(te2, 0), te2 >= 0.9 ? "ok" : ""]]
      });
    });
    const last = R.snaps[400], te = mlNetAcc(last, T.X, T.y);
    steps.push({
      note: `After 400 epochs the network scores <b>${mlPctS(te, 0)}</b> on 200 new points.`,
      why: p.h === 2 ? "Two neurons per layer is too few bends for this shape." : p.h === 32 ? "Many neurons fit fine detail; watch for islands that chase noise." : "Enough neurons to follow the shape without chasing noise.",
      view: { D, net: last, box, e: 400, hist: R.hist, T },
      calc: last.L.map((L, l) => `layer ${l + 1}: ${L.W[0].length} × ${L.W.length} weights + ${L.b.length} ${L.b.length === 1 ? "bias" : "biases"} = ${L.W[0].length * L.W.length + L.b.length}`),
      metrics: [["New points", mlPctS(te, 0), te >= 0.9 ? "ok" : "bad"], ["Parameters", ML.mlpParams(last, last.L.map((L) => ({ W: L.W, b: L.b, g: L.g, be: L.be }))).reduce((s, r) => s + r[1].length, 0)]],
      deep: "Same recipe as every deep network: define layers, pick a loss, repeat forward, backward, update. Real networks run on GPUs because these are big matrix multiplications."
    });
    return { steps };
  },
  draw(v) {
    const [a, b, c, d] = v.box, P = mlPlot({ W: 400, H: 360, x: [a, b], y: [c, d], clip: true });
    let g = P.axes({ nx: 4, ny: 4, xl: "x₁", yl: "x₂" }) + mlNetMap(P, v.net, 32);
    g += v.D.X.map((x, i) => P.dot("p" + i, x[0], x[1], "ml-pt " + ML_CL[v.D.y[i]], 4.5)).join("") + (v.T ? v.T.X.map((x, i) => P.dot("t" + i, x[0], x[1], "ml-pt t " + ML_CL[v.T.y[i]], 2.5)).join("") : "");
    const C = mlPlot({ W: 300, H: 360, x: [0, 400], y: [0, Math.max(...v.hist.map((h) => h.loss)) * 1.05], pad: [18, 14, 40, 44] });
    const shown = v.hist.slice(0, v.e + 1);
    const c2 = C.axes({ nx: 4, ny: 4, xl: "epoch", yl: "loss" }) + `<path class="ml-curve a" d="M${shown.map((h) => C.X(h.epoch).toFixed(1) + " " + C.Y(h.loss).toFixed(1)).join("L")}"/>` + C.dot("now", v.e, v.hist[v.e].loss, "ml-pt q", 6);
    return mlStage([[P.svg(g, "The network's map") + mlLegend([["a", "class 0"], ["b", "class 1"]]), 1.3], [C.svg(c2, "Training loss"), 0.9]]);
  }
};
var ML_RAVINE = { f: (x, y) => 0.05 * x * x + 2 * y * y, g: (x, y) => [0.1 * x, 4 * y] };
ML_SIMS["optimizers"] = {
  title: "Three ways down the same valley",
  engine: "maths",
  controls: [{ k: "lr", type: "seg", label: "Learning rate", opts: [["0.05", "0.05"], ["0.2", "0.2"], ["0.45", "0.45"]], def: "0.2" }],
  run(p) {
    const lr = +p.lr, start = [-9, 1.4], kinds = [["sgd", "SGD"], ["momentum", "Momentum"], ["adam", "Adam"]];
    const paths = kinds.map(([k]) => {
      const o = ML.optimiser(k, k === "adam" ? lr * 2 : lr), w = start.slice(), path = [w.slice()];
      for (let t = 0; t < 60; t++) {
        o.step([["w", w, ML_RAVINE.g(w[0], w[1])]]);
        path.push(w.slice());
      }
      return path;
    });
    const loss = (path, t) => ML_RAVINE.f(...path[Math.min(t, path.length - 1)]), steps = [];
    steps.push({ note: "A valley that is steep across and almost flat along: like many real loss surfaces. Three optimisers start at the same point and use the same gradients.", view: { paths, t: 0 } });
    [5, 20, 60].forEach((t) => steps.push({
      note: `After ${t} steps: loss ${kinds.map(([, n], i) => `${n} ${mlNum(loss(paths[i], t), 3)}`).join(", ")}.`,
      view: { paths, t },
      metrics: kinds.map(([, n], i) => [n, mlNum(loss(paths[i], t), 3)]),
      why: t === 5 ? "Plain SGD steps straight down the steepest slope, so it zig-zags across the valley and crawls along it." : t === 20 ? "Momentum keeps a running sum of past gradients: the zig-zags cancel and the along-valley steps add up." : "Adam scales each direction by its own recent gradient size, so the flat direction gets bigger steps."
    }));
    const best = kinds[[0, 1, 2].reduce((b, i) => loss(paths[i], 60) < loss(paths[b], 60) ? i : b, 0)][1];
    steps.push({
      note: `After 60 steps the lowest loss belongs to <b>${best}</b>.`,
      why: lr >= 0.45 ? "At this rate SGD is close to bouncing out of the steep direction (stable only below 0.5 here)." : "Change the learning rate: SGD and momentum are sensitive to it; Adam much less.",
      view: { paths, t: 60 },
      calc: kinds.map(([, n], i) => `${n}: (${paths[i][60].map((v) => mlNum(v, 3)).join(", ")}), loss ${mlNum(loss(paths[i], 60), 4)}`),
      deep: "The update rules are PyTorch's documented ones: SGD w −= lr·g; momentum v = 0.9v + g, w −= lr·v; Adam with β₁ = 0.9, β₂ = 0.999 and bias correction (Adam here uses twice the learning rate, a common starting point). Learners Room tests them against a NumPy replay."
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 640, H: 340, x: [-10, 2], y: [-1.8, 1.8], clip: true });
    let g = P.axes({ nx: 6, ny: 4, xl: "w₁", yl: "w₂" });
    [0.05, 0.3, 1, 2.5, 5].forEach((c, i) => {
      const a = Math.sqrt(c / 0.05), b = Math.sqrt(c / 2);
      g += `<ellipse class="ml-ell" cx="${P.X(0).toFixed(1)}" cy="${P.Y(0).toFixed(1)}" rx="${(P.X(a) - P.X(0)).toFixed(1)}" ry="${(P.Y(0) - P.Y(b)).toFixed(1)}"/>`;
      void i;
    });
    ["a", "b", "c"].forEach((c, k) => {
      const pts = v.paths[k].slice(0, v.t + 1);
      if (pts.length > 1) g += `<path class="ml-curve ${c}" d="M${pts.map((q2) => P.X(q2[0]).toFixed(1) + " " + P.Y(q2[1]).toFixed(1)).join("L")}"/>`;
      const q = pts[pts.length - 1];
      g += P.dot("o" + k, q[0], q[1], "ml-pt " + c, 6);
    });
    g += P.dot("min", 0, 0, "ml-star", 7);
    return mlStage([[P.svg(g, "Three optimisers on one loss surface") + mlLegend([["line a", "SGD"], ["line b", "Momentum"], ["line c", "Adam"]]), 1]]);
  }
};
var ML_DEEP_X = (() => {
  const r = ML.rng(31);
  return Array.from({ length: 200 }, () => Array.from({ length: 20 }, () => ML.gauss(r)));
})();
ML_SIMS["weight-initialisation"] = {
  title: "Start the weights the right size",
  engine: "maths",
  controls: [{ k: "init", type: "seg", label: "Starting weights", opts: [["small", "Too small (0.01)"], ["xavier", "Xavier (1/√n)"], ["large", "Too large (1.5)"]], def: "xavier" }],
  run(p) {
    const net = ML.mlpInit([20, 20, 20, 20, 20, 20, 20, 20, 1], { act: "tanh", init: p.init, seed: 6 }), F = ML.mlpForward(net, ML_DEEP_X), Y = ML_DEEP_X.map((_, i) => [i % 2]);
    const spread = F.cache.slice(1).map((c) => ML.std(c.A.flat())), norms = ML.layerGradNorms(net, ML_DEEP_X, Y), steps = [];
    steps.push({ note: "A deep network: 8 layers of 20 tanh neurons. Send 200 random inputs through it and measure how spread out each layer's values are.", view: { net, spread, norms, show: 0 } });
    steps.push({
      note: `Spread of the values, layer 1 to 7: ${spread.map((s) => mlNum(s, 3)).join(", ")}.`,
      why: p.init === "small" ? "Tiny weights shrink the signal at every layer: by the last layers it is almost 0 and every input looks the same." : p.init === "large" ? "Big weights push almost every tanh to −1 or +1: the neurons act like switches stuck on or off." : "Xavier's 1/√n keeps the signal alive: it shrinks slowly from layer to layer instead of collapsing or saturating.",
      view: { net, spread, norms, show: 1 },
      calc: spread.map((s, i) => `layer ${i + 1}: spread ${mlNum(s, 4)}`)
    });
    steps.push({
      note: `Now backwards: the size of the gradient reaching layer 1 is ${mlNum(norms[0], 3)}; at layer 8 it is ${mlNum(norms[7], 3)}.`,
      why: norms[0] < norms[7] / 100 || norms[0] < 1e-6 ? "The gradient vanishes: the first layers get almost no learning signal." : norms[0] > 10 * norms[7] ? "The gradient explodes: it grows at every layer on the way back, so the first layers would take wild steps." : "Gradients reach every layer at a similar, usable size.",
      view: { net, spread, norms, show: 2 },
      calc: norms.map((g, i) => `layer ${i + 1}: gradient size ${mlNum(g, 4)}`),
      metrics: [["Gradient at layer 1", mlNum(norms[0], 3), norms[0] < 1e-4 || norms[0] > 10 * norms[7] ? "bad" : "ok"], ["At layer 8", mlNum(norms[7], 3)]],
      deep: "Xavier (Glorot) initialisation suits tanh and sigmoid; He initialisation, √(2/n), suits ReLU. Batch normalisation and residual connections (skip paths) are the other two big fixes for very deep networks."
    });
    return { steps };
  },
  draw(v) {
    const n = v.spread.length, P = mlPlot({ W: 320, H: 300, x: [0.4, n + 0.6], y: [0, 1.1], pad: [18, 10, 40, 44] });
    let g = P.axes({ nox: true, ny: 4, yl: "spread of values" });
    if (v.show >= 1) v.spread.forEach((s, i) => g += `<rect data-k="s${i}" class="ml-bar on a" x="${(P.X(i + 1) - 13).toFixed(1)}" y="${P.Y(Math.min(1.1, s)).toFixed(1)}" width="26" height="${(P.Y(0) - P.Y(Math.min(1.1, s))).toFixed(1)}"/><text class="ml-tick" x="${P.X(i + 1).toFixed(1)}" y="${P.b + 16}" text-anchor="middle">${i + 1}</text>`);
    const lg = v.norms.map((x) => Math.log10(Math.max(x, 1e-12))), Q = mlPlot({ W: 320, H: 300, x: [0.4, v.norms.length + 0.6], y: [Math.min(-6, ...lg) - 0.2, Math.max(1, ...lg) + 0.2], pad: [18, 10, 40, 44] });
    let q = Q.axes({ nox: true, ny: 4, yl: "gradient size (log₁₀)" });
    if (v.show >= 2) lg.forEach((x, i) => q += `<rect data-k="g${i}" class="ml-bar on b" x="${(Q.X(i + 1) - 13).toFixed(1)}" y="${Math.min(Q.Y(x), Q.Y(Q.y0)).toFixed(1)}" width="26" height="${Math.abs(Q.Y(Q.y0) - Q.Y(x)).toFixed(1)}"/><text class="ml-tick" x="${Q.X(i + 1).toFixed(1)}" y="${Q.b + 16}" text-anchor="middle">${i + 1}</text>`);
    return mlStage([[P.svg(g, "How spread out each layer is"), 1], [Q.svg(q, "Gradient reaching each layer"), 1]]);
  }
};
ML_SIMS["dropout"] = {
  title: "Switch neurons off at random to stop memorising",
  engine: "train",
  controls: [{ k: "drop", type: "seg", label: "Share of hidden neurons dropped each step", opts: [["0", "None"], ["0.3", "30%"], ["0.5", "50%"]], def: "0.3" }],
  run(p) {
    const drop = +p.drop, D = ML.moons(20, 0.35, 12), T = ML.moons(150, 0.35, 13), steps = [];
    const R = mlNNMemo("dr" + p.drop, () => ML.mlpTrain(ML.mlpInit([2, 32, 32, 1], { act: "relu", seed: 9 }), D.X, D.y.map((v) => [v]), { opt: "adam", lr: 0.01, epochs: 300, drop, snaps: [300] }));
    const base = drop ? mlNNMemo("dr0", () => ML.mlpTrain(ML.mlpInit([2, 32, 32, 1], { act: "relu", seed: 9 }), D.X, D.y.map((v) => [v]), { opt: "adam", lr: 0.01, epochs: 300, drop: 0, snaps: [300] })) : R;
    const tr = mlNetAcc(R.net, D.X, D.y), te = mlNetAcc(R.net, T.X, T.y), bte = mlNetAcc(base.net, T.X, T.y), btr = mlNetAcc(base.net, D.X, D.y);
    steps.push({ note: `Only 40 noisy training points and a big network: two layers of 32 ReLU neurons (1,185 weights and biases). Easy to memorise.`, view: { D, net: null }, calc: ["layer 1: 2 × 32 + 32 = 96", "layer 2: 32 × 32 + 32 = 1,056", "output: 32 + 1 = 33", "total: 96 + 1,056 + 33 = 1,185"] });
    steps.push({
      note: drop ? `During each training step, ${mlPctS(drop, 0)} of hidden neurons are switched off at random; the survivors are scaled up to keep the total the same.` : "No dropout: every neuron takes part in every training step.",
      why: "A neuron cannot rely on a particular partner being there, so the network learns several redundant ways to the answer instead of one fragile one.",
      view: { D, net: null, mask: drop },
      calc: drop ? [`keep each neuron with probability 1 − ${drop} = ${mlNum(1 - drop, 2)}`, `scale the survivors by 1 / ${mlNum(1 - drop, 2)} = ${mlNum(1 / (1 - drop), 3)}`, `expected output: ${mlNum(1 - drop, 2)} × ${mlNum(1 / (1 - drop), 3)} × value = value`] : void 0
    });
    steps.push({ note: `Trained for 300 epochs: training accuracy ${mlPctS(tr, 0)}, new points <b>${mlPctS(te, 0)}</b>.`, view: { D, net: R.net, T }, metrics: [["Training accuracy", mlPctS(tr, 0)], ["New points", mlPctS(te, 0)]] });
    steps.push({
      note: drop ? `Without dropout the same network scores ${mlPctS(btr, 0)} on training points and ${mlPctS(bte, 0)} on new ones; with it, ${mlPctS(te, 0)}.` : `Training ${mlPctS(tr, 0)}, new points ${mlPctS(te, 0)}: the boundary bends around single noisy points.`,
      why: drop && te > bte ? "Dropout smoothed the boundary, so it generalises better." : drop && te <= bte ? "Here dropout did not help on new points: on this small dataset its effect is within the noise." : "Compare with dropout switched on.",
      view: { D, net: R.net, T },
      metrics: [["With this setting", mlPctS(te, 0), te >= bte ? "ok" : ""], ["No dropout", mlPctS(bte, 0)]],
      deep: "At prediction time dropout is off and every neuron is used. It is common in fully connected layers (rates 0.1 to 0.5); convolutional and transformer models use it more lightly, alongside weight decay and data augmentation."
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 400, H: 340, x: [-1.6, 2.6], y: [-1.4, 1.9], clip: true });
    let g = P.axes({ nx: 4, ny: 4, xl: "x₁", yl: "x₂" }) + (v.net ? mlNetMap(P, v.net, 32) : "");
    if (v.T) g += v.T.X.map((x, i) => P.dot("t" + i, x[0], x[1], "ml-pt t " + ML_CL[v.T.y[i]], 2.5)).join("");
    g += v.D.X.map((x, i) => P.dot("p" + i, x[0], x[1], "ml-pt " + ML_CL[v.D.y[i]], 5.5)).join("");
    const r = ML.rng(5), cols = 6, rows = 8;
    let s = `<svg class="ml-svg" viewBox="0 0 220 260" role="img" aria-label="Hidden neurons, some switched off">`;
    for (let l = 0; l < 2; l++) for (let i = 0; i < rows; i++) for (let j = 0; j < cols / 2; j++) {
      const off = v.mask && r() < v.mask;
      s += `<circle class="ml-neuron${off ? " off" : " on"}" cx="${30 + l * 110 + j * 28}" cy="${24 + i * 28}" r="10" style="--v:.5"/>`;
    }
    s += `<text class="ml-tick" x="58" y="252" text-anchor="middle">layer 1</text><text class="ml-tick" x="168" y="252" text-anchor="middle">layer 2</text></svg>`;
    return mlStage([[P.svg(g, "Training points (filled) and new points (rings)"), 1.3], [s + mlLegend([["non", "active"], ["noff", "dropped this step"]]), 0.7]]);
  }
};
ML_SIMS["batch-normalisation"] = {
  title: "Re-centre every layer, every batch",
  engine: "train",
  controls: [{ k: "lr", type: "seg", label: "Learning rate", opts: [["0.003", "0.003"], ["0.03", "0.03"]], def: "0.003" }],
  run(p) {
    const D = ML.rings(60, 5), Y = D.y.map((v) => [v]), lr = +p.lr, sizes = [2, 16, 16, 16, 16, 1];
    const run = (bn) => mlNNMemo(`bn${bn}${p.lr}`, () => ML.mlpTrain(ML.mlpInit(sizes, { act: "sigmoid", seed: 21, bn }), D.X, Y, { opt: "adam", lr, epochs: 100, batch: 30, seed: 3, snaps: [100] }));
    const A = run(false), B = run(true), acc = (R) => mlNetAcc(R.net, D.X, D.y), steps = [];
    const net0 = ML.mlpInit(sizes, { act: "sigmoid", seed: 21, bn: true }), F = ML.mlpForward(net0, D.X.slice(0, 30), { train: true }), c = F.cache[1], j = 0;
    steps.push({ note: "A deep network (4 sigmoid layers of 16) learning the rings. Deep sigmoid stacks are slow to train: each layer's inputs keep shifting as the layers below change.", view: { D, hist: [A.hist], t: 0 } });
    steps.push({
      note: `Batch normalisation: for each neuron, over the 30 examples in the batch, subtract the mean (${mlNum(c.bnc.mu[j], 3)}) and divide by the spread (${mlNum(Math.sqrt(c.bnc.va[j]), 3)}). Then scale and shift by two learned numbers, γ and β.`,
      why: "Every layer now receives inputs centred near 0 with spread 1, where the sigmoid is steep, whatever the layers below are doing.",
      view: { D, z: c.Z.map((z) => z[j]), zh: c.bnc.Zh.map((z) => z[j]), t: 0 },
      calc: [`neuron 1 of layer 2, batch mean = ${mlNum(c.bnc.mu[j], 4)}`, `spread = √(${mlNum(c.bnc.va[j], 4)} + 0.00001) = ${mlNum(Math.sqrt(c.bnc.va[j] + 1e-5), 4)}`, "normalised value = (z − mean) ÷ spread, then γ·value + β"]
    });
    steps.push({
      note: `Both versions trained for 100 epochs with batches of 30 at learning rate ${p.lr}. Final loss without batch norm ${mlNum(A.hist[100].loss, 3)}, with it <b>${mlNum(B.hist[100].loss, 3)}</b>.`,
      why: B.hist[100].loss < A.hist[100].loss ? "Batch norm made the deep stack train faster at the same learning rate." : "Here batch norm did not train faster: at this learning rate both reach a similar loss.",
      view: { D, hist: [A.hist, B.hist], t: 100 },
      metrics: [["Without", mlNum(A.hist[100].loss, 3)], ["With batch norm", mlNum(B.hist[100].loss, 3), B.hist[100].loss < A.hist[100].loss ? "ok" : ""]]
    });
    steps.push({
      note: `Training accuracy: ${mlPctS(acc(A), 0)} without, ${mlPctS(acc(B), 0)} with batch norm.`,
      view: { D, hist: [A.hist, B.hist], t: 100, nets: [A.net, B.net] },
      deep: "At prediction time the layer uses running averages of the mean and spread collected during training, not the batch's. Transformers use layer normalisation instead (normalise across the neurons of one example), which does not depend on the batch."
    });
    return { steps };
  },
  draw(v) {
    if (v.z) {
      const lo = Math.min(...v.z, ...v.zh) - 0.2, hi = Math.max(...v.z, ...v.zh) + 0.2, P = mlPlot({ W: 600, H: 240, x: [lo, hi], y: [-0.6, 2.4], pad: [14, 14, 34, 110] });
      let g = P.axes({ nx: 6, noy: true, xl: "value of one neuron, 30 examples" });
      g += P.text("l1", lo, 1.7, "before", "ml-lab", "end") + P.text("l2", lo, 0.2, "after", "ml-lab b", "end");
      v.z.forEach((z, i) => g += P.dot("z" + i, z, 1.6 + i * 7 % 5 * 0.08, "ml-pt a", 4.5) + P.dot("h" + i, v.zh[i], 0.1 + i * 7 % 5 * 0.08, "ml-pt b", 4.5));
      g += P.line("zero", 0, -0.6, 0, 2.4, "ml-mark k");
      return mlStage([[P.svg(g, "One neuron's values in a batch, before and after normalising"), 1]]);
    }
    const top = Math.max(...v.hist.flatMap((h) => h.map((q) => q.loss))), C = mlPlot({ W: 420, H: 320, x: [0, 100], y: [0, top * 1.05], pad: [18, 14, 40, 44] });
    let c = C.axes({ nx: 5, ny: 4, xl: "epoch", yl: "loss" });
    v.hist.forEach((h, k) => c += `<path data-k="h${k}" class="ml-curve ${k ? "c" : "a"}" d="M${h.slice(0, v.t + 1).map((q) => C.X(q.epoch).toFixed(1) + " " + C.Y(q.loss).toFixed(1)).join("L")}"/>`);
    const panels = [[C.svg(c, "Training loss") + mlLegend([["line a", "without batch norm"]].concat(v.hist.length > 1 ? [["line c", "with batch norm"]] : [])), 1]];
    if (v.nets) {
      const P = mlPlot({ W: 300, H: 300, x: [-3.4, 3.4], y: [-3.4, 3.4], clip: true });
      let g = P.axes({ nx: 4, ny: 4 }) + mlNetMap(P, v.nets[1], 26) + v.D.X.map((x, i) => P.dot("p" + i, x[0], x[1], "ml-pt " + ML_CL[v.D.y[i]], 3.5)).join("");
      panels.push([P.svg(g, "The batch-norm network's map"), 0.8]);
    }
    return mlStage(panels);
  }
};

// src/js/52-ml-8b-deep.js
var ML_HOUSE = (() => {
  const g = Array.from({ length: 12 }, () => new Array(12).fill(0));
  for (let i = 0; i < 5; i++) for (let j = 5 - i; j <= 6 + i; j++) g[1 + i][j] = 1;
  for (let i = 6; i < 11; i++) for (let j = 2; j < 10; j++) g[i][j] = 1;
  for (let i = 8; i < 11; i++) for (let j = 4; j < 6; j++) g[i][j] = 0;
  for (let i = 7; i < 9; i++) for (let j = 7; j < 9; j++) g[i][j] = 0;
  return g;
})();
var ML_KERNELS = { vertical: [[1, 0, -1], [1, 0, -1], [1, 0, -1]], horizontal: [[1, 1, 1], [0, 0, 0], [-1, -1, -1]], blur: [[1, 1, 1], [1, 1, 1], [1, 1, 1]].map((r) => r.map((v) => +(v / 9).toFixed(4))), sharpen: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]] };
function mlGrid(G, o = {}) {
  const cs = o.cs || 20, H = G.length, W = G[0].length, lo = o.lo != null ? o.lo : Math.min(...G.flat()), hi = o.hi != null ? o.hi : Math.max(...G.flat()), k = o.k || "g";
  const top = o.title ? 22 : 0;
  let s = `<svg class="ml-svg ml-gridsvg" width="${Math.max(W * cs + 2, o.title ? 7.5 * o.title.length : 0)}" viewBox="0 ${-top} ${Math.max(W * cs + 2, o.title ? 7.5 * o.title.length : 0)} ${H * cs + 2 + top}" role="img" aria-label="${mlE(o.label || o.title || "A grid of numbers")}">` + (o.title ? `<text class="ml-tick" x="1" y="-8">${mlE(o.title)}</text>` : "");
  G.forEach((row, i) => row.forEach((v, j) => {
    const t = v == null ? 0 : hi > lo ? (v - lo) / (hi - lo) : 0, neg = o.signed && v < 0;
    s += `<rect class="ml-px${v == null ? " none" : neg ? " neg" : ""}" x="${1 + j * cs}" y="${1 + i * cs}" width="${cs - 1}" height="${cs - 1}" style="--t:${(o.signed ? Math.abs(v) / Math.max(Math.abs(lo), Math.abs(hi), 1e-9) : t).toFixed(3)}"/>`;
    if (o.nums && v != null) s += `<text class="ml-px-t" x="${1 + j * cs + cs / 2}" y="${1 + i * cs + cs / 2 + 4}" text-anchor="middle">${mlNum(Math.abs(v) < 0.05 ? 0 : v, 1)}</text>`;
  }));
  if (o.lit) s += `<rect data-k="${k}-win" class="ml-win" x="${1 + o.lit[1] * cs}" y="${1 + o.lit[0] * cs}" width="${o.lit[3] * cs - 1}" height="${o.lit[2] * cs - 1}"/>`;
  return s + "</svg>";
}
ML_SIMS["convolution"] = {
  title: "Slide a small window over the picture",
  engine: "maths",
  controls: [{ k: "kernel", type: "seg", label: "Filter", opts: [["vertical", "Vertical edges"], ["horizontal", "Horizontal edges"], ["blur", "Blur"], ["sharpen", "Sharpen"]], def: "vertical" }],
  run(p) {
    const K = ML_KERNELS[p.kernel], O = ML.conv2d(ML_HOUSE, K), oh = O.length, steps = [], part = (r) => O.map((row, i) => row.map((v2, j) => i * row.length + j < r ? v2 : null));
    const at = [3, 1], win = ML_HOUSE.slice(at[0], at[0] + 3).map((r) => r.slice(at[1], at[1] + 3)), v = O[at[0]][at[1]];
    steps.push({ note: "A 12 × 12 picture of a house: 1 where there is ink, 0 where there is not. And a 3 × 3 filter: nine numbers.", view: { K, O: part(0), name: p.kernel } });
    steps.push({
      note: `Place the filter on a 3 × 3 patch, multiply the nine pairs and add them up: <b>${mlNum(v, 2)}</b>. That is one output pixel.`,
      why: "This is a dot product between the filter and the patch: large when the patch looks like the filter.",
      view: { K, O: part(at[0] * oh + at[1] + 1), lit: [at[0], at[1], 3, 3], name: p.kernel },
      calc: [`patch: ${win.map((r) => r.join(" ")).join(" | ")}`, `sum of patch × filter = ${mlNum(v, 3)}`]
    });
    [Math.round(oh * oh / 3), oh * oh].forEach((r, i) => steps.push({
      note: i ? `Every position done: a ${oh} × ${oh} feature map. Values run from ${mlNum(Math.min(...O.flat()), 2)} to ${mlNum(Math.max(...O.flat()), 2)}.` : "Slide one pixel at a time, left to right, top to bottom.",
      view: { K, O: part(r), lit: i ? null : [Math.floor((r - 1) / oh), (r - 1) % oh, 3, 3], name: p.kernel },
      why: i ? p.kernel === "vertical" ? "Bright and dark stripes mark the left and right sides of walls, door and window: vertical edges." : p.kernel === "horizontal" ? "The map lights up along the roof's steps, the floor and the window's top and bottom: horizontal edges." : p.kernel === "blur" ? "Each pixel becomes the average of its neighbourhood: edges soften." : "Each pixel minus its neighbours: edges get stronger." : void 0
    }));
    const pool = ML.maxPool(O.map((r) => r.map((x) => Math.max(0, x))), 2).out;
    const lit = pool.flat().filter((x) => x > 1e-9).length;
    steps.push({
      note: `Finally keep only positives (ReLU) and take the largest value in each 2 × 2 block (max pooling): ${oh} × ${oh} becomes ${pool.length} × ${pool.length}. The feature shows up in ${lit} of the ${pool.length * pool.length} blocks.`,
      why: 'Pooling keeps "is the feature here, roughly?" and throws away the exact position, so small shifts of the picture do not matter.',
      view: { K, O, pool, name: p.kernel },
      deep: "The same 9 numbers are reused at every position (weight sharing), so a convolution layer has very few parameters and finds a pattern wherever it appears. Here the filters are made by hand; in a CNN they are learned (next lesson)."
    });
    return { steps };
  },
  draw(v) {
    const lo = Math.min(...v.K.flat()), hi = Math.max(...v.K.flat());
    const panels = [[mlGrid(ML_HOUSE, { cs: 22, lit: v.lit ? [v.lit[0], v.lit[1], 3, 3] : null, k: "img", title: "The picture" }), 1.1], [mlGrid(v.K, { cs: 34, nums: true, signed: lo < 0, lo, hi, title: "The filter" }), 0.5]];
    const flat = v.O.flat().filter((x) => x != null), all = ML.conv2d(ML_HOUSE, v.K).flat();
    panels.push([mlGrid(v.pool || v.O, { cs: v.pool ? 44 : 22, signed: true, lo: Math.min(...all), hi: Math.max(...all), lit: !v.pool && v.lit ? [v.lit[0], v.lit[1], 1, 1] : null, k: "out", title: v.pool ? "After ReLU and pooling" : "The feature map" }), 1]);
    void flat;
    return mlStage(panels) + mlLegend([["px", "ink / strong positive"], ["px neg", "strong negative"]]);
  }
};
function mlBars(n, seed) {
  const r = ML.rng(seed), imgs = [], ys = [];
  for (let s = 0; s < n; s++) {
    const vert = s % 2, g = Array.from({ length: 6 }, () => Array.from({ length: 6 }, () => +(0.25 * r()).toFixed(3))), at = 1 + Math.floor(r() * 4), len = 3 + Math.floor(r() * 2), st = Math.floor(r() * (7 - len));
    for (let k = st; k < st + len; k++) {
      if (vert) g[k][at] = +(0.8 + 0.2 * r()).toFixed(3);
      else g[at][k] = +(0.8 + 0.2 * r()).toFixed(3);
    }
    imgs.push(g);
    ys.push(vert);
  }
  return { imgs, ys };
}
var ML_BARS = mlBars(40, 3);
var ML_BARS_T = mlBars(120, 4);
ML_SIMS["convolutional-networks"] = {
  title: "Filters that learn what to look for",
  engine: "train",
  controls: [{ k: "K", type: "seg", label: "Filters", opts: [["1", "1"], ["2", "2"], ["4", "4"]], def: "2" }],
  run(p) {
    p = Object.assign({}, p, { K: +p.K });
    const R = mlNNMemo("cnn" + p.K, () => ML.cnnTrain(ML.cnnInit(p.K, 5), ML_BARS.imgs, ML_BARS.ys, 150, 0.05, [0, 15, 150])), acc = (net, S) => ML.mean(S.imgs.map((g, i) => +(ML.cnnForward(net, g).p >= 0.5 === (S.ys[i] === 1)))), steps = [];
    steps.push({ note: "40 tiny 6 × 6 pictures with a short bar: vertical (label 1) or horizontal (label 0), at random places, with faint noise.", view: { net: R.snaps[0], show: "data" } });
    steps.push({
      note: `A convolutional network: ${p.K} ${p.K === 1 ? "filter" : "filters"} of 3 × 3, then ReLU, then the maximum over the whole map, then one output neuron. The filters start random.`,
      why: `Max pooling over the whole map asks one question per filter: "did this pattern appear anywhere?" So the bar's position does not matter.`,
      view: { net: R.snaps[0], show: "filters", e: 0 },
      metrics: [["Training accuracy", mlPctS(acc(R.snaps[0], ML_BARS), 0)]]
    });
    [15, 150].forEach((e) => steps.push({
      note: `After ${e} training steps: loss ${mlNum(R.hist[e], 3)}, training accuracy ${mlPctS(acc(R.snaps[e], ML_BARS), 0)}.`,
      view: { net: R.snaps[e], show: "filters", e },
      metrics: [["Steps", e], ["Training accuracy", mlPctS(acc(R.snaps[e], ML_BARS), 0)]],
      why: e === 150 ? "Look at the filters: training shaped them into bar detectors, a column or a row of strong weights." : void 0
    }));
    const te = acc(R.net, ML_BARS_T), ex = ML_BARS_T.imgs[1], F = ML.cnnForward(R.net, ex);
    steps.push({
      note: `On 120 new pictures: <b>${mlPctS(te, 0)}</b> correct. One new picture (a ${ML_BARS_T.ys[1] ? "vertical" : "horizontal"} bar): each filter's strongest response is ${F.feats.map((v) => mlNum(v, 2)).join(", ")}, and the network says vertical with ${mlPctS(F.p, 0)}.`,
      why: p.K === 1 && te >= 0.9 ? 'One filter is enough for this task: it detects one direction, and "no response" means the other. Harder pictures need many more filters.' : te >= 0.9 ? "Each filter reports whether its pattern appeared anywhere; the output neuron weighs those reports." : "Not enough filters or training for this task.",
      view: { net: R.net, show: "maps", ex, F },
      calc: [`z = ${mlNum(R.net.b, 2)} ${F.feats.map((f, k) => `${R.net.w[k] < 0 ? "−" : "+"} ${mlNum(Math.abs(R.net.w[k]), 2)} × ${mlNum(f, 2)}`).join(" ")} = ${mlNum(R.net.b + F.feats.reduce((s, f, k) => s + f * R.net.w[k], 0), 3)}`, `chance vertical = σ(z) = ${mlNum(F.p, 3)}`, `weights: ${p.K} × 9 filter + ${p.K} filter biases + ${p.K} output weights + 1 bias = ${p.K * 10 + p.K + 1}`],
      metrics: [["New pictures", mlPctS(te, 0), te >= 0.9 ? "ok" : "bad"], ["Weights", p.K * 10 + p.K + 1]],
      deep: `The whole network has ${p.K * 10 + p.K + 1} numbers to learn. Real CNNs stack many such layers: early filters find edges, later ones combine them into textures, parts and objects. Gradients flow back through the max to the winning position only.`
    });
    return { steps };
  },
  draw(v) {
    if (v.show === "data") return mlStage([[`<div class="ml-cthumbs">${ML_BARS.imgs.slice(0, 16).map((g, i) => `<div class="ml-cthumb ${ML_BARS.ys[i] ? "b" : "a"}">${mlGrid(g, { cs: 9, lo: 0, hi: 1 })}</div>`).join("")}</div>`, 1, "ml-pane-html"]]) + mlLegend([["a", "horizontal (0)"], ["b", "vertical (1)"]]);
    const big = v.show === "filters", filt = `${big ? "" : '<p class="ml-cthumbs-t">The learned filters</p>'}<div class="ml-cthumbs">${v.net.F.map((f, k) => `<div class="ml-cthumb">${mlGrid(f, { cs: big ? v.net.F.length > 2 ? 40 : 52 : 26, signed: true, nums: true, k: "f" + k, label: "Filter " + (k + 1) })}<span>filter ${k + 1} · weight ${mlNum(v.net.w[k], 2)}</span></div>`).join("")}</div>`;
    if (v.show === "filters") return mlStage([[filt, 1, "ml-pane-html"]]) + mlLegend([["px", "positive weight"], ["px neg", "negative weight"]]);
    const maps = `<p class="ml-cthumbs-t">Each filter's map</p><div class="ml-cthumbs">${v.F.maps.map((m, k) => `<div class="ml-cthumb">${mlGrid(m, { cs: 18, signed: true, lit: [...v.F.where[k], 1, 1], k: "m" + k })}<span>max ${mlNum(v.F.feats[k], 2)}</span></div>`).join("")}</div>`;
    return mlStage([[mlGrid(v.ex, { cs: 26, lo: 0, hi: 1, title: "A new picture" }), 0.6], [filt, 1, "ml-pane-html"], [maps, 1, "ml-pane-html"]]) + `<p class="ml-note-out">Chance it is vertical: <b>${mlPctS(v.F.p, 0)}</b></p>`;
  }
};
function mlSeqs(n, L, seed) {
  const r = ML.rng(seed), seqs = [], ys = [];
  for (let s = 0; s < n; s++) {
    const y = s % 2, xs = [[y ? 1 : -1]];
    for (let t = 1; t < L; t++) xs.push([+(r() * 2 - 1).toFixed(3)]);
    seqs.push(xs);
    ys.push(y);
  }
  return { seqs, ys };
}
var mlSeqAcc = (P, S) => ML.mean(S.seqs.map((xs, i) => +(ML.rnnRun(P, xs).p >= 0.5 === (S.ys[i] === 1))));
var ML_SEQ_STARTS = [1, 2, 3, 4, 5, 6];
var mlSeqInit = (kind, seed) => ML.rnnInit(1, 4, seed, kind, 3);
function mlSeqRun(kind, L) {
  return mlNNMemo(`seq${kind}${L}`, () => {
    const S = mlSeqs(20, L, 7), T = mlSeqs(100, L, 8);
    const runs = ML_SEQ_STARTS.map((seed) => {
      const R = ML.rnnTrain(mlSeqInit(kind, seed), S.seqs, S.ys, 60, 0.1);
      return { P: R.P, te: mlSeqAcc(R.P, T) };
    });
    const ok = runs.filter((r) => r.te >= 0.9).length;
    return { S, T, runs, ok, show: runs[0] };
  });
}
function mlSeqSignal(kind, L) {
  return mlNNMemo(`sig${kind}${L}`, () => {
    const S = mlSeqs(10, L, 9), lg = new Array(L).fill(0);
    let c = 0;
    ML_SEQ_STARTS.forEach((seed) => {
      const P = mlSeqInit(kind, seed);
      S.seqs.forEach((xs, i) => {
        ML.rnnGrad(P, xs, S.ys[i]).norms.forEach((v, t) => lg[t] += Math.log10(v));
        c++;
      });
    });
    return lg.map((v) => Math.pow(10, v / c));
  });
}
function mlSeqView(P, xs) {
  const R = ML.rnnRun(P, xs);
  return { xs: xs.map((x) => x[0]), H: R.steps.map((s) => s.h), F: P.kind === "lstm" ? R.steps.map((s) => s.fg) : null, C: P.kind === "lstm" ? R.steps.map((s) => s.c) : null, p: R.p };
}
function mlSeqDraw(v) {
  const L = v.xs.length, cw = Math.min(30, 560 / L), W = 90 + L * cw, rows = [["input", [v.xs]], ["hidden state", v.H[0].map((_, j) => v.H.map((h) => h[j]))]].concat(v.C ? [["memory cell", v.C[0].map((_, j) => v.C.map((c) => c[j]))], ["forget gate", v.F[0].map((_, j) => v.F.map((f) => f[j]))]] : []);
  let y = 6, s = "";
  rows.forEach(([name, M]) => {
    s += `<text class="ml-tick" x="84" y="${y + 14}" text-anchor="end">${name}</text>`;
    M.forEach((row, i) => {
      row.forEach((val, t) => {
        const show = t < v.upto;
        s += `<rect class="ml-px${val < 0 ? " neg" : ""}${show ? "" : " none"}" x="${90 + t * cw}" y="${y + i * 14}" width="${cw - 1.5}" height="12" style="--t:${Math.min(1, Math.abs(val)).toFixed(3)}"/>`;
      });
    });
    y += M.length * 14 + 12;
  });
  let svg = `<svg class="ml-svg" viewBox="0 0 ${W} ${y + 18}" role="img" aria-label="The sequence and the network's state at each step">${s}<text class="ml-tick" x="90" y="${y + 12}">step 1</text><text class="ml-tick" x="${W - 4}" y="${y + 12}" text-anchor="end">step ${L}</text></svg>`;
  const panels = [[svg, 1.6]];
  if (v.norms) {
    const lg = v.norms.map((x) => Math.log10(Math.max(x, 1e-12))), Q = mlPlot({ W: Math.max(420, W), H: 210, x: [0.5, L + 0.5], y: [Math.floor(Math.min(-2, ...lg, ...(v.norms2 || []).map((x) => Math.log10(Math.max(x, 1e-12))))), 0.3], pad: [16, 10, 36, 44] });
    let q = Q.axes({ nox: true, ny: 3, yl: "size of the learning signal (log₁₀)" });
    const two = !!v.norms2, l2 = two ? v.norms2.map((x) => Math.log10(Math.max(x, 1e-12))) : [], bw = Math.min(14, (Q.X(2) - Q.X(1)) * (two ? 0.36 : 0.5));
    const bar = (k, x, t, cls, off) => `<rect data-k="${k}${t}" class="ml-bar on ${cls}" x="${(Q.X(t + 1) + off).toFixed(1)}" y="${Q.Y(Math.max(x, Q.y0)).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, Q.Y(Q.y0) - Q.Y(Math.max(x, Q.y0))).toFixed(1)}"/>`;
    lg.forEach((x, t) => q += bar("gn", x, t, two ? "c" : "d", two ? -bw : -bw / 2));
    l2.forEach((x, t) => q += bar("gr", x, t, "d", 0));
    q += `<text class="ml-tick" x="${Q.X(1)}" y="${Q.b + 16}" text-anchor="middle">1</text><text class="ml-tick" x="${Q.X(L)}" y="${Q.b + 16}" text-anchor="middle">${L}</text>`;
    panels.push([Q.svg(q, "Learning signal reaching each step") + (v.norms2 ? mlLegend([["c", "LSTM"], ["d", "plain RNN"]]) : ""), 1]);
  }
  return mlStage(panels, "col") + mlLegend([["px", "positive value"], ["px neg", "negative value"]]);
}
var mlTimes = (r) => r >= 100 ? Math.round(r).toLocaleString("en-US") : mlNum(r, r >= 10 ? 0 : 1);
var mlStartList = (X) => X.runs.map((r, i) => `start ${i + 1}: ${mlPctS(r.te, 0)}`);
ML_SIMS["recurrent-networks"] = {
  title: "A loop that carries memory",
  engine: "train",
  controls: [{ k: "L", type: "seg", label: "Sequence length", opts: [["5", "5"], ["10", "10"], ["20", "20"]], def: "20" }],
  run(p) {
    const L = +p.L, X = mlSeqRun("rnn", L), xs = X.T.seqs[1], V = mlSeqView(X.show.P, xs), sig = mlSeqSignal("rnn", L), ratio = sig[L - 1] / sig[0], steps = [];
    steps.push({ note: `Sequences of ${L} numbers. The first is +1 or −1; the rest are random noise. Task: at the end, say what the first number was.`, why: "To answer, the network must carry one fact through every step of noise.", view: { ...V, upto: 1 } });
    steps.push({
      note: "A recurrent network reads one number per step. Its hidden state (4 numbers) is updated from the new input and its own previous state: h = tanh(Wx·x + Wh·h + b).",
      why: "The same weights are used at every step: the loop is what lets it handle sequences of any length.",
      view: { ...V, upto: Math.ceil(L / 2) }
    });
    steps.push({ note: `After the last step, one output neuron reads the hidden state: chance the first number was +1 = ${mlPctS(V.p, 0)} (it was ${xs[0][0] > 0 ? "+1" : "−1"}).`, view: { ...V, upto: L } });
    steps.push({
      note: `Now train 6 networks from 6 different random starts, on the same 20 sequences. Tested on 100 new sequences, <b>${X.ok} of 6</b> learned the task (90% or more right).`,
      why: X.ok === 6 ? "At this length the memory survives: every start learns it." : X.ok >= 3 ? "Some starts never find the trick. As sequences get longer, training a plain recurrent network gets unreliable." : "Most starts never learn it: the fact from step 1 is lost in the noise.",
      view: { ...V, upto: L },
      calc: mlStartList(X),
      metrics: [["Length", L], ["Networks that learned", `${X.ok} of 6`, X.ok === 6 ? "ok" : "bad"]]
    });
    steps.push({
      note: `Why: at the start of training, the learning signal that reaches step 1 is <b>${mlTimes(ratio)} times weaker</b> than at the last step (average over the 6 starts).`,
      why: "Backpropagation through time multiplies by the recurrent weights and tanh slopes at every step back. Over many steps the signal shrinks towards zero: the vanishing gradient. Step 1 barely gets a vote in training.",
      view: { ...V, upto: L, norms: sig },
      calc: sig.map((n, t) => `step ${t + 1}: ${mlNum(n, 4)}`).filter((_, t) => t < 2 || t >= L - 2),
      deep: "Plain recurrent networks learn short-range patterns well but struggle beyond 10 to 20 steps. LSTMs (next lesson) and then attention were invented to fix exactly this."
    });
    return { steps };
  },
  draw: mlSeqDraw
};
ML_SIMS["lstm"] = {
  title: "A memory cell with gates",
  engine: "train",
  controls: [{ k: "L", type: "seg", label: "Sequence length", opts: [["5", "5"], ["10", "10"], ["20", "20"]], def: "20" }],
  run(p) {
    const L = +p.L, X = mlSeqRun("lstm", L), Y = mlSeqRun("rnn", L), xs = X.T.seqs[1], V = mlSeqView(X.show.P, xs), sl = mlSeqSignal("lstm", L), sr = mlSeqSignal("rnn", L), steps = [];
    steps.push({ note: `The same task: remember the first of ${L} numbers. Now with an LSTM: next to its hidden state it keeps a memory cell, guarded by gates.`, view: { ...V, upto: 1 } });
    steps.push({
      note: "Forget gate: how much of the old memory to keep (0 to 1). Input gate: how much new information to write. Output gate: how much of the memory to show.",
      why: "The memory cell is updated by adding, not by squashing through a tanh every step: c = forget × c + input × new. So a fact can pass through many steps almost unchanged.",
      view: { ...V, upto: Math.ceil(L / 2) },
      calc: [`forget gate after step 2 (4 cells): ${V.F[Math.min(1, L - 1)].map((v) => mlNum(v, 2)).join(", ")}`]
    });
    steps.push({ note: `After the last step: chance the first number was +1 = ${mlPctS(V.p, 0)} (it was ${xs[0][0] > 0 ? "+1" : "−1"}).`, view: { ...V, upto: L } });
    steps.push({
      note: `Same 6 random starts, same 20 sequences, same training. Networks that learned the task: LSTM <b>${X.ok} of 6</b>, plain recurrent network ${Y.ok} of 6.`,
      why: X.ok > Y.ok ? "The gated memory makes learning reliable where the plain loop often fails." : X.ok === 6 && Y.ok === 6 ? "At this length both manage every time; try 20." : X.ok === Y.ok ? "No difference at this length." : "Here the plain network did better.",
      view: { ...V, upto: L },
      calc: mlStartList(X),
      metrics: [["LSTM", `${X.ok} of 6`, X.ok === 6 ? "ok" : "bad"], ["Plain RNN", `${Y.ok} of 6`]]
    });
    steps.push({
      note: `Learning signal reaching step 1 at the start of training: LSTM ${mlNum(sl[0], 3)}, plain recurrent network ${mlNum(sr[0], 3)}. At the last step: ${mlNum(sl[L - 1], 3)} and ${mlNum(sr[L - 1], 3)}.`,
      why: sl[0] > sr[0] ? "Through the memory cell the signal stays roughly level from end to start, so the first step still gets a say in training." : "At this length the plain network's signal has not faded yet.",
      view: { ...V, upto: L, norms: sl, norms2: sr },
      deep: "LSTMs (Hochreiter and Schmidhuber, 1997) powered speech recognition and translation until transformers. Starting the forget gate open (bias 3 here) is a standard trick. The GRU is a slimmer variant with two gates. Learners Room checks this LSTM's gradients against finite differences."
    });
    return { steps };
  },
  draw: mlSeqDraw
};
var ML_WORDS = ["the", "cat", "sat", "on", "the", "mat", "because", "it", "was", "tired"];
var ML_WKEY = { the: [0.1, 0.1], cat: [1.6, 0.2], sat: [0.3, 0.3], on: [0.1, 0.4], mat: [0.2, 1.6], because: [0.1, 0.1], it: [0.5, 0.5], was: [0.1, 0.1], tired: [0.6, 0] };
var ML_WLAB = { the: [0.5, -0.3], on: [-0.12, 0.1], sat: [0.2, 0.04], it: [0, 0.14], tired: [0.32, 0.02], cat: [0, 0.14], mat: [0, 0.14] };
var ML_WQ = { it: { q: [2.4, 0.4], asks: 'which thing "it" means: something that can be tired' }, on: { q: [0.2, 2.4], asks: "on what: a place or object" }, the: { q: [0.6, 0.6], asks: "nothing in particular" } };
ML_SIMS["attention"] = {
  title: "Look back at the words that matter",
  engine: "maths",
  controls: [{ k: "q", type: "seg", label: "Word asking", opts: [["it", '"it"'], ["on", '"on"'], ["the", '"the"']], def: "it" }, { k: "temp", type: "seg", label: "Sharpness", opts: [["2", "Soft"], ["1", "Normal"], ["0.3", "Sharp"]], def: "1" }],
  run(p) {
    const K = ML_WORDS.map((w) => ML_WKEY[w]), Q = ML_WQ[p.q], q = Q.q, A = ML.attend(q, K, K, +p.temp), top = A.w.indexOf(Math.max(...A.w)), steps = [], v = (s) => ({ A, q, show: s, qw: p.q });
    steps.push({
      note: `A sentence of ${ML_WORDS.length} words. Each word offers a key: two made-up numbers, roughly "is a living thing" and "is a place or object". The word "${p.q}" sends a query asking ${Q.asks}.`,
      why: "A recurrent network must squeeze the whole past into one state. Attention instead lets each word look at every word directly.",
      view: v(0)
    });
    steps.push({
      note: `Score every word: dot product of the query with the word's key, divided by √2 (the vector size). "${ML_WORDS[top]}" scores highest (${mlNum(A.scores[top], 2)}).`,
      view: v(1),
      calc: ML_WORDS.map((w, i) => `${w}: ${mlNum(A.scores[i], 3)}`)
    });
    steps.push({
      note: `Softmax turns the scores into weights that add up to 1${+p.temp === 1 ? "" : ` (after dividing them by the sharpness setting, ${p.temp})`}. "${ML_WORDS[top]}" gets <b>${mlPctS(A.w[top], 0)}</b> of the attention.`,
      why: +p.temp < 1 ? "Sharp: almost all the weight on one word, like a hard lookup." : +p.temp > 1 ? "Soft: the weight spreads over many words." : A.w[top] < 0.25 ? "No word matches well, so the weight spreads out." : "Most weight on the best match, some on the rest.",
      view: v(2),
      calc: ML_WORDS.map((w, i) => `${w}: ${mlPctS(A.w[i], 1)}`),
      metrics: [["Top word", ML_WORDS[top]], ["Its weight", mlPctS(A.w[top], 0)]]
    });
    steps.push({
      note: `The output is the weighted average of the words' values: (${A.out.map((x) => mlNum(x, 2)).join(", ")}). This is what "${p.q}" carries forward.`,
      why: "Attention is a soft lookup: instead of fetching one item, it blends all items by how well they match the question.",
      view: v(3),
      deep: 'Here the vectors are chosen by hand to show the mechanism. In a transformer, learned matrices turn each word into its query, key and value, and many attention "heads" run side by side. The LLM module builds this out in full.'
    });
    return { steps };
  },
  draw(v) {
    const P = mlPlot({ W: 380, H: 340, x: [-0.3, 2.6], y: [-0.3, 2.6], clip: true });
    let g = P.axes({ nx: 4, ny: 4, xl: "living thing", yl: "place or object" });
    const seen = /* @__PURE__ */ new Set();
    ML_WORDS.forEach((w, i) => {
      const k = ML_WKEY[w], wt = v.show >= 2 ? v.A.w[i] : 0;
      if (v.show >= 3) g += P.line("ln" + i, k[0], k[1], v.A.out[0], v.A.out[1], 'ml-attn-line" style="stroke-width:' + (0.5 + 8 * wt).toFixed(2));
      const at = k.join();
      if (seen.has(at)) return;
      seen.add(at);
      const same = ML_WORDS.filter((x, j) => ML_WKEY[x].join() === at && ML_WORDS.indexOf(x) === j);
      g += P.dot("w" + i, k[0], k[1], "ml-pt k", 5);
      const off = ML_WLAB[w] || [0, 0.12];
      g += P.text("wl" + i, k[0] + off[0], k[1] + off[1], same.join(" / "), "ml-lab");
    });
    g += P.line("qa", 0, 0, v.q[0], v.q[1], "ml-attn-line q") + P.dot("qd", v.q[0], v.q[1], "ml-pt q", 6) + P.text("ql", v.q[0], v.q[1] + 0.14, "query", "ml-lab");
    if (v.show >= 3) g += P.dot("out", v.A.out[0], v.A.out[1], "ml-star", 8);
    const B = mlPlot({ W: 300, H: 340, x: [0, 1], y: [-0.5, ML_WORDS.length - 0.5], pad: [14, 30, 30, 70] });
    let b = "";
    const smax = Math.max(...v.A.scores.map((s) => Math.max(s, 1e-9)));
    ML_WORDS.forEach((w, i) => {
      const y = ML_WORDS.length - 1 - i, val = v.show >= 2 ? v.A.w[i] : v.show >= 1 ? Math.max(0, v.A.scores[i]) / smax : 0;
      b += `<text class="ml-tick" x="${B.l - 6}" y="${(B.Y(y) + 4).toFixed(1)}" text-anchor="end">${w}</text><rect data-k="ab${i}" class="ml-bar on ${v.show >= 2 ? "b" : "k"}" x="${B.l}" y="${(B.Y(y) - 10).toFixed(1)}" width="${(B.X(val) - B.l).toFixed(1)}" height="20" rx="4"/>`;
      if (v.show >= 1) b += `<text class="ml-tick" x="${(B.X(val) + 4).toFixed(1)}" y="${(B.Y(y) + 4).toFixed(1)}">${v.show >= 2 ? mlPctS(v.A.w[i], 0) : mlNum(v.A.scores[i], 2)}</text>`;
    });
    return mlStage([[P.svg(g, "Keys and the query") + mlLegend([["k", "word key"], ["q", "query"]].concat(v.show >= 3 ? [["star", "attention output"]] : [])), 1.25], [B.svg(b, v.show >= 2 ? "Attention weights" : "Match scores"), 0.8]]);
  }
};

// src/js/52-ml-9-page.js
import { $, esc as esc5, lrMark, lrRing, store as store2 } from "lr-shell";
import { lrFitStage, lrSteps as lrSteps2 } from "lr-shell";
import { lrHas, lrWith } from "lr-shell";
import { PAGES, mode as mode2, setMode as setMode2 } from "lr-shell";
import { lrAreaBack, lrTrack } from "lr-shell";
import { routeSync as routeSync2 } from "lr-shell";

// src/js/52-ml-9a-play.js
import { esc as esc3 } from "lr-shell";
import { lrSteps } from "lr-shell";

// src/js/52-ml-9b-practice.js
import { lrPremOpen } from "lr-shell";
import { esc as esc2, store } from "lr-shell";
import { mode, setMode } from "lr-shell";
import { toast } from "lr-shell";
import { Auth } from "lr-shell";
import { routeSync } from "lr-shell";
var ML_CH = ML_DATA.challenges || [];
var ML_CH_BY = Object.fromEntries(ML_CH.map((c) => [c.id, c]));
var ML_CH_LEVELS = ["Easy", "Medium", "Hard"];
var mlChDone = (id) => {
  try {
    return !!(JSON.parse(store.get("lr.ml.ch." + id) || "null") || {}).solved;
  } catch (e) {
    return false;
  }
};
var mlChModels = (c) => (c.models || [c.model]).map((m) => MLPL_MODELS[m].name).join(", ");
var ML_CX = ML_DATA.code || [];
var ML_CX_BY = Object.fromEntries(ML_CX.map((c) => [c.id, c]));
var mlCxSt = (id) => {
  try {
    return JSON.parse(store.get("lr.ml.code." + id) || "null") || {};
  } catch (e) {
    return {};
  }
};
var mlCxDone = (id) => !!mlCxSt(id).solved;
var mlCxFn = (c) => (c.starter.match(/def\s+(\w+)/) || [])[1] || "";
function mlPracticeRender(host) {
  if (ml.chId && lrPremOpen(ML_CH_BY[ml.chId] || ML_CX_BY[ml.chId], /* @__PURE__ */ ((id) => () => mlChOpen(id))(ml.chId))) ml.chId = null;
  if (ml.chId && ML_CH_BY[ml.chId]) return mlChOpenView(host, ML_CH_BY[ml.chId]);
  if (typeof mlChLeave === "function") mlChLeave();
  if (ml.chId && ML_CX_BY[ml.chId]) return mlCxOpenView(host, ML_CX_BY[ml.chId]);
  const done = ML_CH.filter((c) => mlChDone(c.id)).length, cdone = ML_CX.filter((c) => mlCxDone(c.id)).length;
  const jump = ML_CX.length ? `<nav class="mlch-jump" aria-label="Kinds of exercise"><a href="#mlch-sec-play">Playground challenges <span class="tnum">${done}/${ML_CH.length}</span></a><a href="#mlch-sec-code">Code exercises <span class="tnum">${cdone}/${ML_CX.length}</span></a></nav>` : "";
  host.innerHTML = `<div class="mlch-list">${jump}<h2 class="mlch-sec" id="mlch-sec-play">Playground challenges</h2><p class="mlch-intro">Each one opens the Playground with a goal, some settings locked and a starting setup that misses it. Change what you are allowed to change and train. To pass, the goal must hold on the sample you see <b>and</b> on a second sample the model has never met. <span class="tnum">${done} of ${ML_CH.length}</span> solved.</p>
    ${ML_CH_LEVELS.map((lv) => {
    const cs = ML_CH.filter((c) => c.level === lv);
    if (!cs.length) return "";
    return `<section class="mlch-lv"><h2>${lv} <span class="tnum">${cs.filter((c) => mlChDone(c.id)).length}/${cs.length}</span></h2><ul class="mlch-grid">${cs.map((c) => `<li><button type="button" class="mlch-card${mlChDone(c.id) ? " done" : ""}" data-ch="${c.id}">
        <span class="mlch-t">${mlChDone(c.id) ? `<span class="ds-st done" aria-label="Solved">${DS_ICON.check}</span>` : '<span class="ds-st" aria-label="Not solved"></span>'}${esc2(c.title)}</span>
        <span class="mlch-m">${esc2(mlChModels(c))} · ${esc2(MLPL_SETS[c.data.set].name)}</span>
        <span class="mlch-goals">${c.goal.map((g) => `<span class="mlch-chip">${esc2(mlplGoalText(g))}</span>`).join("")}</span></button></li>`).join("")}</ul></section>`;
  }).join("")}
    ${ML_CX.length ? `<h2 class="mlch-sec" id="mlch-sec-code">Code exercises</h2><p class="mlch-intro">Write the maths behind a model as one Python function, with no libraries. Your code runs in the browser against every test; the first two are shown as examples. <span class="tnum">${cdone} of ${ML_CX.length}</span> solved.</p>
    ${ML_CH_LEVELS.map((lv) => {
    const cs = ML_CX.filter((c) => c.level === lv);
    if (!cs.length) return "";
    return `<section class="mlch-lv"><h2>${lv} <span class="tnum">${cs.filter((c) => mlCxDone(c.id)).length}/${cs.length}</span></h2><ul class="mlch-grid">${cs.map((c) => `<li><button type="button" class="mlch-card${mlCxDone(c.id) ? " done" : ""}" data-cx="${c.id}">
        <span class="mlch-t">${mlCxDone(c.id) ? `<span class="ds-st done" aria-label="Solved">${DS_ICON.check}</span>` : '<span class="ds-st" aria-label="Not solved"></span>'}${esc2(c.title)}</span>
        <span class="mlch-m"><code>${esc2(mlCxFn(c))}()</code> · ${esc2((ML_LES[c.lesson] || {}).title || "")}</span></button></li>`).join("")}</ul></section>`;
  }).join("")}` : ""}</div>`;
  host.querySelectorAll("[data-ch]").forEach((b) => b.onclick = () => mlChOpen(b.dataset.ch));
  host.querySelectorAll("[data-cx]").forEach((b) => b.onclick = () => mlChOpen(b.dataset.cx));
  host.querySelectorAll(".mlch-jump a").forEach((a) => a.onclick = (e) => {
    e.preventDefault();
    const t = host.querySelector(a.getAttribute("href"));
    if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}
function mlChOpen(id) {
  if (!ML_CH_BY[id] && !ML_CX_BY[id]) return;
  ml.tab = "practice";
  ml.id = null;
  ml.chId = id;
  if (mode !== "learnml") setMode("learnml");
  else {
    renderMl();
    routeSync();
  }
  scrollTo(0, 0);
}
function mlChOpenView(host, c) {
  if (!mlpl.free) mlpl.free = { set: mlpl.set, noise: mlpl.noise, n: mlpl.n, seed: mlpl.seed, model: mlpl.model, s: JSON.parse(JSON.stringify(mlpl.s)) };
  const st = mlplChStart(c);
  Object.assign(mlpl, { ch: c, chState: null, set: c.data.set, noise: c.data.noise, n: st.n, seed: 1, model: st.model });
  mlpl.s[st.model] = st.s;
  const lesson = ML_LES[c.lesson], i = ML_CH.indexOf(c), nx = ML_CH[i + 1];
  host.innerHTML = `<div class="mlch-head"><button type="button" class="link-btn mlch-back" data-back>← All exercises</button>
      <h2>${esc2(c.title)} <span class="mlch-lvl">${esc2(c.level)}</span>${mlChDone(c.id) ? ' <span class="mlch-solved">Solved</span>' : ""}</h2>
      <p class="mlch-story">${esc2(c.story)}</p>
      <div class="mlch-goals">${c.goal.map((g) => `<span class="mlch-chip">${esc2(mlplGoalText(g))}</span>`).join("")}<span class="mlch-chip soft">on both samples</span></div>
      <div class="mlch-tools"><button type="button" class="btn sm" data-hint>Show a hint</button>${lesson ? `<button type="button" class="btn sm" data-les="${lesson.id}">Review: ${esc2(lesson.title)}</button>` : ""}${nx ? `<button type="button" class="btn sm" data-next="${nx.id}">Next exercise</button>` : ""}</div>
      <ol class="mlch-hints" hidden></ol></div><div id="mlch-play"></div>`;
  host.querySelector("[data-back]").onclick = () => {
    ml.chId = null;
    renderMl();
    routeSync();
  };
  let shown = 0;
  const hb = host.querySelector("[data-hint]"), ol = host.querySelector(".mlch-hints");
  hb.onclick = () => {
    if (shown < c.hint.length) {
      ol.insertAdjacentHTML("beforeend", `<li>${esc2(c.hint[shown++])}</li>`);
      ol.hidden = false;
    }
    if (shown >= c.hint.length) {
      hb.disabled = true;
      hb.textContent = "No more hints";
    }
  };
  const lb = host.querySelector("[data-les]");
  if (lb) lb.onclick = () => mlOpen(lb.dataset.les);
  const nb = host.querySelector("[data-next]");
  if (nb) nb.onclick = () => mlChOpen(nb.dataset.next);
  mlPlayRender(host.querySelector("#mlch-play"));
}
function mlChLeave() {
  if (!mlpl.ch) return;
  mlpl.ch = null;
  mlpl.chState = null;
  if (mlpl.free) {
    const f = mlpl.free;
    Object.assign(mlpl, { set: f.set, noise: f.noise, n: f.n, seed: f.seed, model: f.model, s: f.s });
    mlpl.free = null;
  }
}
function mlChGoal(r, cp) {
  const box = mlpl.host && mlpl.host.querySelector(".mlpl-goal");
  if (!box || !mlpl.ch) return;
  const c = mlpl.ch, m = mlplMetrics(cp), ok = mlplMeets(m, c.goal), S = mlpl.chState && mlpl.chState.run === r ? mlpl.chState : null, last = cp === r.cps[r.cps.length - 1];
  const val = (g, mm) => g[0] === "gap" ? `${mlNum(mm.gap, 1)} points` : mlPctS(mm[g[0]], 1);
  let s2 = "";
  if (!last) s2 = '<p class="mlch-s2">Train to the last step to be judged.</p>';
  else if (!ok.every(Boolean)) s2 = '<p class="mlch-s2 bad">Not yet on this sample. Change a setting and train again.</p>';
  else if (!S || S.pending) s2 = `<p class="mlch-s2">This sample passes. Now training from scratch on a second sample (#${MLPL_SAMPLE2})…</p>`;
  else {
    const ok2 = mlplMeets(S.m2, c.goal);
    s2 = `<p class="mlch-s2 ${S.pass ? "ok" : "bad"}">Second sample (#${MLPL_SAMPLE2}): ${c.goal.map((g, i) => `${esc2(mlplGoalText(g))}: ${val(g, S.m2)} ${ok2[i] ? "✓" : "✗"}`).join("; ")}.</p>` + (S.pass ? `<p class="mlch-win"><b>Solved.</b> ${esc2(c.why)}</p>` : '<p class="mlch-s2">It passed here by luck of the sample, not on new data. Find settings that hold up on both.</p>');
  }
  box.innerHTML = `<div class="al-ph"><span>Goal</span></div><ul class="mlch-gl">${c.goal.map((g, i) => `<li class="${ok[i] ? "ok" : "no"}"><span>${esc2(mlplGoalText(g))}</span><b class="tnum">${val(g, m)} ${ok[i] ? "✓" : "✗"}</b></li>`).join("")}</ul>${s2}`;
}
function mlChJudge(r) {
  const c = mlpl.ch, m1 = mlplMetrics(r.cps[r.cps.length - 1]);
  if (!mlplMeets(m1, c.goal).every(Boolean)) {
    mlpl.chState = { run: r, m1, pending: false, pass: false, m2: null };
    return;
  }
  const S = mlpl.chState = { run: r, m1, pending: true };
  mlChGoal(r, r.cps[mlpl.k]);
  mlplSecond(r.cfg, (m2) => {
    if (mlpl.chState !== S) return;
    S.m2 = m2;
    S.pending = false;
    S.pass = mlplMeets(m2, c.goal).every(Boolean);
    if (S.pass && !mlChDone(c.id)) {
      store.set("lr.ml.ch." + c.id, JSON.stringify({ solved: true, at: Date.now(), s: r.cfg.s, model: r.cfg.model, n: r.cfg.n }));
      if (typeof toast === "function") toast("Solved: " + c.title);
      if (typeof Auth !== "undefined" && Auth.save) Auth.save();
    }
    if (mlpl.run === r) mlChGoal(r, r.cps[mlpl.k]);
  });
}
var mlcx = { id: null, busy: false, res: null, hints: 0 };
function mlCxOpenView(host, c) {
  if (mlcx.id !== c.id) {
    mlcx.id = c.id;
    mlcx.res = null;
    mlcx.hints = 0;
  }
  const st = mlCxSt(c.id), draft = store.get("lr.ml.code." + c.id + ".draft");
  const lesson = ML_LES[c.lesson], i = ML_CX.indexOf(c), nx = ML_CX[i + 1];
  host.innerHTML = `<div class="mlcx">
    <div class="mlch-head"><button type="button" class="link-btn mlch-back" data-back>← All exercises</button>
      <h2>${esc2(c.title)} <span class="mlch-lvl">${esc2(c.level)}</span>${st.solved ? ' <span class="mlch-solved">Solved</span>' : ""}</h2></div>
    <div class="mlcx-cols">
      <section class="mlcx-l" aria-label="Exercise">
        <p class="mlch-story">${esc2(c.story)}</p>
        <div class="al-ph"><span>Examples</span></div>
        <ul class="mlcx-ex">${c.tests.slice(0, 2).map((t) => `<li><code>${esc2(t.call)}</code><span>→</span><code>${esc2(t.expect)}</code></li>`).join("")}</ul>
        <p class="mlcx-note">Submit also runs ${c.tests.length - 2} more test${c.tests.length - 2 === 1 ? "" : "s"} with other inputs.</p>
        <div class="mlch-tools"><button type="button" class="btn sm" data-hint>Show a hint</button>${lesson ? `<button type="button" class="btn sm" data-les="${lesson.id}">Review: ${esc2(lesson.title)}</button>` : ""}${nx ? `<button type="button" class="btn sm" data-next="${nx.id}">Next exercise</button>` : ""}</div>
        <ol class="mlch-hints"${mlcx.hints ? "" : " hidden"}>${c.hints.slice(0, mlcx.hints).map((h) => `<li>${esc2(h)}</li>`).join("")}</ol>
        ${st.solved ? `<p class="mlch-win"><b>Solved.</b> ${esc2(c.why)}</p>` : ""}
        ${st.solved || st.shown ? `<div class="al-ph"><span>${st.solved ? "A reference solution" : "Solution"}</span></div><pre class="mlcx-sol">${esc2(c.solution.trim())}</pre>` : `<button type="button" class="link-btn mlcx-show" data-show>Show the solution</button>`}
      </section>
      <section class="mlcx-r" aria-label="Your code">
        <textarea class="sq-ed mlcx-ed" id="mlcx-ed" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Your Python code">${esc2(draft != null ? draft : c.starter)}</textarea>
        <div class="mlcx-btns"><button type="button" class="btn" data-run>Run examples</button><button type="button" class="btn primary" data-submit>Submit</button><span class="spacer"></span><button type="button" class="link-btn" data-reset>Start over</button></div>
        <div class="mlcx-out" aria-live="polite">${mlCxOutHtml(c)}</div>
      </section>
    </div></div>`;
  const q = (s) => host.querySelector(s), ed = q("#mlcx-ed");
  q("[data-back]").onclick = () => {
    ml.chId = null;
    renderMl();
    routeSync();
  };
  const hb = q("[data-hint]"), ol = q(".mlch-hints");
  const hs = () => {
    if (mlcx.hints >= c.hints.length) {
      hb.disabled = true;
      hb.textContent = "No more hints";
    }
  };
  hs();
  hb.onclick = () => {
    if (mlcx.hints < c.hints.length) {
      ol.insertAdjacentHTML("beforeend", `<li>${esc2(c.hints[mlcx.hints++])}</li>`);
      ol.hidden = false;
    }
    hs();
  };
  const lb = q("[data-les]");
  if (lb) lb.onclick = () => mlOpen(lb.dataset.les);
  const nb = q("[data-next]");
  if (nb) nb.onclick = () => mlChOpen(nb.dataset.next);
  const sb = q("[data-show]");
  if (sb) sb.onclick = () => {
    store.set("lr.ml.code." + c.id, JSON.stringify(Object.assign(mlCxSt(c.id), { shown: true })));
    mlCxOpenView(host, c);
  };
  ed.oninput = () => store.set("lr.ml.code." + c.id + ".draft", ed.value);
  ed.onkeydown = (e) => {
    if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      const a = ed.selectionStart;
      ed.setRangeText("    ", a, ed.selectionEnd, "end");
      ed.oninput();
    } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      mlCxRun(host, c, "submit");
    }
  };
  q("[data-run]").onclick = () => mlCxRun(host, c, "run");
  q("[data-submit]").onclick = () => mlCxRun(host, c, "submit");
  q("[data-reset]").onclick = () => {
    ed.value = c.starter;
    store.set("lr.ml.code." + c.id + ".draft", c.starter);
    mlcx.res = null;
    q(".mlcx-out").innerHTML = mlCxOutHtml(c);
    ed.focus();
  };
}
function mlCxOutHtml(c) {
  const R = mlcx.res;
  if (mlcx.busy) return `<p class="mlcx-wait">${pyIsReady() ? "Running your code…" : "Loading the Python runner…"}</p>`;
  if (!R || R.id !== c.id) return '<p class="mlcx-wait">Run examples tries the two examples. Submit runs every test and marks the exercise solved when all pass.</p>';
  if (R.fail) return `<div class="sqp-v bad" role="status"><b>Could not run.</b> ${esc2(R.fail)}</div>`;
  const pass = R.items.filter((x) => x.ok).length, all = R.items.length;
  let h = R.kind === "submit" ? pass === all ? `<div class="sqp-v ok" role="status"><b>All ${all} tests pass.</b> Solved.</div>` : `<div class="sqp-v bad" role="status"><b>${pass} of ${all} tests pass.</b> Check the first one that fails.</div>` : `<div class="sqp-v ${pass === all ? "ok" : "bad"}" role="status"><b>${pass} of ${all} examples pass.</b>${pass === all ? " Submit to run every test." : ""}</div>`;
  h += `<ol class="mlcx-tests">${R.items.map((x, k) => `<li class="${x.ok ? "ok" : "no"}"><span class="mlcx-mk" aria-label="${x.ok ? "passed" : "failed"}">${x.ok ? "✓" : "✗"}</span><div><code>${esc2(c.tests[R.idx[k]].call)}</code>
    ${x.ok ? `<span class="mlcx-got">→ <code>${esc2(x.got)}</code></span>` : x.error ? `<p class="mlcx-err"><b>${esc2(x.error)}</b>${x.line ? ` (line ${x.line})` : ""}${x.help ? `<br>${esc2(x.help)}` : ""}</p>` : `<p class="mlcx-err">Expected <code>${esc2(c.tests[R.idx[k]].expect)}</code>, got <code>${esc2(x.got)}</code>.${x.out ? ` It also printed: <code>${esc2(x.out.slice(0, 200))}</code>` : ""}</p>`}</div></li>`).join("")}</ol>`;
  return h;
}
var ML_CX_JUDGE = `
def __lr_close(a, b):
    if isinstance(a, bool) or isinstance(b, bool):
        return a is b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return abs(a - b) <= 1e-6 * max(1, abs(b))
    if isinstance(b, (list, tuple)):
        return type(a) == type(b) and len(a) == len(b) and all(__lr_close(x, y) for x, y in zip(a, b))
    return a == b
`;
async function mlCxRun(host, c, kind) {
  if (mlcx.busy) return;
  const ed = host.querySelector("#mlcx-ed"), out = host.querySelector(".mlcx-out"), code = ed.value.replace(/\s*$/, "\n");
  const btns = [...host.querySelectorAll("[data-run],[data-submit]")];
  mlcx.busy = true;
  btns.forEach((b) => b.disabled = true);
  out.innerHTML = mlCxOutHtml(c);
  const idx = c.tests.map((_, i) => i).filter((i) => kind === "submit" || i < 2), items = [];
  let fail = null;
  try {
    for (const i of idx) {
      const t = c.tests[i], r = await runPy(code + ML_CX_JUDGE + "__lr_r = " + t.call + '\nprint("@@R" + repr(__lr_r))\nprint("@@OK" + str(__lr_close(__lr_r, ' + t.expect + ")))\n");
      const m = (r.out || "").match(/@@R(.*)\n@@OK(True|False)\n?$/), extra = (r.out || "").replace(/@@R.*\n@@OK.*\n?$/, "").trim();
      if (r.error) {
        const lines = code.split("\n").length;
        items.push({ ok: false, error: (r.errorType || "Error") + ": " + String(r.error).replace(/^\w+:\s*/, ""), line: (r.lines || []).find((x) => x <= lines) || (r.line && r.line <= lines ? r.line : null), help: explainError(r.errorType, r.error, code) });
      } else if (!m) items.push({ ok: false, error: "No result came back." });
      else items.push({ ok: m[2] === "True", got: m[1], out: extra });
    }
  } catch (e) {
    fail = e && e.message || String(e);
  }
  mlcx.busy = false;
  btns.forEach((b) => b.disabled = false);
  mlcx.res = { id: c.id, kind, idx, items, fail };
  if (!fail && kind === "submit" && items.length === c.tests.length && items.every((x) => x.ok)) {
    const was = mlCxDone(c.id);
    store.set("lr.ml.code." + c.id, JSON.stringify(Object.assign(mlCxSt(c.id), { solved: true, at: Date.now() })));
    if (!was) {
      if (typeof toast === "function") toast("Solved: " + c.title);
      if (typeof Auth !== "undefined" && Auth.save) Auth.save();
    }
    if (ml.chId === c.id && host.isConnected) return mlCxOpenView(host, c);
  }
  if (host.isConnected) host.querySelector(".mlcx-out").innerHTML = mlCxOutHtml(c);
}
window.LR_ML_PRACTICE = { list: ML_CH, code: ML_CX, open: mlChOpen, done: mlChDone, codeDone: mlCxDone, get res() {
  return mlcx.res;
}, get busy() {
  return mlcx.busy;
} };

// src/js/52-ml-9a-play.js
var MLPL_SETS = {
  moons: { name: "Moons", box: [-1.7, 2.7, -1.3, 1.8] },
  circles: { name: "Circles", box: [-3.4, 3.4, -3.4, 3.4] },
  blobs: { name: "Two blobs", box: [-3.6, 3.6, -3.6, 3.6] },
  xor: { name: "XOR", box: [-2.6, 2.6, -2.6, 2.6] },
  spiral: { name: "Spirals", box: [-3.8, 3.8, -3.8, 3.8] }
};
var MLPL_NOISE = { low: 0, mid: 1, high: 2 };
function mlplData(set, n, noise, seed) {
  const r = ML.rng(seed), lv = MLPL_NOISE[noise], per = Math.round(n / 2), X = [], y = [], r3 = (v) => +v.toFixed(3);
  const push = (a, b, c) => {
    X.push([r3(a), r3(b)]);
    y.push(c);
  };
  if (set === "moons") {
    const D = ML.moons(per, [0.1, 0.25, 0.4][lv], seed);
    return { X: D.X, y: D.y };
  }
  for (let k = 0; k < 2; k++) for (let i = 0; i < per; i++) {
    if (set === "circles") {
      const s = [0.15, 0.3, 0.5][lv], a = 2 * Math.PI * r(), d = (k ? 2.3 : 1) + s * ML.gauss(r);
      push(d * Math.cos(a), d * Math.sin(a), k);
    } else if (set === "blobs") {
      const s = [0.5, 0.9, 1.3][lv];
      push((k ? 1 : -1) + s * ML.gauss(r), (k ? 1 : -1) + s * ML.gauss(r), k);
    } else if (set === "xor") {
      const s = [0.3, 0.5, 0.75][lv], sx = r() < 0.5 ? -1 : 1, sy = k ? -sx : sx;
      push(1.2 * sx + s * ML.gauss(r), 1.2 * sy + s * ML.gauss(r), k);
    } else {
      const s = [0.1, 0.2, 0.35][lv], t = 0.25 + 2.75 * Math.PI * r(), rad = t / (3 * Math.PI) * 3.3;
      push(rad * Math.cos(t + k * Math.PI) + s * ML.gauss(r), rad * Math.sin(t + k * Math.PI) + s * ML.gauss(r), k);
    }
  }
  return { X, y };
}
var MLPL_MODELS = {
  logistic: { name: "Logistic regression", axis: "gradient steps", ctl: [
    { k: "feat", label: "Features", opts: [["raw", "x₁, x₂"], ["poly", "+ squares and x₁x₂"]], def: "raw" },
    { k: "lr", label: "Learning rate", opts: [["0.1", "0.1"], ["0.5", "0.5"], ["2", "2"]], def: "0.5" },
    { k: "steps", label: "Steps", opts: [["50", "50"], ["300", "300"], ["1500", "1,500"]], def: "300" }
  ] },
  knn: { name: "k nearest neighbours", axis: null, ctl: [
    { k: "k", label: "Neighbours (k)", opts: [["1", "1"], ["5", "5"], ["15", "15"], ["51", "51"]], def: "5" }
  ] },
  tree: { name: "Decision tree", axis: "depth", ctl: [
    { k: "depth", label: "Maximum depth", opts: [["1", "1"], ["3", "3"], ["6", "6"], ["12", "12"]], def: "6" }
  ] },
  forest: { name: "Random forest", axis: "trees", ctl: [
    { k: "trees", label: "Trees", opts: [["5", "5"], ["25", "25"], ["75", "75"]], def: "25" },
    { k: "depth", label: "Depth of each tree", opts: [["3", "3"], ["6", "6"], ["12", "12"]], def: "6" }
  ] },
  svm: { name: "Support vector machine (RBF)", axis: null, ctl: [
    { k: "C", label: "C (penalty for mistakes)", opts: [["0.1", "0.1"], ["1", "1"], ["10", "10"], ["100", "100"]], def: "1" },
    { k: "gamma", label: "γ (reach of each point)", opts: [["0.2", "0.2"], ["1", "1"], ["5", "5"], ["25", "25"]], def: "1" }
  ] },
  nn: { name: "Neural network", axis: "epochs", ctl: [
    { k: "layers", label: "Hidden layers", opts: [["1", "1"], ["2", "2"], ["3", "3"]], def: "2" },
    { k: "width", label: "Neurons per layer", opts: [["2", "2"], ["8", "8"], ["16", "16"]], def: "8" },
    { k: "act", label: "Activation", opts: [["tanh", "tanh"], ["relu", "ReLU"]], def: "tanh" },
    { k: "lr", label: "Learning rate (Adam)", opts: [["0.003", "0.003"], ["0.01", "0.01"], ["0.03", "0.03"]], def: "0.01" },
    { k: "epochs", label: "Epochs", opts: [["50", "50"], ["200", "200"], ["500", "500"]], def: "200" },
    { k: "drop", label: "Dropout", opts: [["0", "None"], ["0.3", "30%"]], def: "0" }
  ] }
};
var mlplDefaults = (m) => Object.fromEntries(MLPL_MODELS[m].ctl.map((c) => [c.k, c.def]));
var mlplPoly = (x) => [x[0], x[1], x[0] * x[0], x[1] * x[1], x[0] * x[1]];
var mlplLogLoss = (y, p) => ML.mean(y.map((v, i) => {
  const q = Math.min(1 - 1e-12, Math.max(1e-12, p[i]));
  return -(v * Math.log(q) + (1 - v) * Math.log(1 - q));
}));
function mlplRun(cfg) {
  const D = mlplData(cfg.set, cfg.n, cfg.noise, cfg.seed), T = mlplData(cfg.set, 200, cfg.noise, cfg.seed + 7919), s = cfg.s, M = MLPL_MODELS[cfg.model];
  const run = { cfg, D, T, cps: [], total: 1, axis: M.axis, done: false, advance() {
    run.done = true;
  } };
  const add = (at, label, prob) => {
    const ptr = D.X.map(prob), pte = T.X.map(prob);
    run.cps.push({ at, label, prob, ptr, pte, tr: mlplScore(D.y, ptr), te: mlplScore(T.y, pte) });
  };
  if (cfg.model === "logistic") {
    const f = s.feat === "poly" ? mlplPoly : (x) => x, FX = D.X.map(f), steps = +s.steps, H = ML.logisticGD(FX, D.y, f([0, 0]).map(() => 0), 0, +s.lr, steps);
    const at = [...new Set([0, 1, 2, 5, 10, 20, 50, 100, 200, 300, 500, 800, 1e3, 1500].filter((v) => v <= steps))];
    at.forEach((i) => {
      const h = H[i];
      add(i, `step ${i}`, (x) => ML.sigmoid(ML.dot(h.w, f(x)) + h.b));
    });
    run.total = at.length;
    run.done = true;
    run.final = H[steps];
  } else if (cfg.model === "knn") {
    const k = Math.min(+s.k, D.X.length);
    add(k, `k = ${k}`, (x) => {
      const R = ML.knn(D.X, D.y, x, k);
      return (R.votes[1] || 0) / k;
    });
    run.done = true;
  } else if (cfg.model === "tree") {
    const top = +s.depth;
    for (let d = 1; d <= top; d++) {
      const Tr = ML.treeFit(D.X, D.y, { depth: d, K: 2 });
      add(d, `depth ${d}`, (x) => ML.treePredict(Tr, x));
      run.last = Tr;
    }
    run.total = top;
    run.done = true;
  } else if (cfg.model === "forest") {
    const nT = +s.trees, F = ML.forestFit(D.X, D.y, nT, +s.depth, cfg.seed), at = [1, 2, 3, 5, 10, 15, 25, 50, 75].filter((v) => v <= nT);
    at.forEach((u) => add(u, `${u} ${u === 1 ? "tree" : "trees"}`, (x) => ML.forestVotes(F, x, u)[1] / u));
    run.total = at.length;
    run.done = true;
  } else if (cfg.model === "svm") {
    const S = ML.svmFit(D.X, D.y, +s.C, "rbf", +s.gamma);
    add(1, `${S.sv.length} support vectors`, (x) => 1 / (1 + Math.exp(-S.f(x))));
    run.svm = S;
    run.done = true;
  } else {
    const sizes = [2, ...new Array(+s.layers).fill(+s.width), 1], epochs = +s.epochs, Y = D.y.map((v) => [v]);
    let net = ML.mlpInit(sizes, { act: s.act, seed: cfg.seed + 11 });
    const opt = ML.optimiser("adam", +s.lr), r = ML.rng(cfg.seed + 23), dropRng = ML.rng(cfg.seed + 29), bs = 32;
    const at = [0, ...Array.from({ length: 12 }, (_, i) => Math.round(epochs * (i + 1) / 12))];
    let e = 0;
    const snap = (ep) => {
      const nt = ML.deepClone(net);
      add(ep, `epoch ${ep}`, (x) => ML.mlpPredict(nt, [x])[0][0]);
    };
    const epoch = () => {
      const order = ML.shuffle(D.X.length, Math.floor(r() * 1e9));
      for (let b = 0; b < order.length; b += bs) {
        const I = order.slice(b, b + bs), F = ML.mlpForward(net, I.map((i) => D.X[i]), { train: true, drop: +s.drop, dropRng });
        opt.step(ML.mlpParams(net, ML.mlpBackward(net, F, I.map((i) => Y[i]))));
      }
      e++;
    };
    snap(0);
    run.total = at.length;
    run.net = () => net;
    run.advance = () => {
      if (run.done) return;
      const goal = at[run.cps.length];
      while (e < goal) epoch();
      snap(goal);
      if (run.cps.length === at.length) run.done = true;
    };
  }
  return run;
}
function mlplScore(y, p) {
  const pred = p.map((v) => +(v >= 0.5)), c = ML.confusion(y, pred);
  return { acc: ML.mean(y.map((v, i) => +(v === pred[i]))), loss: mlplLogLoss(y, p), c };
}
function mlplVerdict(tr, te) {
  const gap = Math.round((tr - te) * 1e6) / 1e6;
  if (tr < 0.8 && te < 0.8) return { kind: "under", tone: "bad", text: `Underfitting: only ${mlPctS(tr, 0)} on the training points. The model is too simple for this shape, or has not trained enough.` };
  if (gap > 0.07) return { kind: "over", tone: "bad", text: `Overfitting: ${mlPctS(tr, 0)} on the training points but ${mlPctS(te, 0)} on new ones. It has learned the noise, not just the pattern.` };
  return { kind: "good", tone: "ok", text: `A good fit: ${mlPctS(tr, 0)} on the training points and ${mlPctS(te, 0)} on new ones.` };
}
var MLPL_SAMPLE2 = 101;
var mlplMetrics = (cp) => ({ te: cp.te.acc, tr: cp.tr.acc, gap: Math.round((cp.tr.acc - cp.te.acc) * 1e3) / 10 });
var mlplMeets = (m, g) => g.map(([k, op, v]) => op === ">=" ? m[k] >= v - 1e-9 : m[k] <= v + 1e-9);
var mlplGoalText = ([k, op, v]) => k === "gap" ? `gap ${op === ">=" ? "at least" : "at most"} ${v} points` : `${k === "te" ? "new points" : "training points"} ${op === ">=" ? "at least" : "at most"} ${mlPctS(v, 0)}`;
function mlplChStart(ch) {
  const model = ch.start && ch.start.model || ch.model || ch.models[0], s = mlplDefaults(model);
  Object.entries(ch.start || {}).forEach(([k, v]) => {
    if (k !== "model" && k in s) s[k] = String(v);
  });
  return { model, s, n: String(ch.data.n) };
}
function mlplSecond(cfg, done) {
  const r = mlplRun({ ...cfg, seed: MLPL_SAMPLE2 }), step = () => {
    if (r.done) return done(mlplMetrics(r.cps[r.cps.length - 1]));
    r.advance();
    setTimeout(step, 0);
  };
  step();
  return r;
}
var mlpl = { ch: null, chState: null, set: "moons", noise: "mid", n: "150", seed: 1, model: "nn", s: {}, run: null, k: 0, timer: 0, playing: false, hist: [], bar: null, host: null };
Object.keys(MLPL_MODELS).forEach((m) => mlpl.s[m] = mlplDefaults(m));
function mlPlayStop() {
  clearTimeout(mlpl.timer);
  mlpl.playing = false;
}
function mlplCfg() {
  return { set: mlpl.set, noise: mlpl.noise, n: +mlpl.n, seed: mlpl.seed, model: mlpl.model, s: { ...mlpl.s[mlpl.model] } };
}
function mlPlayRender(host) {
  mlpl.host = host;
  mlPlayStop();
  host.innerHTML = `<div class="ds-ws nq-ws ml-ws ml-play">
    <section class="ds-stage nq-stage ml-stage" aria-label="ML Playground">
      <div class="ds-stage-top"><span class="nq-model" tabindex="0" aria-describedby="mlpl-tip">${esc3(ML_ENGINES.train.name)}<span class="nq-model-tip" role="tooltip" id="mlpl-tip">${esc3(ML_ENGINES.train.real)}</span></span><span class="ds-inp">Train a model on your choice of data</span><span class="spacer"></span></div>
      <div class="nq-ctls mlpl-ctls"></div>
      <div class="ml-canvas ds-canvas mlpl-canvas"></div>
      <div class="ds-say"><div aria-live="polite"><p class="ds-what ml-what mlpl-what"></p><p class="ds-why ml-why mlpl-why" hidden></p></div></div>
      <div class="ds-ctl"></div>
    </section>
    <aside class="ds-side ml-side" aria-label="The scores">${mlpl.ch ? '<section class="al-panel mlpl-goal" aria-live="polite"></section>' : ""}
      <section class="al-panel"><div class="al-ph"><span>The calculation</span></div><div class="ml-calc mlpl-calc" tabindex="0" aria-label="How the scores are worked out"></div></section>
      <section class="al-panel"><div class="al-ph"><span>Scores</span></div><dl class="ds-ctr nq-met ml-met mlpl-met"></dl></section>
      <section class="al-panel"><div class="al-ph"><span>Your runs</span></div><div class="mlpl-hist"></div></section>
    </aside></div>`;
  mlpl.bar = lrSteps(host.querySelector(".ds-ctl"), {
    restart: () => mlplGo(0),
    back: () => {
      mlPlayStop();
      mlplGo(mlpl.k - 1);
    },
    next: () => {
      mlPlayStop();
      mlplGo(mlpl.k + 1);
    },
    play: () => {
      if (mlpl.playing) mlPlayStop();
      else mlplPlay();
      mlplSync();
    },
    jump: (k) => {
      mlPlayStop();
      mlplGo(k - 1);
    },
    name: (k) => {
      const r = mlpl.run;
      return r && r.cps[k - 1] ? r.cps[k - 1].label : r && r.axis ? `${r.axis}: not trained yet` : "";
    },
    id: "mlpl"
  });
  mlplControls();
  mlplHist();
  mlplNew();
}
function mlplLocked(k, x) {
  const ch = mlpl.ch;
  if (!ch) return false;
  if (k === "set" || k === "noise") return true;
  if (k === "n") return !ch.free_n;
  if (k === "model") return ch.models ? !ch.models.includes(x) : true;
  return (ch.fixed || []).includes(k.slice(2));
}
function mlplSeg(k, label, opts, v) {
  const all = opts.every(([x]) => mlplLocked(k, x));
  return `<div class="nq-c${all ? " mlpl-lock" : ""}"><span class="nq-cl">${esc3(label)}${all ? ' <span class="mlpl-lk">fixed</span>' : ""}</span><div class="seg nq-seg" role="radiogroup" aria-label="${esc3(label)}">${opts.map(([x, t]) => {
    const lk = mlplLocked(k, x);
    return `<button type="button" role="radio" data-c="${k}" data-v="${esc3(x)}" aria-checked="${String(v) === String(x)}"${lk ? " disabled" : ""}>${esc3(t)}</button>`;
  }).join("")}</div></div>`;
}
function mlplControls() {
  const box = mlpl.host.querySelector(".mlpl-ctls"), M = MLPL_MODELS[mlpl.model];
  box.innerHTML = `<div class="mlpl-row">${mlplSeg("set", "Data", Object.entries(MLPL_SETS).map(([k, d]) => [k, d.name]), mlpl.set)}${mlplSeg("noise", "Noise", [["low", "Low"], ["mid", "Medium"], ["high", "High"]], mlpl.noise)}${mlplSeg("n", "Training points", [["40", "40"], ["150", "150"], ["300", "300"]], mlpl.n)}
      ${mlpl.ch ? "" : `<div class="nq-c"><span class="nq-cl">Sample</span><button type="button" class="btn sm" data-new>New sample <span class="tnum">#${mlpl.seed}</span></button></div>`}</div>
    <div class="mlpl-row">${mlplSeg("model", "Model", Object.entries(MLPL_MODELS).map(([k, d]) => [k, d.name.replace(" (RBF)", "")]), mlpl.model)}</div>
    <div class="mlpl-row">${M.ctl.map((c) => mlplSeg("s." + c.k, c.label, c.opts, mlpl.s[mlpl.model][c.k])).join("")}<div class="nq-c"><span class="nq-cl">&nbsp;</span><button type="button" class="btn sm nq-reset" data-reset>${mlpl.ch ? "Back to the starting setup" : "Reset the settings"}</button></div></div>`;
  box.querySelectorAll("button[data-c]").forEach((b) => b.onclick = () => {
    const c = b.dataset.c, v = b.dataset.v;
    if (c.startsWith("s.")) mlpl.s[mlpl.model][c.slice(2)] = v;
    else mlpl[c] = v;
    mlplControls();
    mlplNew();
  });
  const nb = box.querySelector("[data-new]");
  if (nb) nb.onclick = () => {
    mlpl.seed++;
    mlplControls();
    mlplNew();
  };
  box.querySelector("[data-reset]").onclick = () => {
    if (mlpl.ch) {
      const st = mlplChStart(mlpl.ch);
      mlpl.model = st.model;
      mlpl.n = st.n;
      mlpl.s[st.model] = st.s;
    } else mlpl.s[mlpl.model] = mlplDefaults(mlpl.model);
    mlplControls();
    mlplNew();
  };
}
function mlplNew() {
  mlPlayStop();
  let run;
  try {
    run = mlplRun(mlplCfg());
  } catch (e) {
    mlpl.run = null;
    mlpl.host.querySelector(".mlpl-canvas").innerHTML = `<p class="nq-err">These settings could not run: ${esc3(e.message)}</p>`;
    return;
  }
  mlpl.run = run;
  if (!run.cps.length) run.advance();
  mlplGo(0, true);
  if (run.total > 1 && !dsReduce()) mlplPlay();
  else if (run.total === 1) mlplRecord();
}
function mlplPlay() {
  mlpl.playing = true;
  mlplSync();
  const r = mlpl.run;
  const tick = () => {
    if (!mlpl.playing || mlpl.run !== r) return;
    if (mlpl.k >= r.total - 1) {
      mlPlayStop();
      mlplSync();
      return;
    }
    mlplGo(mlpl.k + 1);
    mlpl.timer = setTimeout(tick, r.cfg.model === "nn" ? 260 : 520);
  };
  if (mlpl.k >= r.total - 1) mlplGo(0, true);
  mlpl.timer = setTimeout(tick, 300);
}
function mlplSync() {
  const r = mlpl.run;
  if (!mlpl.bar || !r) return;
  const cp = r.cps[mlpl.k];
  mlpl.bar.sync({ k: mlpl.k + 1, n: r.total, playing: mlpl.playing, title: esc3(cp ? r.axis ? `${MLPL_MODELS[r.cfg.model].name}, ${cp.label}` : MLPL_MODELS[r.cfg.model].name : "") });
}
function mlplGo(k, still) {
  const r = mlpl.run;
  if (!r) return;
  k = Math.max(0, Math.min(r.total - 1, k));
  while (r.cps.length <= k && !r.done) r.advance();
  mlpl.k = Math.min(k, r.cps.length - 1);
  const cp = r.cps[mlpl.k], cv = mlpl.host.querySelector(".mlpl-canvas"), html = mlplDraw(r, mlpl.k);
  if (still) {
    if (cv._mlRaf) cancelAnimationFrame(cv._mlRaf);
    cv._mlRaf = 0;
    cv.innerHTML = html;
  } else mlTween(cv, html, 380);
  const last = mlpl.k === r.total - 1, V = mlplVerdict(cp.tr.acc, cp.te.acc), name = MLPL_MODELS[r.cfg.model].name;
  mlpl.host.querySelector(".mlpl-what").innerHTML = last ? V.text : `${esc3(name)}, ${esc3(cp.label)}: <b>${mlPctS(cp.tr.acc, 0)}</b> on the training points, ${mlPctS(cp.te.acc, 0)} on 200 new points.`;
  const why = mlpl.host.querySelector(".mlpl-why"), w = last ? mlplWhy(r, V) : "";
  why.hidden = !w;
  why.innerHTML = w ? `<b>Why</b>${w}` : "";
  mlplSide(r, cp);
  mlplSync();
  if (last) mlplRecord();
}
function mlplWhy(r, V) {
  const s = r.cfg.s, m = r.cfg.model;
  if (m === "knn") return +s.k === 1 ? "With k = 1 every training point owns the space around it, noise included: islands appear around single points." : +s.k >= 51 ? "With many neighbours the vote smooths everything out, and small features of the shape get outvoted." : "Each point is labelled by a vote of its nearest training points.";
  if (m === "tree") return V.kind === "over" ? "A deep tree keeps cutting until each box is pure, so it draws boxes around single noisy points." : V.kind === "under" ? "A shallow tree can only make a few straight cuts." : "Each cut is straight and parallel to an axis, which is why the map is made of boxes.";
  if (m === "forest") return "Each tree sees a different random sample of the points; their votes average away much of the single-tree noise.";
  if (m === "svm") return +s.gamma >= 25 ? "A large γ makes each point influence only a tiny area: the boundary wraps around single points." : +s.gamma <= 0.2 ? "A small γ makes every point reach far, so the boundary stays smooth, almost straight." : `${r.svm.sv.length} of the ${r.D.X.length} training points are support vectors: only they shape the boundary.`;
  if (m === "logistic") return s.feat === "raw" ? "Logistic regression on x₁ and x₂ can only draw a straight line. Try adding squares and x₁x₂ on circles or XOR." : "With squares and x₁x₂ as extra features, the straight line in that bigger space becomes a curve (an ellipse or hyperbola) here.";
  const bi = r.cps.reduce((b, q, i) => q.te.acc > r.cps[b].te.acc ? i : b, 0), best = r.cps[bi], fin = r.cps[r.cps.length - 1];
  const peak = best.te.acc - fin.te.acc >= 0.015 ? ` The score on new points peaked at ${mlPctS(best.te.acc, 0)} at ${best.label} and then fell: training longer made it worse.` : "";
  return (V.kind === "over" ? "Many weights and long training on few points: the network bends around the noise. Try dropout, fewer epochs or more points." : V.kind === "under" ? "Too few neurons, too low a learning rate or too few epochs to bend the boundary into this shape." : "Enough neurons to follow the shape, and the score on new points kept up with the training score.") + peak;
}
function mlplSide(r, cp) {
  const host = mlpl.host, c = cp.te.c, n = c.tp + c.tn + c.fp + c.fn;
  host.querySelector(".mlpl-calc").innerHTML = [
    `new points: ${c.tp} + ${c.tn} right, ${c.fp} + ${c.fn} wrong`,
    `test accuracy = (${c.tp} + ${c.tn}) / ${n} = ${mlPctS(cp.te.acc, 1)}`,
    `training accuracy = ${Math.round(cp.tr.acc * r.D.X.length)} / ${r.D.X.length} = ${mlPctS(cp.tr.acc, 1)}`,
    `gap = ${mlPctS(cp.tr.acc, 1)} − ${mlPctS(cp.te.acc, 1)} = ${mlNum((cp.tr.acc - cp.te.acc) * 100, 1)} points`,
    `log loss on new points = ${mlNum(cp.te.loss, 3)}`
  ].map((x) => `<code>${esc3(x)}</code>`).join("");
  const V = mlplVerdict(cp.tr.acc, cp.te.acc), M = host.querySelector(".mlpl-met");
  M.innerHTML = [["Training points", mlPctS(cp.tr.acc, 0)], ["New points", mlPctS(cp.te.acc, 0), V.tone], ["Gap", `${mlNum((cp.tr.acc - cp.te.acc) * 100, 1)} points`, V.kind === "over" ? "bad" : ""]].map(([k, v, t]) => `<div class="${t ? "t-" + t : ""}"><dt>${esc3(k)}</dt><dd class="tnum">${esc3(v)}</dd></div>`).join("");
  if (typeof dbBump === "function") dbBump(M);
  if (mlpl.ch && typeof mlChGoal === "function") mlChGoal(r, cp);
}
function mlplDraw(r, k) {
  const cp = r.cps[k], b = MLPL_SETS[r.cfg.set].box, P = mlPlot({ W: 440, H: 420, x: [b[0], b[1]], y: [b[2], b[3]], clip: true, pad: [14, 14, 30, 36] });
  let g = P.axes({ nx: 4, ny: 4, xl: "x₁", yl: "x₂" }) + mlRegion(P, (x, y) => ({ p: cp.prob([x, y]) }), 36);
  g += r.T.X.map((x, i) => P.dot("t" + i, x[0], x[1], "ml-pt t " + ML_CL[r.T.y[i]], 2.6)).join("");
  g += r.D.X.map((x, i) => P.dot("p" + i, x[0], x[1], "ml-pt " + ML_CL[r.D.y[i]] + (r.svm && r.svm.sv.includes(i) ? " alt" : ""), r.D.X.length > 200 ? 3.4 : 4.6)).join("");
  const map = P.svg(g, "The model's answer everywhere") + mlLegend([["a", "class 0"], ["b", "class 1"], ["t", "new points (hollow)"]].concat(r.svm ? [["ring k", "support vector (dark rim)"]] : []));
  const c = cp.te.c, conf = `<div class="mlpl-conf"><p class="ml-cthumbs-t">The 200 new points</p><table class="ml-tab mlpl-cm"><tr><th></th><th>answered 0</th><th>answered 1</th></tr><tr><th>truly 0</th><td class="ok tnum">${c.tn}</td><td class="no tnum">${c.fp}</td></tr><tr><th>truly 1</th><td class="no tnum">${c.fn}</td><td class="ok tnum">${c.tp}</td></tr></table></div>`;
  let curve = "";
  if (r.total > 1) {
    const xs = r.cps.map((q2) => q2.at), last = r.cps[r.cps.length - 1].at, hi = Math.max(last, ...r.axis === "epochs" ? [+r.cfg.s.epochs] : r.axis === "gradient steps" ? [+r.cfg.s.steps] : r.axis === "depth" ? [+r.cfg.s.depth] : [+r.cfg.s.trees]), lo = Math.min(...xs);
    const C = mlPlot({ W: 300, H: 200, x: [lo, Math.max(hi, lo + 1)], y: [0.4, 1], pad: [18, 12, 32, 40] });
    let q = C.axes({ nx: 4, ny: 3, xl: r.axis, yl: "accuracy" });
    const path = (key, cls, f) => `<path data-k="${key}" class="ml-curve ${cls}" d="M${r.cps.slice(0, k + 1).map((p) => C.X(p.at).toFixed(1) + " " + C.Y(Math.max(0.4, f(p))).toFixed(1)).join("L")}"/>`;
    q += path("ctr", "a", (p) => p.tr.acc) + path("cte", "c", (p) => p.te.acc) + C.dot("nowtr", cp.at, Math.max(0.4, cp.tr.acc), "ml-pt a", 4.5) + C.dot("nowte", cp.at, Math.max(0.4, cp.te.acc), "ml-pt c", 4.5);
    curve = C.svg(q, "Accuracy as training goes on") + mlLegend([["line a", "training points"], ["line c", "new points"]]);
  }
  return mlStage([[map, 1.35], [`<div class="mlpl-right">${curve}${conf}</div>`, 1, "ml-pane-html"]]);
}
function mlplRecord() {
  const r = mlpl.run;
  if (!r || r.recorded) return;
  r.recorded = true;
  if (mlpl.ch && typeof mlChJudge === "function") mlChJudge(r);
  const cp = r.cps[r.cps.length - 1], M = MLPL_MODELS[r.cfg.model];
  const set = M.ctl.map((c) => `${c.label.replace(/ \(.*\)/, "")} ${c.opts.find((o) => o[0] === String(r.cfg.s[c.k]))[1]}`).join(", ");
  mlpl.hist.unshift({ cfg: JSON.parse(JSON.stringify(r.cfg)), data: `${MLPL_SETS[r.cfg.set].name}, ${r.cfg.noise === "mid" ? "medium" : r.cfg.noise} noise, ${r.cfg.n} points, #${r.cfg.seed}`, model: M.name, set, tr: cp.tr.acc, te: cp.te.acc });
  mlpl.hist = mlpl.hist.slice(0, 12);
  mlplHist();
}
function mlplHist() {
  const box = mlpl.host && mlpl.host.querySelector(".mlpl-hist");
  if (!box) return;
  if (!mlpl.hist.length) {
    box.innerHTML = '<p class="nq-none">Finished runs appear here, so you can compare settings.</p>';
    return;
  }
  const best = Math.max(...mlpl.hist.map((h) => h.te));
  box.innerHTML = `<ol class="mlpl-runs">${mlpl.hist.map((h, i) => `<li><button type="button" data-run="${i}" title="Run these settings again"><span class="mlpl-rm">${esc3(h.model)}</span><span class="mlpl-rs">${esc3(h.set)}</span><span class="mlpl-rs">${esc3(h.data)}</span>
    <span class="mlpl-rn tnum">train ${mlPctS(h.tr, 0)} · new <b class="${h.te === best ? "best" : ""}">${mlPctS(h.te, 0)}</b></span></button></li>`).join("")}</ol><button type="button" class="btn sm" data-clear>Clear the list</button>`;
  box.querySelectorAll("[data-run]").forEach((b) => b.onclick = () => {
    const h = mlpl.hist[+b.dataset.run].cfg;
    Object.assign(mlpl, { set: h.set, noise: h.noise, n: String(h.n), seed: h.seed, model: h.model });
    mlpl.s[h.model] = { ...h.s };
    mlplControls();
    mlplNew();
  });
  box.querySelector("[data-clear]").onclick = () => {
    mlpl.hist = [];
    mlplHist();
  };
}
window.LR_ML_PLAY = { state: mlpl, run: mlplRun, data: mlplData, verdict: mlplVerdict, models: MLPL_MODELS, sets: MLPL_SETS, metrics: mlplMetrics, meets: mlplMeets, start: mlplChStart };

// src/js/52-ml-9c-interview.js
import { lrPremOpen as lrPremOpen2 } from "lr-shell";
import { esc as esc4 } from "lr-shell";
import { cxInline, cxRef } from "lr-shell";
var mli = { lvl: "all", area: "all", open: {} };
var MLI_LV = ["Junior", "Mid-level", "Senior"];
var MLI_RATES = [["good", "I had it"], ["part", "Partly"], ["miss", "Missed it"]];
function mliState() {
  const R = iqJ(IQ_RATE), A = iqJ(IQ_ANS), out = {};
  ML_INTERVIEW.forEach((q) => {
    if (R[q.id] || A[q.id]) out[q.id] = Object.assign({}, A[q.id], R[q.id] ? { r: R[q.id].r } : {});
  });
  return out;
}
function mliSave(id, patch) {
  if (patch.r) iqSet(IQ_RATE, id, () => ({ r: patch.r, at: Date.now() }));
  const rest = Object.assign({}, patch);
  delete rest.r;
  if (Object.keys(rest).length) iqSet(IQ_ANS, id, (cur) => Object.assign({}, cur, rest));
}
var mliSee = (ref) => {
  const [k, id] = ref.split("/");
  const r = k === "ml" || k === "mlx" ? cxRef(k, id) : null;
  return r ? { ref, t: (k === "ml" ? "Lesson: " : "Exercise: ") + r.t, go: r.go } : null;
};
function mliCard(q, s) {
  const open = !!mli.open[q.id], ticks = s.ticks || [], see = (q.see || []).map(mliSee).filter(Boolean);
  return `<article class="sqi-q${open ? " open" : ""}" id="mli-${q.id}">
    <button type="button" class="sqi-h" data-mliopen="${q.id}" aria-expanded="${open}"><span class="sqp-lv ${q.level === "Junior" ? "easy" : q.level === "Senior" ? "hard" : "medium"}">${esc4(q.level)}</span><span class="t">${cxInline(q.q)}</span><span class="r">${s.r ? esc4((MLI_RATES.find((x) => x[0] === s.r) || [])[1] || "") : ""}</span></button>
    ${open ? `<div class="sqi-b">
      <textarea class="sqi-ans" data-mlians="${q.id}" rows="3" placeholder="Your answer, in your own words (stays in this browser)">${esc4(s.t || "")}</textarea>
      ${s.shown ? `<div class="sqi-a">${String(q.answer).trim().split(/\n\s*\n/).map((x) => `<p>${cxInline(x.trim())}</p>`).join("")}
        <p class="sqi-sub">Did you cover…</p><ul class="sqi-pts">${q.points.map((p, i) => `<li><label><input type="checkbox" data-mlitick="${q.id}" value="${i}" ${ticks.includes(i) ? "checked" : ""}> ${cxInline(p)}</label></li>`).join("")}</ul>
        <p class="sqi-trap"><b>Common trap</b> ${cxInline(q.trap)}</p>
        <p class="sqi-fu"><b>Likely follow-up</b> ${cxInline(q.follow)}</p>
        ${see.length ? `<p class="sqi-see">${see.map((x) => `<button type="button" class="ds-tb" data-mlisee="${esc4(x.ref)}">${esc4(x.t)}</button>`).join(" ")}</p>` : ""}
        <div class="sqi-rate" role="group" aria-label="How did you do?">${MLI_RATES.map(([k, t]) => `<button type="button" class="ds-tb" data-mlirate="${q.id}" data-r="${k}" aria-pressed="${s.r === k}">${t}</button>`).join("")}</div></div>` : `<button type="button" class="btn sm" data-mlishow="${q.id}">Show a strong answer</button>`}
    </div>` : ""}</article>`;
}
function mliList() {
  const st = mliState(), areas = [...new Set(ML_INTERVIEW.map((q) => q.area))];
  const list = ML_INTERVIEW.filter((q) => (mli.lvl === "all" || q.level === mli.lvl) && (mli.area === "all" || q.area === mli.area));
  const rated = ML_INTERVIEW.filter((q) => st[q.id] && st[q.id].r).length, good = ML_INTERVIEW.filter((q) => st[q.id] && st[q.id].r === "good").length;
  const groups = areas.map((a) => {
    const qs = list.filter((q) => q.area === a);
    return qs.length ? `<section class="sqi-g"><h2>${esc4(a)} <small>${qs.length}</small></h2>${qs.map((q) => mliCard(q, st[q.id] || {})).join("")}</section>` : "";
  }).join("");
  return `<div class="sqp-top"><p class="sqp-lede">${ML_INTERVIEW.length} questions from junior to senior, from the basics to models in production. Answer out loud or in the box first, then open the strong answer, tick what you covered and rate yourself.${rated ? ` <b>${good} of ${rated} rated "I had it".</b>` : ""}</p>
    <div class="sqp-f" role="group" aria-label="Level">${[["all", "All levels"], ...MLI_LV.map((l) => [l, l])].map(([k, t]) => `<button type="button" class="ds-tb" data-mlilv="${k}" aria-pressed="${mli.lvl === k}">${t}</button>`).join("")}</div>
    <div class="sqp-f" role="group" aria-label="Area">${[["all", "All areas"], ...areas.map((a) => [a, a])].map(([k, t]) => `<button type="button" class="ds-tb" data-mliarea="${esc4(k)}" aria-pressed="${mli.area === k}">${esc4(t)}</button>`).join("")}</div></div>
    ${groups || '<p class="sq-muted">No questions match these filters.</p>'}`;
}
function mlInterviewRender(root) {
  if (!root) return;
  const y = window.scrollY;
  root.innerHTML = `<div class="sqi mli">${mliList()}</div>`;
  const redo = () => {
    mlInterviewRender(root);
    window.scrollTo(0, y);
  };
  root.querySelectorAll("[data-mlilv]").forEach((b) => b.onclick = () => {
    mli.lvl = b.dataset.mlilv;
    redo();
  });
  root.querySelectorAll("[data-mliarea]").forEach((b) => b.onclick = () => {
    mli.area = b.dataset.mliarea;
    redo();
  });
  root.querySelectorAll("[data-mliopen]").forEach((b) => b.onclick = () => {
    const id = b.dataset.mliopen, go = () => {
      mli.open[id] = !mli.open[id];
      redo();
    };
    if (!lrPremOpen2(ML_INTERVIEW.find((q) => q.id === id), go)) go();
  });
  root.querySelectorAll("[data-mlishow]").forEach((b) => b.onclick = () => {
    mliSave(b.dataset.mlishow, { shown: true });
    redo();
  });
  root.querySelectorAll("[data-mlians]").forEach((t) => t.onchange = () => mliSave(t.dataset.mlians, { t: t.value }));
  root.querySelectorAll("[data-mlitick]").forEach((c) => c.onchange = () => {
    const id = c.dataset.mlitick, cur = (iqJ(IQ_ANS)[id] || {}).ticks || [], v = +c.value;
    mliSave(id, { ticks: c.checked ? [.../* @__PURE__ */ new Set([...cur, v])].sort((a, b) => a - b) : cur.filter((x) => x !== v) });
  });
  root.querySelectorAll("[data-mlirate]").forEach((b) => b.onclick = () => {
    mliSave(b.dataset.mlirate, { r: b.dataset.r });
    redo();
  });
  root.querySelectorAll("[data-mlisee]").forEach((b) => b.onclick = () => {
    const x = mliSee(b.dataset.mlisee);
    if (x) x.go();
  });
}
window.LR_ML_INTERVIEW = { ids: () => ML_INTERVIEW.map((q) => q.id), state: mli };

// src/js/52-ml-9-page.js
var mlInputsOpen = false;
var MLD = ML_DATA;
var ML_LES = {};
MLD.lessons.forEach((L) => ML_LES[L.id] = L);
var ML_TRACKS = MLD.tracks.filter((t) => !t.ref);
var ML_ORDER = ML_TRACKS.flatMap((t) => t.lessons);
var mlTrackOf = (id) => ML_TRACKS.find((t) => t.lessons.includes(id));
var ml = { tab: "learn", chId: null, id: null, ch: "story", focus: false, open: {}, q: "", player: null, quiz: null };
var mlP = (id) => {
  try {
    return JSON.parse(store2.get("lr.ml." + id) || "null") || {};
  } catch (e) {
    return {};
  }
};
var mlSave = (id, f) => {
  const p = mlP(id);
  f(p);
  p.at = Date.now();
  store2.set("lr.ml." + id, JSON.stringify(p));
};
var mlDone = (id) => !!mlP(id).watched;
function mlDwell(st) {
  const n = String(st.note || "").replace(/<[^>]+>/g, "").length;
  return Math.max(1500, Math.min(4200, 1e3 + n * 26));
}
function mlPlayer(host, simId, o = {}) {
  const S = ML_SIMS[simId];
  const P = { S, id: simId, p: {}, run: null, i: 0, play: false, timer: 0, alive: true, err: "" };
  S.controls.forEach((c) => P.p[c.k] = c.def);
  Object.assign(P.p, o.p || {});
  const q = (s) => host.querySelector(s);
  P.compute = () => {
    try {
      P.run = S.run(P.p);
      P.err = "";
    } catch (e) {
      P.err = e.message;
      P.run = { steps: [{ note: "These inputs could not run: " + esc5(e.message), view: null }] };
    }
    P.i = Math.min(P.i, P.run.steps.length - 1);
  };
  P.stop = () => {
    clearTimeout(P.timer);
    P.play = false;
    P.syncPlay();
  };
  P.kill = () => {
    P.stop();
    P.alive = false;
  };
  P.start = () => {
    if (!P.alive) return;
    if (P.i >= P.run.steps.length - 1) P.go(0, true);
    P.play = true;
    P.syncPlay();
    P.tick();
  };
  P.tick = () => {
    clearTimeout(P.timer);
    if (!P.play) return;
    P.timer = setTimeout(() => {
      if (!P.play || !P.alive) return;
      if (P.i < P.run.steps.length - 1) {
        P.go(P.i + 1);
        P.tick();
      } else P.stop();
    }, mlDwell(P.run.steps[P.i]));
  };
  P.syncPlay = () => {
    if (P.bar && P.run) P.bar.sync({ k: P.i + 1, n: P.run.steps.length, playing: P.play });
  };
  P.set = (patch) => {
    Object.assign(P.p, patch);
    P.compute();
    P.drawControls();
    P.go(0, true);
    if (!dsReduce()) P.start();
    if (o.onSet) o.onSet(P);
  };
  P.go = (i, still) => {
    if (!P.alive) return;
    const steps = P.run.steps;
    P.i = Math.max(0, Math.min(steps.length - 1, i));
    const st = steps[P.i];
    const cv = q(".ml-canvas");
    let html = "";
    try {
      html = st.view == null ? `<p class="nq-err">${esc5(P.err || "Nothing to show.")}</p>` : S.draw(st.view, P.p);
    } catch (e) {
      html = `<p class="nq-err">${esc5(e.message)}</p>`;
    }
    if (still) {
      if (cv._mlRaf) cancelAnimationFrame(cv._mlRaf);
      cv._mlRaf = 0;
      cv.innerHTML = html;
    } else mlTween(cv, html, 700);
    q(".ml-what").innerHTML = st.note;
    const why = q(".ml-why");
    why.hidden = !st.why;
    why.innerHTML = st.why ? `<b>Why</b>${st.why}` : "";
    P.syncPlay();
    P.side(st);
    if (o.onStep) o.onStep(P, st);
    if (P.i === steps.length - 1 && o.onEnd) o.onEnd(P);
  };
  P.side = (st) => {
    const C = q(".ml-calc"), M = q(".ml-met"), D = q(".ml-deep");
    if (!C) return;
    C.innerHTML = (st.calc || []).length ? st.calc.map((x) => `<code>${esc5(x)}</code>`).join("") : '<p class="nq-none">Nothing to calculate in this step.</p>';
    const mets = st.metrics || [];
    M.innerHTML = mets.length ? mets.map(([k, v, tone]) => `<div class="${tone ? "t-" + tone : ""}"><dt>${esc5(k)}</dt><dd class="tnum">${esc5(v)}</dd></div>`).join("") : '<p class="nq-none">No numbers for this step.</p>';
    if (typeof dbBump === "function") dbBump(M);
    D.hidden = !st.deep;
    D.innerHTML = st.deep ? `<div class="al-ph"><span>Under the hood</span></div><p>${st.deep}</p>` : "";
  };
  P.drawControls = () => {
    const box = q(".nq-ctls");
    if (!box) return;
    box.innerHTML = S.controls.map((c) => {
      const v = P.p[c.k];
      if (c.type === "seg") return `<div class="nq-c"><span class="nq-cl">${esc5(c.label)}</span><div class="seg nq-seg" role="radiogroup" aria-label="${esc5(c.label)}">${c.opts.map(([x, t]) => `<button type="button" role="radio" data-c="${c.k}" data-v="${esc5(x)}" aria-checked="${String(v) === String(x)}">${esc5(t)}</button>`).join("")}</div></div>`;
      if (c.type === "range") return `<label class="nq-c nq-cr"><span class="nq-cl">${esc5(c.label)} <b class="tnum">${esc5(c.fmt ? c.fmt(v) : v)}</b></span><input type="range" data-c="${c.k}" min="${c.min}" max="${c.max}" step="${c.step || 1}" value="${v}"></label>`;
      return `<label class="nq-c"><span class="nq-cl">${esc5(c.label)}</span><select data-c="${c.k}">${c.opts.map(([x, t]) => `<option value="${esc5(x)}"${String(v) === String(x) ? " selected" : ""}>${esc5(t)}</option>`).join("")}</select></label>`;
    }).join("") + `<button type="button" class="btn sm nq-reset" data-reset>Reset the inputs</button>`;
    box.querySelector("[data-reset]").onclick = () => P.act("reset");
    box.querySelectorAll("button[data-c]").forEach((b) => b.onclick = () => {
      const c = S.controls.find((x) => x.k === b.dataset.c);
      P.set({ [c.k]: typeof c.def === "number" ? +b.dataset.v : b.dataset.v });
    });
    box.querySelectorAll('input[type="range"]').forEach((r) => {
      r.oninput = () => {
        const c = S.controls.find((x) => x.k === r.dataset.c);
        r.previousElementSibling.querySelector("b").textContent = c.fmt ? c.fmt(+r.value) : r.value;
      };
      r.onchange = () => P.set({ [r.dataset.c]: +r.value });
    });
    box.querySelectorAll("select").forEach((s) => s.onchange = () => {
      const c = S.controls.find((x) => x.k === s.dataset.c);
      P.set({ [c.k]: typeof c.def === "number" ? +s.value : s.value });
    });
  };
  P.render = () => {
    const E = ML_ENGINES[S.engine];
    host.innerHTML = `<div class="ds-ws nq-ws ml-ws${o.compact ? " compact" : ""}">
      <section class="ds-stage nq-stage ml-stage" aria-label="${esc5(S.title)} simulation">
        <div class="ds-stage-top"><span class="nq-model" tabindex="0" aria-describedby="ml-model-${esc5(simId)}">${esc5(E.name)}<span class="nq-model-tip" role="tooltip" id="ml-model-${esc5(simId)}">${esc5(E.real)}</span></span><span class="ds-inp">${esc5(S.title)}</span><span class="spacer"></span>
          ${S.controls.length ? `<button type="button" class="ds-tb" data-a="inputs" aria-expanded="${!o.compact && mlInputsOpen}">${DS_ICON.edit}<span>Inputs</span></button>` : ""}
          ${o.onFocus ? `<button type="button" class="ds-tb" data-a="focus" aria-pressed="${!!o.focused}" title="Hide everything but the simulation (F)">${DS_ICON.focus}<span>Focus</span></button>` : ""}
          <button type="button" class="ds-tb" data-a="full" aria-label="Full screen" title="Full screen">${DS_ICON.full}</button></div>
        ${S.controls.length ? `<div class="nq-ctls"${o.compact || !mlInputsOpen ? " hidden" : ""}></div>` : ""}
        <div class="ml-canvas ds-canvas"></div>
        <div class="ds-say"><div aria-live="polite"><p class="ds-what ml-what"></p><p class="ds-why ml-why" hidden></p></div></div>
        <div class="ds-ctl"></div>
      </section>
      ${o.compact ? "" : `<aside class="ds-side ml-side" aria-label="The maths of this step">
        <section class="al-panel"><div class="al-ph"><span>The calculation</span></div><div class="ml-calc" tabindex="0" aria-label="The arithmetic of this step"></div></section>
        <section class="al-panel"><div class="al-ph"><span>This step in numbers</span></div><dl class="ds-ctr nq-met ml-met"></dl><div class="nq-deep ml-deep" hidden></div></section>
      </aside>`}</div>`;
    host.querySelectorAll("[data-a]").forEach((b) => b.onclick = () => P.act(b.dataset.a, b));
    P.bar = lrSteps2(q(".ds-ctl"), {
      restart: () => P.act("first"),
      back: () => P.act("back"),
      next: () => P.act("fwd"),
      play: () => P.act("play"),
      jump: (k) => {
        P.stop();
        P.go(k - 1);
      },
      name: (k) => P.run && P.run.steps[k - 1] ? String(P.run.steps[k - 1].note || "").replace(/<[^>]+>/g, "").slice(0, 60) : ""
    });
    P.drawControls();
    P.go(P.i, true);
  };
  P.act = (a, b) => {
    if (a === "play") {
      if (P.play) P.stop();
      else P.start();
    } else if (a === "fwd") {
      P.stop();
      P.go(P.i + 1);
    } else if (a === "back") {
      P.stop();
      P.go(P.i - 1);
    } else if (a === "first") {
      P.stop();
      P.go(0);
    } else if (a === "last") {
      P.stop();
      P.go(P.run.steps.length - 1);
    } else if (a === "reset") {
      P.stop();
      S.controls.forEach((c) => P.p[c.k] = c.def);
      Object.assign(P.p, o.p || {});
      P.compute();
      P.drawControls();
      P.go(0, true);
      if (!dsReduce()) P.start();
    } else if (a === "inputs") {
      const box = q(".nq-ctls");
      box.hidden = !box.hidden;
      b.setAttribute("aria-expanded", !box.hidden);
      if (!o.compact) mlInputsOpen = !box.hidden;
      if (P.bar) lrFitStage(P.bar.el);
    } else if (a === "focus") {
      if (o.onFocus) o.onFocus();
    } else if (a === "full") {
      const st = q(".ml-stage");
      if (document.fullscreenElement) document.exitFullscreen();
      else if (st.requestFullscreen) st.requestFullscreen().catch(() => {
      });
    }
  };
  P.compute();
  P.render();
  return P;
}
document.addEventListener("keydown", (e) => {
  const P = ml.player;
  if (!P || !P.alive || mode2 !== "learnml" || !document.querySelector("#learnml .ml-stage")) return;
  if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable="true"],.cm-editor,.lr-seg')) return;
  if (e.key === " ") {
    e.preventDefault();
    P.act("play");
  } else if (e.key === "ArrowRight") {
    e.preventDefault();
    P.act("fwd");
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    P.act("back");
  } else if (e.key === "Home") {
    e.preventDefault();
    P.act("first");
  } else if (e.key === "End") {
    e.preventDefault();
    P.act("last");
  } else if ((e.key === "f" || e.key === "F") && ml.id) {
    e.preventDefault();
    mlFocus(!ml.focus);
  }
});
function mlLive(el, o = {}) {
  if (!el) return;
  const S = ML_SIMS["gradient-descent"];
  let seed = 3, run = null, i = 0;
  const fresh = () => {
    const p2 = {};
    S.controls.forEach((c) => p2[c.k] = c.def);
    p2.seed = seed;
    p2.w0 = [-1, 4, -2, 0][seed % 4];
    p2.b0 = [10, -4, 12, 6][seed % 4];
    run = S.run(p2);
    i = 0;
    seed = seed % 12 + 1;
    return p2;
  };
  let p = fresh();
  const paint = (still) => {
    const st = run.steps[i];
    const h = `${o.title ? `<p class="ml-live-t">${esc5(o.title)}</p>` : ""}${S.draw(Object.assign({}, st.view, { mini: !o.full }), p)}<p class="ml-live-n tnum">step ${st.view.i} · loss ${mlNum(st.view.losses[st.view.losses.length - 1], 2)}</p>`;
    if (still) el.innerHTML = h;
    else mlTween(el, h, 700);
  };
  el.classList.add("ml-live");
  paint(true);
  if (dsReduce()) return;
  const tick = () => {
    if (!document.contains(el)) return;
    i++;
    if (i >= run.steps.length) {
      p = fresh();
      paint(true);
    } else paint(false);
    setTimeout(tick, i >= run.steps.length - 1 ? 2400 : 1100);
  };
  setTimeout(tick, 1100);
}
function mlCounts() {
  return { all: ML_ORDER.length, done: ML_ORDER.filter(mlDone).length };
}
function mlNext() {
  const last = ML_ORDER.map((id2) => [id2, mlP(id2).at || 0]).filter((x) => x[1]).sort((a, b) => b[1] - a[1])[0];
  if (last && !mlDone(last[0])) return { id: last[0], why: "Continue where you left off" };
  const id = ML_ORDER.find((x) => !mlDone(x));
  return id ? { id, why: last ? "Next lesson" : "Start here" } : null;
}
function mlRows(t) {
  const qq = ml.q.trim().toLowerCase();
  return t.lessons.map((id) => ML_LES[id]).filter((L) => !qq || L.title.toLowerCase().includes(qq) || (L.tags || []).some((x) => x.includes(qq))).map((L) => {
    const st = mlDone(L.id) ? "done" : mlP(L.id).ch ? "started" : "new";
    const ico = st === "done" ? `<span class="ds-st done" aria-label="Complete">${DS_ICON.check}</span>` : st === "started" ? '<span class="ds-st started" aria-label="Started"></span>' : '<span class="ds-st" aria-label="Not started"></span>';
    return `<li class="ds-t db-tile"><button type="button" data-les="${L.id}"><span class="db-thumb" data-thumb="${L.id}"></span><span class="db-tile-f">${ico}<span class="ds-tn">${esc5(L.title)}</span><span class="ds-tl">${esc5(L.level)}</span></span></button></li>`;
  }).join("");
}
function mlIndex() {
  return `<div class="ds-learn db-learn">
    <label class="ds-search">${DS_ICON.search}<input type="search" id="ml-q" placeholder="Find a topic, like gradient or Bayes" value="${esc5(ml.q)}" autocomplete="off"></label>
    <ol class="ds-mods">${MLD.tracks.map((t, i) => {
    const rows = mlRows(t);
    if (ml.q && !rows) return "";
    const open = ml.q || ml.open[t.id] || ml.open[t.id] === void 0 && i === 0, done = t.lessons.filter(mlDone).length;
    return `<li class="ds-mod${open ? " open" : ""}${t.ref ? " ds-ref" : ""}"><button type="button" class="ds-mh" data-mod="${t.id}" aria-expanded="${!!open}">${lrRing("ds-mn", t.ref ? "ref" : String(i + 1).padStart(2, "0"), done, t.lessons.length)}<span class="ds-mt"><b>${esc5(t.title)}</b><span>${esc5(t.blurb)}</span></span>
        <span class="ds-mc"><span class="tnum">${done}/${t.lessons.length}</span> lessons</span><svg class="ico ds-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
        <ul class="ds-topics db-tiles" ${open ? "" : "hidden"}>${rows}</ul></li>`;
  }).join("")}</ol></div>`;
}
var ML_THUMB = {};
function mlThumbs(box) {
  const els = [...box.querySelectorAll("[data-thumb]")];
  const one = () => {
    const el = els.shift();
    if (!el) return;
    if (!document.contains(el)) return;
    const id = el.dataset.thumb, L = ML_LES[id], S = L && ML_SIMS[L.sim];
    if (S) {
      if (!(id in ML_THUMB)) {
        try {
          const p = {};
          S.controls.forEach((c) => p[c.k] = c.def);
          const r = S.run(p);
          const st = r.steps[Math.floor((r.steps.length - 1) * 2 / 3)];
          ML_THUMB[id] = S.draw(st.view, p);
        } catch (e) {
          ML_THUMB[id] = "";
        }
      }
      if (ML_THUMB[id]) el.innerHTML = `<div class="db-thumb-in ml-thumb" aria-hidden="true" inert>${ML_THUMB[id]}</div>`;
    }
    setTimeout(one, 0);
  };
  setTimeout(one, 30);
}
function mlWireIndex(box) {
  box.querySelectorAll("[data-les]").forEach((b) => b.onclick = () => mlOpen(b.dataset.les));
  box.querySelectorAll("[data-mod]").forEach((b) => b.onclick = () => {
    const li = b.parentElement, ul = li.querySelector(".ds-topics");
    ml.open[b.dataset.mod] = ul.hidden;
    ul.hidden = !ml.open[b.dataset.mod];
    li.classList.toggle("open", !ul.hidden);
    b.setAttribute("aria-expanded", !ul.hidden);
    if (!ul.hidden) mlThumbs(li);
  });
  const qi = box.querySelector("#ml-q");
  if (qi) qi.oninput = () => {
    ml.q = qi.value;
    const pos = qi.selectionStart;
    renderMl();
    const n = $("#ml-q");
    n.focus();
    n.setSelectionRange(pos, pos);
  };
}
var ML_GUIDE = [["story", "Story"], ["try", "Try it"], ["real", "Code"], ["uses", "In ML"], ["test", "Quiz"]];
function mlOpen(id, ch) {
  if (!ML_LES[id]) return;
  if (typeof lrMark === "function") lrMark("learnml", id);
  ml.tab = "learn";
  ml.id = id;
  ml.ch = ML_GUIDE.some((c) => c[0] === ch) ? ch : "story";
  if (mode2 !== "learnml") setMode2("learnml");
  else {
    renderMl();
    routeSync2();
  }
  scrollTo(0, 0);
}
function mlRenderLesson() {
  const L = ML_LES[ml.id], t = mlTrackOf(L.id), k = ML_ORDER.indexOf(L.id), box = $("#learnml");
  box.innerHTML = `<div class="ds-lesson nq-lesson ml-lesson${ml.focus ? " focus" : ""}">
    <div class="lr-subbar ds-sub"><button type="button" class="lr-back" id="ml-back">${DS_ICON.back}All Machine Learning lessons</button><span class="lr-crumb">${esc5(t.title)} · ${t.lessons.indexOf(L.id) + 1} of ${t.lessons.length}</span><span class="spacer"></span>
      <div class="lr-pn"><button type="button" class="lr-pn-b" id="ml-pl" ${k > 0 ? "" : "disabled"}>${DS_ICON.prev}<span>Previous lesson</span></button><button type="button" class="lr-pn-b" id="ml-nl" ${k < ML_ORDER.length - 1 ? "" : "disabled"}><span>Next lesson</span>${DS_ICON.next}</button></div></div>
    <div class="ds-desk">
      <div class="ds-guide" id="ml-guide" aria-label="Understand the concept">
        <header class="ds-lh"><p class="ds-lv">${esc5(L.level)} · ${esc5(t.title)}${dsAfter(L)}</p><h1>${esc5(L.title)}</h1></header>
        <div class="ds-basics"><section><h2>In one sentence</h2><p>${esc5(L.what)}</p></section><section><h2>In everyday terms</h2><p>${esc5(L.analogy)}</p></section></div>
        <section class="ds-now" id="ml-now" aria-label="Why this step" aria-live="polite"></section>
        <div class="ds-gpart"><div class="ds-gtabs" role="tablist" aria-label="Lesson guide"></div><div class="ds-chbody" id="ml-chbody" role="tabpanel"></div><div class="ds-chnav" id="ml-chnav"></div></div>
      </div>
      <main class="ds-centre" id="ml-main" aria-label="Live simulation"><div class="ds-ctop"><button type="button" class="ds-tb ds-unfocus" id="ml-unfocus" ${ml.focus ? "" : "hidden"}>${DS_ICON.side}<span>Show the guide</span></button></div><div id="ml-player"></div></main>
    </div></div>`;
  const on = (s, f) => {
    const b = box.querySelector(s);
    if (b) b.onclick = f;
  };
  on("#ml-back", () => mlGo());
  on("#ml-pl", () => mlOpen(ML_ORDER[k - 1]));
  on("#ml-nl", () => mlOpen(ML_ORDER[k + 1]));
  on("#ml-unfocus", () => mlFocus(false));
  mlCentre(L);
  mlGuide(L);
}
function mlFocus(on) {
  ml.focus = on;
  const les = $("#learnml .ml-lesson");
  if (!les) return;
  les.classList.toggle("focus", on);
  const u = $("#ml-unfocus");
  if (u) u.hidden = !on;
  const b = $('#ml-player [data-a="focus"]');
  if (b) b.setAttribute("aria-pressed", on);
}
function mlCentre(L) {
  if (ml.player) ml.player.kill();
  ml.player = mlPlayer($("#ml-player"), L.sim, {
    focused: ml.focus,
    onFocus: () => mlFocus(!ml.focus),
    onStep: (P, st) => {
      const el = $("#ml-now");
      if (el) el.innerHTML = `<p class="ds-now-h"><span>Why this step</span><span class="tnum">${P.i + 1} of ${P.run.steps.length}</span></p><p class="ds-now-w">${st.note}</p>${st.why ? `<p class="ds-now-y">${st.why}</p>` : ""}`;
    },
    onEnd: () => {
      if (!mlP(L.id).watched) mlSave(L.id, (p) => {
        p.watched = 1;
      });
    }
  });
  kitGuessGate(ml.player, $("#ml-player"), (P) => P.run.steps.length > 2 ? kitQuizGuess(L.quiz, Math.max(1, Math.floor((P.run.steps.length - 1) / 2))) : null);
}
function mlGuide(L) {
  const box = $("#learnml"), ci = ML_GUIDE.findIndex((c) => c[0] === ml.ch), k = ML_ORDER.indexOf(L.id);
  mlSave(L.id, (p) => {
    p.ch = p.ch || {};
    p.ch[ml.ch] = 1;
  });
  const seen = mlP(L.id).ch || {};
  const tabs = box.querySelector(".ds-gtabs");
  tabs.innerHTML = ML_GUIDE.map(([c, t]) => `<button type="button" role="tab" id="ml-gt-${c}" class="ds-gtab${seen[c] ? " seen" : ""}" data-ch="${c}" aria-selected="${c === ml.ch}" aria-controls="ml-chbody" tabindex="${c === ml.ch ? 0 : -1}">${t}</button>`).join("");
  box.querySelector("#ml-chbody").setAttribute("aria-labelledby", "ml-gt-" + ml.ch);
  box.querySelector("#ml-chnav").innerHTML = `${ci > 0 ? `<button type="button" class="btn sm" data-ch="${ML_GUIDE[ci - 1][0]}">${DS_ICON.prev}${ML_GUIDE[ci - 1][1]}</button>` : "<span></span>"}
    ${ci < ML_GUIDE.length - 1 ? `<button type="button" class="btn sm" data-ch="${ML_GUIDE[ci + 1][0]}">${ML_GUIDE[ci + 1][1]} ${DS_ICON.next}</button>` : k < ML_ORDER.length - 1 ? `<button type="button" class="btn sm" id="ml-nl2">Next lesson ${DS_ICON.next}</button>` : ""}`;
  const go = (c) => {
    ml.ch = c;
    mlGuide(L);
    routeSync2();
    const g = box.querySelector("#ml-guide"), part = box.querySelector(".ds-gpart");
    if (g && !dsNarrow()) g.scrollTop = Math.min(g.scrollTop, part.offsetTop - 8);
    else {
      const t = box.querySelector(".ds-gtabs");
      if (t && t.getBoundingClientRect().top < 48) t.scrollIntoView({ block: "start" });
    }
  };
  box.querySelectorAll(".ds-gpart [data-ch]").forEach((b) => b.onclick = () => {
    go(b.dataset.ch);
    if (b.getAttribute("role") === "tab") box.querySelector("#ml-gt-" + ml.ch).focus();
  });
  const nl = box.querySelector("#ml-nl2");
  if (nl) nl.onclick = () => mlOpen(ML_ORDER[k + 1]);
  const T = [...tabs.querySelectorAll('[role="tab"]')];
  T.forEach((t, i) => t.onkeydown = (e) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    go(T[(i + d + T.length) % T.length].dataset.ch);
    box.querySelector("#ml-gt-" + ml.ch).focus();
  });
  ML_CHAPTER[ml.ch](L, box.querySelector("#ml-chbody"));
}
var mlPara = (s) => String(s).split(/\n\s*\n/).map((x) => `<p>${esc5(x.trim())}</p>`).join("");
var ML_CHAPTER = {
  story(L, el) {
    const n = (i, t) => `<span class="ds-kick"><span class="ds-sn tnum">${i}</span>${t}</span>`;
    el.innerHTML = `<div class="ds-read ds-story">
      <section class="ds-card ds-q1">${n(1, "The problem")}<p class="ds-lead">${esc5(L.problem)}</p></section>
      <section class="ds-card ds-limit">${n(2, "Why it matters")}${mlPara(L.why)}</section>
      <section class="ds-card">${n(3, "The idea")}${mlPara(L.idea)}</section>
      <section class="ds-card">${n(4, "What to watch in the simulation")}<ul class="ds-goals">${L.watch.map((w) => `<li>${esc5(w)}</li>`).join("")}</ul></section></div>`;
  },
  try(L, el) {
    el.innerHTML = `<div class="ds-read"><section class="ds-card"><span class="ds-kick">Change the inputs and watch what changes</span><p class="ds-note">Each button sets the simulation's inputs and plays it again from the start.</p>
      <ol class="nq-tries">${L.tries.map((x, i) => `<li><p>${esc5(x.say)}</p><button type="button" class="btn sm" data-try="${i}">${DS_ICON.play}Try it</button>${x.see ? `<p class="nq-see"><b>What you should see.</b> ${esc5(x.see)}</p>` : ""}</li>`).join("")}</ol></section>
      <section class="ds-card"><span class="ds-kick">On your own</span><p>${esc5(L.explore)}</p></section></div>`;
    el.querySelectorAll("[data-try]").forEach((b) => b.onclick = () => {
      const x = L.tries[+b.dataset.try];
      if (ml.player && ml.player.alive) {
        ml.player.set(x.set);
        const c = $("#ml-main");
        if (c && dsNarrow()) c.scrollIntoView({ block: "start", behavior: "smooth" });
      }
    });
  },
  real(L, el) {
    el.innerHTML = `<div class="ds-read">${L.real.map((r) => `<section class="ds-card"><span class="ds-kick">${esc5(r.title)}</span>${r.note ? `<p>${esc5(r.note)}</p>` : ""}<pre class="nq-code"><code>${esc5(r.code)}</code></pre>${r.out ? `<p class="nq-lang">Prints</p><pre class="nq-code ml-out"><code>${esc5(r.out)}</code></pre>` : ""}<p class="nq-lang">${esc5(r.lang)}</p></section>`).join("")}
      <p class="ds-note">This is how you would write it with Python's numerical libraries. The simulation calculates the same thing in your browser, and the tests check that both give the same numbers.</p></div>`;
  },
  uses(L, el) {
    el.innerHTML = `<div class="ds-read"><section class="ds-card ds-cheat"><span class="ds-kick">Where machine learning uses this</span><dl>
      <div><dt>You will meet it in</dt><dd><ul>${L.uses.map((x) => `<li>${esc5(x)}</li>`).join("")}</ul></dd></div>
      <div><dt>Common mistakes</dt><dd><ul>${L.mistakes.map((x) => `<li>${esc5(x)}</li>`).join("")}</ul></dd></div></dl></section></div>`;
  },
  test(L, el) {
    const st = ml.quiz && ml.quiz.id === L.id ? ml.quiz : ml.quiz = { id: L.id, ans: {} };
    el.innerHTML = `<div class="ds-read"><section class="ds-card"><span class="ds-kick">Questions (optional)</span><ol class="ds-quiz">${L.quiz.map((x, i) => {
      const a = st.ans[i];
      return `<li><p class="ds-qq">${esc5(x.q)}</p><div class="ds-qo" role="group" aria-label="Answers">${x.opts.map((o, j) => `<button type="button" class="ds-qb${a != null && j === x.a ? " ok" : ""}${a === j && j !== x.a ? " no" : ""}" data-q="${i}" data-o="${j}" ${a != null ? "disabled" : ""}>${esc5(o)}</button>`).join("")}</div>
        ${a != null ? `<p class="ds-qr"><span class="${a === x.a ? "good" : "bad"}">${a === x.a ? "Right." : "Not quite."}</span> ${esc5(x.why)}</p>` : ""}</li>`;
    }).join("")}</ol></section></div>`;
    el.querySelectorAll("[data-q]").forEach((b) => b.onclick = () => {
      st.ans[+b.dataset.q] = +b.dataset.o;
      if (Object.keys(st.ans).length === L.quiz.length && !mlP(L.id).quiz) mlSave(L.id, (s) => {
        s.quiz = { right: L.quiz.filter((x, i) => st.ans[i] === x.a).length, of: L.quiz.length };
      });
      ML_CHAPTER.test(L, el);
    });
  }
};
function mlStop() {
  if (ml.player) ml.player.kill();
  ml.player = null;
  if (typeof mlPlayStop === "function") mlPlayStop();
}
var ML_TABS = [["learn", "Learn", DS_ICON.learn], ["play", "Playground", DS_ICON.flask], ["practice", "Exercises", DS_ICON.code], ["interview", "Interview prep", DS_ICON.check]];
function mlTabReady(k) {
  return k === "learn" || k === "play" && typeof mlPlayRender === "function" || k === "practice" && typeof mlPracticeRender === "function" && (MLD.challenges || []).length > 0 || k === "interview" && typeof mlInterviewRender === "function" && ML_INTERVIEW.length > 0;
}
function mlTab(tab) {
  ml.tab = tab;
  ml.id = null;
  ml.chId = null;
  if (mode2 !== "learnml") setMode2("learnml");
  else {
    renderMl();
    routeSync2();
  }
  scrollTo(0, 0);
}
function mlGo() {
  ml.tab = "learn";
  ml.id = null;
  if (mode2 !== "learnml") setMode2("learnml");
  else {
    renderMl();
    routeSync2();
  }
  scrollTo(0, 0);
}
function renderMl() {
  const box = $("#learnml");
  if (!box) return;
  mlStop();
  if (!mlTabReady(ml.tab)) ml.tab = "learn";
  if (ml.tab === "learn" && ml.id && ML_LES[ml.id]) {
    const b = ML_LES[ml.id]._b, id = ml.id;
    if (b && !lrHas(b)) return lrWith(b, () => {
      if (mode2 === "learnml" && ml.tab === "learn" && ml.id === id) renderMl();
    });
    return mlRenderLesson();
  }
  const c = mlCounts(), nx = mlNext();
  const lede = "From the maths you need to models that learn. Every lesson trains or calculates for real in your browser: change the data, the settings or the starting point and watch what happens.";
  const facts = [[MLD.lessons.length, "lessons"], [ML_TRACKS.length, ML_TRACKS.length === 1 ? "track" : "tracks"]];
  const tabs = ML_TABS.filter((t) => mlTabReady(t[0])), learn = ml.tab === "learn";
  const head = learn ? dbHero({
    id: "ml-hero-v",
    kick: "Course 1 · AI and ML",
    title: "Machine Learning, from the maths up",
    lede,
    facts,
    done: c.done,
    all: c.all,
    next: nx ? { attr: `data-les="${nx.id}"`, text: `${nx.why}: ${ML_LES[nx.id].title}` } : null
  }) : `<header class="ds-head"><h1>Machine Learning</h1><p class="ds-lede">${ml.tab === "interview" ? "Interview prep: questions from junior to senior. Answer first, then compare with a strong answer, tick what you covered and rate yourself." : ml.tab === "practice" ? "Exercises: Playground challenges where a goal must hold on a second sample, and code exercises where you write the maths in Python and real tests check it." : "Pick the data and the model, change the settings and watch it train. Every run is real, seeded and repeatable."}</p></header>`;
  box.innerHTML = `<div class="lr-subbar nq-hubbar">${lrAreaBack("ai")}</div><div class="ds-in db-mod ml-mod">${head}
    ${tabs.length > 1 ? `<nav class="ds-tabs" role="tablist" aria-label="Machine Learning sections">${tabs.map(([k, t, i]) => `<button type="button" role="tab" class="ds-tab" data-tab="${k}" aria-selected="${ml.tab === k}">${i}<span>${t}</span></button>`).join("")}</nav>` : ""}
    <div class="ds-body">${learn ? mlIndex() : '<div id="ml-root"></div>'}</div></div>`;
  box.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => mlTab(b.dataset.tab));
  if (typeof dsTabKeys === "function") dsTabKeys(box);
  if (ml.tab === "play") {
    if (typeof mlChLeave === "function") mlChLeave();
    mlPlayRender($("#ml-root"));
    return;
  }
  if (ml.tab === "interview") {
    if (typeof mlChLeave === "function") mlChLeave();
    mlInterviewRender($("#ml-root"));
    return;
  }
  if (ml.tab === "practice") {
    if (!ml.chId && typeof mlChLeave === "function") mlChLeave();
    mlPracticeRender($("#ml-root"));
    return;
  }
  mlWireIndex(box);
  const hb = box.querySelector(".db-hero [data-les]");
  if (hb) hb.onclick = () => mlOpen(hb.dataset.les);
  mlLive($("#ml-hero-v"), { title: "Live: a line learning from twelve points" });
  mlThumbs(box);
}
PAGES.learnml = {
  el: "#learnml",
  tab: "ai",
  render: renderMl,
  stop: mlStop,
  home() {
    mlStop();
    ml.tab = "learn";
    ml.id = null;
    ml.chId = null;
    renderMl();
    routeSync2();
  },
  route: () => ml.tab !== "learn" ? "/" + ml.tab + (ml.tab === "practice" && ml.chId ? "/" + ml.chId : "") : ml.id ? "/" + ml.id + (ml.ch !== "story" ? "/" + ml.ch : "") : "",
  open(rest) {
    const p = (rest || "").split("/");
    if (ML_LES[p[0]]) {
      const ch = ML_GUIDE.some((c) => c[0] === p[1]) ? p[1] : "story";
      ml.tab = "learn";
      if (ml.id === p[0] && $("#ml-guide")) {
        if (ml.ch !== ch) {
          ml.ch = ch;
          mlGuide(ML_LES[p[0]]);
        }
      } else {
        ml.id = p[0];
        ml.ch = ch;
        renderMl();
      }
    } else if (p[0] === "play") {
      ml.tab = "play";
      ml.id = null;
      ml.chId = null;
      renderMl();
    } else if (p[0] === "interview") {
      ml.tab = "interview";
      ml.id = null;
      ml.chId = null;
      renderMl();
    } else if (p[0] === "practice") {
      ml.tab = "practice";
      ml.id = null;
      ml.chId = p[1] || null;
      renderMl();
    } else {
      ml.tab = "learn";
      ml.id = null;
      renderMl();
    }
  },
  search(add) {
    add("Machine Learning", "The curriculum, from the maths to deep learning", () => mlGo());
    if (mlTabReady("play")) add("ML Playground", "Machine Learning · train any model on any dataset", () => mlTab("play"));
    if (mlTabReady("practice")) {
      add("ML exercises", "Machine Learning · Playground challenges", () => mlTab("practice"));
      MLD.challenges.forEach((c) => add(c.title, "Machine Learning exercise · " + c.level, () => mlChOpen(c.id)));
      (MLD.code || []).forEach((c) => add(c.title, "Machine Learning code exercise · " + c.level, () => mlChOpen(c.id)));
    }
    if (mlTabReady("interview")) add("ML interview questions", "Machine Learning · " + ML_INTERVIEW.length + " questions from junior to senior", () => mlTab("interview"));
    MLD.lessons.forEach((L) => add(L.title, "Machine Learning lesson · " + mlTrackOf(L.id).title, () => mlOpen(L.id)));
  }
};
function mlKb() {
  const out = [], tr = (id) => (mlTrackOf(id) || {}).title || "";
  MLD.lessons.forEach((L) => {
    const base = { title: L.title, level: tr(L.id), open: () => mlOpen(L.id) };
    out.push(Object.assign({ id: L.id + ":idea", sec: "idea", text: [L.what, "Analogy: " + L.analogy, "The problem: " + L.problem, "Why it matters: " + L.why, "The idea: " + L.idea].join(" ") }, base));
    out.push(Object.assign({ id: L.id + ":steps", sec: "steps", text: ["What the simulation shows: " + (L.watch || []).join(" "), ...(L.tries || []).map((t) => "Try: " + t.say + " " + t.see), "Explore: " + L.explore].join(" ") }, base));
    out.push(Object.assign({
      id: L.id + ":recap",
      sec: "recap",
      text: ["Where it is used: " + (L.uses || []).join(" "), "Common mistakes: " + (L.mistakes || []).join(" "), ...(L.quiz || []).map((q) => "Check yourself: " + q.q + " " + (q.why || ""))].join(" "),
      code: ((L.real || [])[0] || {}).code || ""
    }, base));
  });
  (MLD.challenges || []).forEach((c) => {
    const base = { title: c.title, level: c.level, open: () => mlChOpen(c.id) };
    out.push(Object.assign({ id: "ch:" + c.id, sec: "problem", text: "ML Playground challenge: " + c.story + " Goal: " + c.goal.map((g) => mlplGoalText(g)).join(", ") + ", on the sample shown and on a second sample." }, base));
    out.push(Object.assign({ id: "ch:" + c.id + ":solution", sec: "approach", spoiler: true, text: "Hints: " + c.hint.join(" ") + " A setting that works: " + Object.entries(c.solution).map(([k, v]) => k + " = " + v).join(", ") + ". " + c.why }, base));
  });
  (MLD.code || []).forEach((c) => {
    const base = { title: c.title, level: c.level, open: () => mlChOpen(c.id) };
    out.push(Object.assign({ id: "code:" + c.id, sec: "problem", text: "ML code exercise in Python: " + c.story, code: c.starter }, base));
    out.push(Object.assign({ id: "code:" + c.id + ":solution", sec: "approach", spoiler: true, text: "Hints: " + c.hints.join(" ") + " " + c.why, code: c.solution }, base));
  });
  return out;
}
function mlKbOpen(x) {
  const [a, b] = String(x).split(":");
  if (a === "ch" || a === "code") {
    if (!b) return false;
    mlChOpen(b);
    return true;
  }
  if (!ML_LES[a]) return false;
  mlOpen(a);
  return true;
}
lrTrack({
  id: "ml-course",
  stats: () => [[MLD.lessons.length, "lessons"], [(MLD.challenges || []).length + (MLD.code || []).length, "exercises"], [ML_INTERVIEW.length, "interview questions"]],
  progress: () => {
    const c = mlCounts();
    return c.done ? `${c.done} of ${c.all} lessons done` : "";
  },
  pct: () => {
    const c = mlCounts();
    return c.done / Math.max(1, c.all);
  },
  next: () => {
    const n = mlNext();
    return n ? `${n.why === "Start here" ? "Start" : "Continue"}: ${ML_LES[n.id].title}` : "";
  },
  visual: (el) => mlLive(el),
  kb: mlKb,
  kbOpen: mlKbOpen
});
window.LR_ML = { data: MLD, sims: ML_SIMS, engine: ML, state: ml, open: mlOpen, tab: mlTab, player: () => ml.player, tween: mlTween };

// src/js/gen/css.ml.js
lrStyle("ml", `/* ml.css: the Machine Learning module (#/learnml). Built on the site's lesson desk (.ds-*) and the NoSQL stage
   controls (.nq-ctls, .nq-model); only the plots and pictures are new. Colours come from the theme: ember (--ref)
   is the thing that learns or the first vector, violet (--kw) the second, green (--good) a result. */
.ml-canvas{position:relative;container-type:inline-size;display:flex;flex-direction:column;justify-content:safe center;background:var(--canvas);background-image:radial-gradient(var(--dot) 1px,transparent 1px);background-size:22px 22px;padding:18px 16px 14px;overflow-x:auto}
.ml-sc{display:flex;gap:14px;align-items:center;min-width:0}
.ml-sc.col{flex-direction:column;align-items:stretch}
.ml-pane{min-width:0}
.ml-sc.col > .ml-pane{flex:none!important}
.ml-narrow{width:min(100%,560px);align-self:center}
.ml-pane-html{display:flex;flex-direction:column;align-items:center;justify-content:center}
.ml-svg{display:block;width:100%;height:auto;overflow:visible;font-family:var(--f-body)}
.ml-stack{display:grid;gap:4px}
.ml-cap{margin:0;font-size:12px;font-weight:600;color:var(--muted)}
.ml-hint{margin:0;color:var(--muted);font-size:13px;text-align:center}
.ml-big{margin:10px 0 0;text-align:center;font-size:clamp(18px,3cqw,24px);font-weight:650;color:var(--ink)}
@container (max-width:520px){ .ml-sc{flex-direction:column;align-items:stretch} .ml-sc > .ml-pane{flex:none!important} }

/* axes */
.ml-grid{stroke:var(--line);stroke-width:1}
.ml-grid.zero{stroke:var(--line-2);stroke-width:1.4}
.ml-tick{fill:var(--muted);font-size:13px}
.ml-axl{fill:var(--muted);font-size:13px;font-weight:600}
.ml-lab{fill:var(--ink-2);font-size:15px;font-weight:600;paint-order:stroke;stroke:var(--canvas);stroke-width:4px;stroke-linejoin:round}
.ml-lab.a{fill:var(--ref)}.ml-lab.b{fill:var(--kw)}.ml-lab.c{fill:var(--good)}

/* marks */
.ml-pt{fill:var(--surface);stroke:var(--ink-2);stroke-width:2}
.ml-pt.a{fill:var(--ref);stroke:var(--surface)}
.ml-pt.b{fill:var(--kw);stroke:var(--surface)}
.ml-pt.dim{fill:var(--ref);stroke:none;opacity:.45}
.ml-curve{fill:none;stroke:var(--ink-2);stroke-width:2.4;stroke-linejoin:round}
.ml-curve.a{stroke:var(--ref)}
.ml-fit{stroke:var(--ink);stroke-width:3;stroke-linecap:round}
.ml-fit.a{stroke:var(--ref)}.ml-fit.b{stroke:var(--kw);stroke-dasharray:6 5}
.ml-res{stroke:var(--muted);stroke-width:1.6;stroke-dasharray:4 4}
.ml-res.bad{stroke:var(--bad);opacity:.75}
.ml-res.thick{stroke:var(--kw);stroke-width:4;stroke-dasharray:none;opacity:.7}
.ml-arrow{fill:none;stroke:var(--ink-2);stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.ml-arrow.a{stroke:var(--ref);fill:var(--ref)}.ml-arrow.b{stroke:var(--kw);fill:var(--kw)}.ml-arrow.c{stroke:var(--good);fill:var(--good)}
.ml-arrow.dim{opacity:.35}
.ml-arrow.field{stroke:var(--ink-2);fill:var(--ink-2);stroke-width:1.6;opacity:.7}
.ml-true{stroke:var(--good);stroke-width:2;stroke-dasharray:7 5}
.ml-mark{stroke-width:2.4}.ml-mark.a{stroke:var(--ref)}.ml-mark.b{stroke:var(--kw);stroke-dasharray:5 4}
.ml-span{stroke-width:3;stroke-linecap:round}.ml-span.a{stroke:var(--ref)}.ml-span.b{stroke:var(--kw)}
.ml-band{opacity:.13}.ml-band.a{fill:var(--ref)}.ml-band.b{fill:var(--kw)}
.ml-bar{fill:var(--line-2)}
.ml-bar.on{fill:var(--ref)}
.ml-sq{fill:var(--kw);fill-opacity:.12;stroke:var(--kw);stroke-opacity:.55}
.ml-sq.late{fill:var(--bad);stroke:var(--bad)}
.ml-fulcrum{fill:var(--ref)}
.ml-shadow{stroke:var(--good);stroke-width:7;stroke-linecap:round;opacity:.75}
.ml-shadow.neg{stroke:var(--bad)}
.ml-warp{stroke:var(--line-2);stroke-width:1}
.ml-area{fill:var(--ref);fill-opacity:.12;stroke:var(--ref);stroke-opacity:.5}
.ml-shape{fill:var(--kw);fill-opacity:.18;stroke:var(--kw);stroke-width:2}
.ml-heat{fill:var(--ref)}
.ml-cut{stroke:var(--kw);stroke-width:3;stroke-dasharray:8 5}
.ml-path{fill:none;stroke:var(--ink);stroke-width:2;stroke-linejoin:round;opacity:.75}
.ml-star{fill:var(--good);stroke:var(--surface);stroke-width:2}

/* counted things: days, people, outcomes */
.ml-day{fill:var(--raised);stroke:var(--line-2)}
.ml-day.cloud{fill:var(--ink-2);stroke:var(--ink-2)}
.ml-day.gone{opacity:.35}
.ml-day.hit{stroke:var(--ref);stroke-width:3}
.ml-drop{fill:#3B82F6}
:root[data-theme="dark"] .ml-drop{fill:#7FB2FF}
.ml-person{fill:var(--line-2)}
.ml-person.ill{fill:var(--bad)}
.ml-person.pos{stroke:var(--ink);stroke-width:1.6}
.ml-person.gone{opacity:.35}
.ml-legend{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 16px;margin-top:8px;font-size:12px;color:var(--ink-2)}
.ml-legend span{display:inline-flex;align-items:center;gap:6px}
.ml-sw{width:12px;height:12px;border-radius:3px;display:inline-block;background:var(--line-2)}
.ml-sw.cloud{background:var(--ink-2)}.ml-sw.clear{background:var(--raised);border:1px solid var(--line-2)}.ml-sw.drop{background:#3B82F6;border-radius:50% 50% 50% 0}
.ml-sw.hit{background:transparent;border:3px solid var(--ref)}.ml-sw.ill{background:var(--bad)}.ml-sw.well{background:var(--line-2)}.ml-sw.pos{background:transparent;border:2px solid var(--ink)}
.ml-tiles{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;max-width:620px;margin:0 auto}
.ml-tile{min-width:30px;height:26px;padding:0 4px;display:inline-grid;place-items:center;border-radius:6px;border:1px solid var(--line);background:var(--surface);font:600 11.5px var(--f-mono);color:var(--muted)}
.ml-tile.hit{background:var(--ref);border-color:var(--ref);color:var(--on-ref)}

/* matrices */
.ml-mat{display:inline-flex;flex-direction:column;align-items:center;gap:4px}
.ml-mat-n{font-size:12px;font-weight:650;color:var(--muted)}
.ml-mat-g{display:grid;grid-template-columns:repeat(var(--cols),minmax(38px,auto));gap:3px;padding:6px 8px;border-left:2px solid var(--ink-2);border-right:2px solid var(--ink-2);border-radius:6px}
.ml-cell{min-width:38px;height:32px;padding:0 6px;display:grid;place-items:center;border-radius:6px;background:var(--surface);border:1px solid var(--line);font:600 13px var(--f-mono);color:var(--ink);transition:background .25s,border-color .25s,color .25s}
.ml-cell.row{background:var(--ref-soft);border-color:var(--ref);color:var(--ref)}
.ml-cell.col{background:color-mix(in srgb,var(--kw) 12%,var(--surface));border-color:var(--kw);color:var(--kw)}
.ml-cell.on{background:var(--good);border-color:var(--good);color:var(--surface)}
.ml-cell.empty{background:transparent;border-style:dashed}
.ml-mat.hot .ml-cell{background:color-mix(in srgb,var(--kw) 12%,var(--surface));border-color:var(--kw);color:var(--kw)}
.ml-mat.bad .ml-mat-g{border-color:var(--bad)}
.ml-mat.ghost{min-width:90px;min-height:90px;justify-content:center;border:1.5px dashed var(--line-2);border-radius:10px}
.ml-op{font-size:22px;font-weight:600;color:var(--muted);padding:0 4px}
.ml-mm{display:grid;gap:18px;justify-items:center;padding:8px 0}
.ml-mm-row,.ml-la{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px}
.ml-la-names{display:grid;gap:3px;padding-top:20px;font-size:12px;color:var(--muted);text-align:right}
.ml-la-names span{height:32px;display:flex;align-items:center;justify-content:flex-end}
.ml-la-names span.on{color:var(--ref);font-weight:650}
.ml-side-mat{display:flex;justify-content:center}
.ml-pairs{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px}
.ml-pair{display:inline-flex;align-items:center;gap:3px;padding:6px 10px;border-radius:999px;background:var(--surface);border:1px solid var(--line);font:600 13px var(--f-mono);color:var(--ink-2);animation:ml-pop .45s var(--ease) both}
.ml-pair b:first-child{color:var(--ref)}.ml-pair b:nth-child(2){color:var(--kw)}
.ml-pair i{font-style:normal;margin-left:6px;color:var(--ink)}
.ml-pair.sum{background:var(--good);border-color:var(--good)}.ml-pair.sum i{color:var(--surface);margin:0}
.ml-pairs.bad .ml-pair{border-color:var(--bad)}
.ml-plus{color:var(--muted);font-weight:600}
.ml-pair:nth-child(3){animation-delay:.08s}.ml-pair:nth-child(5){animation-delay:.16s}.ml-pair:nth-child(7){animation-delay:.24s}
@keyframes ml-pop{from{opacity:0;transform:translateY(8px) scale(.9)}to{opacity:1;transform:none}}

/* the right panel's arithmetic */
.ml-calc{display:grid;gap:6px;padding:10px 12px 12px;max-height:260px;overflow:auto}
.ml-calc code{display:block;padding:6px 8px;border-radius:6px;background:var(--code-bg);border:1px solid var(--line);font:12.5px/1.5 var(--f-mono);color:var(--ink);white-space:pre-wrap;word-break:break-word}
.ml-out code{color:var(--ink-2)}

/* the live picture in the module header and the catalog card */
.ml-live{display:grid;gap:4px;align-content:center;padding:10px 12px;background:var(--canvas);background-image:radial-gradient(var(--dot) 1px,transparent 1px);background-size:22px 22px;border-radius:12px;container-type:inline-size}
.ml-live .ml-sc{gap:8px}
.ml-live .ml-svg{max-height:300px}
.lr-card-v.ml-live{min-height:244px;border-radius:0;border-bottom:1px solid var(--line)}.lr-card-v.ml-live .ml-svg{max-height:200px}
.ml-live-t{margin:0;font-size:12px;font-weight:650;color:var(--muted)}
.ml-live-n{margin:0;font-size:12px;color:var(--ref);font-weight:600}
.ml-live .ml-cap{display:none}
.ml-thumb .ml-sc{pointer-events:none}
.ml-thumb .ml-legend,.ml-thumb .ml-big{display:none}

@media (prefers-reduced-motion:reduce){ .ml-pair{animation:none} .ml-cell{transition:none} }

/* ---------- How ML works: classes, regions, loops ---------- */
/* classes: a = ember, b = violet, c = green, d = gold; t = a hollow "new / test" point */
.ml-pt.c{fill:var(--good);stroke:var(--surface)}
.ml-pt.d{fill:var(--ink);stroke:var(--surface)}
.ml-pt.t{fill:none;stroke:var(--muted);stroke-width:1.6;opacity:.8}
.ml-pt.t.a{fill:none;stroke:var(--ref)}.ml-pt.t.b{fill:none;stroke:var(--kw)}
.ml-pt.b.dim{fill:var(--kw)}
.ml-pt.q{fill:var(--surface);stroke:var(--ink);stroke-width:3}
.ml-pt.q.a{fill:var(--ref)}.ml-pt.q.b{fill:var(--kw)}
.ml-pt.miss{stroke:var(--ink);stroke-width:3}
.ml-reg.a{fill:var(--ref)}.ml-reg.b{fill:var(--kw)}.ml-reg.c{fill:var(--good)}.ml-reg.d{fill:var(--ink)}
.ml-link{stroke:var(--line-2);stroke-width:1}
.ml-link.on{stroke:var(--ink);stroke-width:2.4}
.ml-ring{fill:none;stroke-width:2.2}
.ml-ring.a{stroke:var(--ref)}.ml-ring.b{stroke:var(--kw)}.ml-ring.c{stroke:var(--good)}
.ml-cen{stroke:var(--ink);stroke-width:3;fill-opacity:.35}
.ml-cen.a{fill:var(--ref)}.ml-cen.b{fill:var(--kw)}.ml-cen.c{fill:var(--good)}.ml-cen.d{fill:var(--ink)}
.ml-cen-t{display:none}
.ml-hide{opacity:0}
.ml-curve.b{stroke:var(--kw);stroke-dasharray:7 5}
.ml-curve.thin{stroke-width:1.4;opacity:.55}
.ml-curve.thick{stroke-width:4;opacity:1}
.ml-box{stroke-width:1}
.ml-box.pos{fill:var(--good);fill-opacity:.14;stroke:var(--good)}
.ml-box.neg{fill:var(--bad);fill-opacity:.14;stroke:var(--bad)}
.ml-box.dim{fill-opacity:.05;stroke-opacity:.3}
.ml-hop{fill:none;stroke-width:1.6;stroke-dasharray:4 4;opacity:.7}
.ml-hop.a{stroke:var(--ref)}.ml-hop.b{stroke:var(--kw)}.ml-hop.c{stroke:var(--good)}.ml-hop.d{stroke:var(--ink)}
.ml-loop{fill:none;stroke:var(--line-2);stroke-width:3;stroke-dasharray:2 7;stroke-linecap:round}
.ml-node{fill:var(--surface);stroke:var(--line-2);stroke-width:2.4}
.ml-node.on{fill:var(--ref);stroke:var(--ref)}
.ml-tok{fill:var(--kw);stroke:var(--surface);stroke-width:2}
.ml-loop-t{fill:var(--ink);font-size:20px;font-weight:650}
.ml-sw.a{background:var(--ref)}.ml-sw.b{background:var(--kw)}.ml-sw.c{background:var(--good)}.ml-sw.d{background:var(--ink)}
.ml-sw.t{background:transparent;border:1.6px solid var(--muted);border-radius:50%}
.ml-sw.q{background:var(--surface);border:3px solid var(--ink);border-radius:50%}
.ml-sw.miss{background:transparent;border:3px solid var(--ink);border-radius:50%}
.ml-sw.ring{background:transparent;border-radius:50%}
.ml-sw.ring.a{border:2px solid var(--ref)}.ml-sw.ring.b{border:2px solid var(--kw)}.ml-sw.ring.c{border:2px solid var(--good)}
.ml-sw.line{height:3px;border-radius:2px;width:18px;background:var(--ink-2)}
.ml-sw.line.a{background:var(--ref)}.ml-sw.line.b{background:var(--kw)}
.ml-sw.true{height:0;width:18px;border-radius:0;background:none;border-top:2px dashed var(--good)}
.ml-sw.bx-pos{background:var(--good-soft);border:1px solid var(--good)}.ml-sw.bx-neg{background:var(--bad-soft);border:1px solid var(--bad)}
/* a small data table (features and label) */
.ml-tab{border-collapse:collapse;margin:0 auto;font:13px var(--f-body);color:var(--ink-2)}
.ml-tab th,.ml-tab td{padding:5px 9px;border-bottom:1px solid var(--line);text-align:right;transition:background .3s,color .3s}
.ml-tab th{font-weight:650;font-size:12px;color:var(--muted)}
.ml-tab th.ft{color:var(--ink)}
.ml-tab .lab{background:color-mix(in srgb,var(--kw) 13%,transparent);color:var(--kw);font-weight:650}
.ml-tab .on{background:color-mix(in srgb,var(--ref) 14%,transparent);color:var(--ink);font-weight:650}
.ml-tab tr.on td{background:color-mix(in srgb,var(--ref) 10%,transparent)}
.ml-pt.k{fill:var(--ink-2);stroke:var(--surface)}
.ml-sw.k{background:var(--ink-2);border-radius:50%}
.ml-true{fill:none}
/* Algorithms track */
.ml-reach{fill:color-mix(in srgb,var(--ref) 8%,transparent);stroke:var(--ref);stroke-width:1.6;stroke-dasharray:5 4}
.ml-reach.soft{fill-opacity:1;stroke:none}
.ml-reach.soft.a{fill:color-mix(in srgb,var(--ref) 10%,transparent)}.ml-reach.soft.b{fill:color-mix(in srgb,var(--kw) 10%,transparent)}
.ml-reach.soft.c{fill:color-mix(in srgb,var(--good) 10%,transparent)}.ml-reach.soft.d{fill:color-mix(in srgb,var(--ink) 8%,transparent)}
.ml-edge{stroke:var(--line-2);stroke-width:2}
.ml-node-box{fill:var(--raised);stroke:var(--line-2);stroke-width:1.4}
.ml-node-box.a{fill:color-mix(in srgb,var(--ref) 18%,var(--surface));stroke:var(--ref)}
.ml-node-box.b{fill:color-mix(in srgb,var(--kw) 18%,var(--surface));stroke:var(--kw)}
.ml-node-t{fill:var(--ink);font-size:12.5px;font-weight:600}
.ml-street{fill:color-mix(in srgb,var(--ink) 7%,transparent);stroke:var(--muted);stroke-width:1.2;stroke-dasharray:6 5}
.ml-ring.k{stroke:var(--ink);stroke-width:2.4}
.ml-pt.out{opacity:.22}
.ml-pt.alt{stroke:var(--ink);stroke-width:2}
.ml-pt.edge{fill-opacity:.45}
.ml-merge{stroke:var(--muted);stroke-width:1.6;stroke-dasharray:4 4}
.ml-dendro{fill:none;stroke:var(--line-2);stroke-width:2}
.ml-dendro.on{stroke:var(--ref);stroke-width:2.6}
.ml-noise{stroke:var(--muted);stroke-width:2.4;stroke-linecap:round}
.ml-ell{fill:none;stroke:var(--line-2);stroke-width:1.4;stroke-dasharray:5 4}
.ml-ell.on{stroke:var(--kw);stroke-width:2.4;stroke-dasharray:none}
.ml-diamond{fill:var(--surface);stroke:var(--ink);stroke-width:2.2}
.ml-diamond.hot{fill:var(--bad);stroke:var(--surface)}
.ml-sw.noise{background:none;position:relative}.ml-sw.noise::before,.ml-sw.noise::after{content:"";position:absolute;left:5px;top:-1px;width:2.4px;height:14px;background:var(--muted);transform:rotate(45deg)}.ml-sw.noise::after{transform:rotate(-45deg)}
.ml-sw.dia{background:var(--surface);border:2px solid var(--ink);border-radius:1px;transform:rotate(45deg) scale(.8)}
.ml-sw.out{background:var(--ref);opacity:.25;border-radius:50%}
.ml-sw.ring.k{border:2.4px solid var(--ink)}
.ml-tab td.blank{color:var(--muted)}
.ml-ratings td,.ml-ratings th{text-align:center}
.ml-sw.dia.hot{background:var(--bad);border-color:var(--surface)}
.ml-curve.c{stroke:var(--good)}
.ml-mark.k{stroke:var(--muted);stroke-dasharray:4 4}
/* Is the model any good? */
path.ml-fit{fill:none}
.ml-waf{stroke:none;transition:opacity .4s}
.ml-waf.a{fill:color-mix(in srgb,var(--ref) 55%,var(--surface))}.ml-waf.b{fill:var(--kw)}
.ml-waf.pass{opacity:.55}
.ml-cbox{fill:var(--raised);stroke:var(--line-2);stroke-width:1.2}
.ml-cbox.tp,.ml-cbox.tn{fill:color-mix(in srgb,var(--good) 8%,var(--surface))}
.ml-cbox.fn,.ml-cbox.fp{fill:color-mix(in srgb,var(--bad) 8%,var(--surface))}
.ml-cbox.on{stroke:var(--ink);stroke-width:2.6}
.ml-pt.flag{stroke:var(--ink);stroke-width:2.2}
.ml-sw.flag{background:var(--surface);border:2.2px solid var(--ink);border-radius:50%}
.ml-conf{margin-bottom:14px}.ml-conf td{text-align:center;min-width:64px;font-size:15px;font-weight:650}
.ml-conf td.good{color:var(--good)}.ml-conf td.bad{color:var(--bad)}
.ml-meter{display:grid;grid-template-columns:70px 1fr 44px;align-items:center;gap:8px;width:100%;max-width:300px;margin:6px 0;font-size:13px;color:var(--muted);transition:color .3s}
.ml-meter i{height:12px;border-radius:6px;background:var(--line);position:relative;overflow:hidden}
.ml-meter i::after{content:"";position:absolute;inset:0;width:var(--w);border-radius:6px;background:var(--ref);transition:width .5s}
.ml-meter i.b::after{background:var(--kw)}
.ml-meter b{color:var(--ink);text-align:right}
.ml-meter.on{color:var(--ink);font-weight:650}
.ml-bar.a{fill:var(--ref)}.ml-bar.b{fill:var(--kw)}.ml-bar.c{fill:var(--good)}.ml-bar.k{fill:var(--ink-2)}.ml-bar.bad{fill:var(--bad)}
.ml-curve.c{stroke:var(--good)}
.ml-sw.line.c{background:var(--good)}
.ml-res.big{stroke:var(--bad);stroke-width:3;stroke-dasharray:none;opacity:.8}
.ml-pt.f0{fill:var(--ref)}.ml-pt.f1{fill:var(--kw)}.ml-pt.f2{fill:var(--good)}.ml-pt.f3{fill:var(--ink)}.ml-pt.f4{fill:#0EA5E9}
.ml-pt.f5{fill:#D97706}.ml-pt.f6{fill:#DB2777}.ml-pt.f7{fill:#65A30D}.ml-pt.f8{fill:#6B7280}.ml-pt.f9{fill:#0D9488}
.ml-pt[class*=" f"]:not(.flag){stroke:var(--surface)}
.ml-pt.dim2{opacity:.45}
.ml-pt.ghost{fill:var(--line-2);stroke:none}
.ml-fold{opacity:.4;transition:opacity .3s}.ml-fold.on{opacity:1;stroke:var(--ink);stroke-width:2}
.ml-fold.f0{fill:var(--ref)}.ml-fold.f1{fill:var(--kw)}.ml-fold.f2{fill:var(--good)}.ml-fold.f3{fill:var(--ink)}.ml-fold.f4{fill:#0EA5E9}
.ml-fold.f5{fill:#D97706}.ml-fold.f6{fill:#DB2777}.ml-fold.f7{fill:#65A30D}.ml-fold.f8{fill:#6B7280}.ml-fold.f9{fill:#0D9488}
.ml-heat{fill:color-mix(in srgb,var(--ref) calc(var(--t)*85% + 4%),var(--surface));stroke:var(--line);transition:fill .4s}
.ml-heat.best{stroke:var(--ink);stroke-width:3}
.ml-heat-t{font-size:11.5px;fill:var(--ink);font-weight:600;paint-order:stroke;stroke:var(--surface);stroke-width:3px}
.ml-nz{fill:color-mix(in srgb,var(--ink) calc(var(--t)*60% + 5%),var(--surface))}
.ml-nz.on{fill:color-mix(in srgb,var(--ref) calc(var(--t)*80% + 15%),var(--surface))}
.ml-pt-lab.a{fill:var(--ref)}.ml-pt-lab.b{fill:var(--kw)}
.ml-pr-side{display:flex;flex-wrap:wrap;gap:6px 28px;align-items:center;justify-content:center}.ml-pr-side .ml-conf{margin:0}.ml-pr-side .ml-meter{margin:4px 0}
.ml-meters{min-width:260px}

/* deep learning: networks, pixel grids, sequences, attention */
.ml-wire{stroke-linecap:round;opacity:.75;transition:stroke-width .5s ease,opacity .3s}
.ml-wire.pos{stroke:var(--kw)}.ml-wire.neg{stroke:var(--ref)}.ml-wire.hot{opacity:1;stroke-dasharray:6 4;animation:ml-flow .9s linear infinite}
@keyframes ml-flow{to{stroke-dashoffset:-20}}
.ml-neuron{fill:var(--surface);stroke:var(--ink-2);stroke-width:2;transition:fill .4s}
.ml-neuron.on{fill:color-mix(in srgb,var(--good) calc(var(--v)*100%),var(--surface))}
.ml-neuron.off{fill:var(--line);stroke:var(--line-2);stroke-dasharray:3 3}
.ml-neuron-t{font-size:10px;font-weight:650;fill:var(--ink);pointer-events:none}
.ml-sw.wpos{height:3px;width:18px;border-radius:2px;background:var(--kw)}.ml-sw.wneg{height:3px;width:18px;border-radius:2px;background:var(--ref)}
.ml-sw.non{border-radius:50%;background:color-mix(in srgb,var(--good) 50%,var(--surface));border:2px solid var(--ink-2)}
.ml-sw.noff{border-radius:50%;background:var(--line);border:2px dashed var(--line-2)}
.ml-px{fill:color-mix(in srgb,var(--kw) calc(var(--t)*100%),var(--surface));stroke:var(--line);stroke-width:.5;transition:fill .35s}
.ml-px.neg{fill:color-mix(in srgb,var(--ref) calc(var(--t)*100%),var(--surface))}
.ml-px.none{fill:var(--canvas);stroke:var(--line)}
.ml-px-t{font-size:9px;font-weight:600;fill:var(--ink);pointer-events:none}
.ml-win{fill:none;stroke:var(--good);stroke-width:3;rx:3;transition:x .35s ease,y .35s ease}
.ml-sw.px{background:var(--kw)}.ml-sw.px.neg{background:var(--ref)}
.ml-sw.star{background:var(--good);border-radius:50%}
.ml-cthumbs{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
.ml-cthumb{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;color:var(--muted)}
.ml-cthumb .ml-svg{width:auto;max-width:100%}
.ml-cthumb.a{outline:2px solid var(--ref);outline-offset:2px;border-radius:3px}.ml-cthumb.b{outline:2px solid var(--kw);outline-offset:2px;border-radius:3px}
.ml-note-out{margin:8px 0 0;text-align:center;font-size:14px;color:var(--ink-2)}
.ml-attn-line{stroke:var(--kw);opacity:.55;stroke-linecap:round;transition:stroke-width .5s}
.ml-attn-line.q{stroke:var(--ink);stroke-width:2;stroke-dasharray:5 4;opacity:.8}
@media (prefers-reduced-motion:reduce){ .ml-wire.hot{animation:none} }
.ml-gridsvg{max-width:100%;height:auto}
.ml-cthumbs-t{margin:0 0 6px;font-size:12px;font-weight:650;color:var(--muted);text-align:center}
.ml-bar.d{fill:var(--ink)}

/* ML Playground */
.ml-play .mlpl-ctls{flex-direction:column;gap:10px}
.mlpl-row{display:flex;flex-wrap:wrap;gap:10px 22px;align-items:end}
.mlpl-right{display:flex;flex-direction:column;align-items:center;gap:12px;width:100%}
.mlpl-cm td{text-align:center;min-width:64px;font-weight:650}
.mlpl-cm td.ok{background:color-mix(in srgb,var(--good) 14%,transparent);color:var(--good)}
.mlpl-cm td.no{background:color-mix(in srgb,var(--bad) 10%,transparent);color:var(--bad)}
.mlpl-cm th{text-align:center}
.mlpl-hist{padding:10px 12px;display:grid;gap:10px}
.mlpl-runs{list-style:none;margin:0;padding:0;display:grid;gap:6px;max-height:360px;overflow:auto}
.mlpl-runs button{all:unset;box-sizing:border-box;display:grid;gap:2px;width:100%;padding:8px 10px;border:1px solid var(--line);border-radius:10px;cursor:pointer;font-size:12px;color:var(--muted);background:var(--surface)}
.mlpl-runs button:hover,.mlpl-runs button:focus-visible{border-color:var(--line-2);background:var(--raised)}
.mlpl-runs button:focus-visible{outline:2px solid var(--ref);outline-offset:2px}
.mlpl-rm{font-weight:650;font-size:13px;color:var(--ink)}
.mlpl-rn{color:var(--ink-2)}.mlpl-rn b.best{color:var(--good)}
.mlpl-hist>.btn{justify-self:start}

/* ML exercises */
.mlch-intro{max-width:760px;color:var(--ink-2);line-height:1.55;margin:0 0 18px}
.mlch-lv h2{font-size:17px;margin:22px 0 10px;display:flex;gap:10px;align-items:baseline}
.mlch-lv h2 .tnum{font-size:13px;color:var(--muted);font-weight:600}
.mlch-grid{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px}
.mlch-card{all:unset;box-sizing:border-box;display:grid;gap:8px;width:100%;height:100%;padding:14px 16px;border:1px solid var(--line);border-radius:14px;background:var(--surface);cursor:pointer;transition:border-color .2s,transform .2s}
.mlch-card:hover{border-color:var(--line-2);transform:translateY(-1px)}
.mlch-card:focus-visible{outline:2px solid var(--ref);outline-offset:2px}
.mlch-card.done{border-color:color-mix(in srgb,var(--good) 45%,var(--line))}
.mlch-t{display:flex;gap:8px;align-items:center;font-weight:650;color:var(--ink);font-size:15px}
.mlch-m{font-size:12.5px;color:var(--muted)}
.mlch-goals{display:flex;flex-wrap:wrap;gap:6px}
.mlch-chip{font-size:12px;padding:3px 9px;border-radius:999px;background:color-mix(in srgb,var(--ref) 10%,transparent);color:var(--ink-2);font-weight:600}
.mlch-chip.soft{background:var(--raised);color:var(--muted)}
.mlch-head{display:grid;gap:10px;margin:0 0 16px;max-width:860px}
.mlch-head h2{margin:0;font-size:22px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.mlch-lvl{font-size:12px;font-weight:650;color:var(--muted);border:1px solid var(--line);border-radius:999px;padding:2px 9px}
.mlch-solved{font-size:12px;font-weight:650;color:var(--good);border:1px solid color-mix(in srgb,var(--good) 45%,transparent);border-radius:999px;padding:2px 9px}
.mlch-story{margin:0;color:var(--ink-2);line-height:1.55}
.mlch-back{justify-self:start}
.mlch-tools{display:flex;flex-wrap:wrap;gap:8px}
.mlch-hints{margin:0;padding-left:20px;color:var(--ink-2);display:grid;gap:4px}
.mlpl-goal .mlch-gl{list-style:none;margin:0;padding:10px 14px 4px;display:grid;gap:6px}
.mlch-gl li{display:flex;justify-content:space-between;gap:10px;font-size:13px;color:var(--ink-2)}
.mlch-gl li.ok b{color:var(--good)}.mlch-gl li.no b{color:var(--bad)}
.mlch-s2{margin:6px 14px 12px;font-size:13px;color:var(--muted);line-height:1.5}
.mlch-s2.ok{color:var(--good)}.mlch-s2.bad{color:var(--bad)}
.mlch-win{margin:0 14px 14px;padding:10px 12px;border-radius:10px;background:color-mix(in srgb,var(--good) 12%,transparent);color:var(--ink);font-size:13.5px;line-height:1.5}
.mlpl-lk{font-size:11px;font-weight:600;color:var(--muted);border:1px solid var(--line);border-radius:999px;padding:0 6px;margin-left:4px}
.ml-play .nq-seg button:disabled{opacity:.42;cursor:not-allowed}
.ml-play .nq-seg button[aria-checked="true"]:disabled{opacity:.8}
/* exercises: section headings + code exercises (52-ml-9b-practice.js) */
.mlch-jump{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 6px}
.mlch-jump a{font-size:13px;font-weight:600;padding:5px 12px;border:1px solid var(--line);border-radius:999px;color:var(--ink-2);text-decoration:none;background:var(--surface)}
.mlch-jump a:hover{border-color:var(--line-2);color:var(--ink)}
.mlch-jump .tnum{color:var(--muted);margin-left:4px}
.mlch-sec{font-size:20px;margin:26px 0 6px;scroll-margin-top:80px}
.mlcx-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:22px;align-items:start}
.mlcx-l{display:grid;gap:12px;align-content:start}
.mlcx-ex{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.mlcx-ex li{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:baseline;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--surface);font-size:13px}
.mlcx-ex code,.mlcx-tests code{font:400 12.5px/1.5 var(--f-mono);word-break:break-word}
.mlcx-ex span{color:var(--muted)}
.mlcx-note{margin:0;font-size:13px;color:var(--muted)}
.mlcx-show{justify-self:start}
.mlcx-sol{margin:0;padding:10px 12px;border:1px solid var(--line);border-radius:8px;background:var(--code-bg);font:400 12.5px/1.5 var(--f-mono);white-space:pre-wrap;overflow-x:auto}
.mlcx-r{display:grid;gap:10px;position:sticky;top:70px}
.mlcx-ed{min-height:300px}
.mlcx-btns{display:flex;gap:8px;align-items:center}
.mlcx-btns .spacer{flex:1}
.mlcx-wait{margin:0;font-size:13px;color:var(--muted)}
.mlcx-tests{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:6px}
.mlcx-tests li{display:flex;gap:10px;align-items:flex-start;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--surface);font-size:13px}
.mlcx-tests li.no{border-color:color-mix(in srgb,var(--bad) 40%,var(--line))}
.mlcx-mk{font-weight:700;width:14px;flex:none}
.mlcx-tests li.ok .mlcx-mk{color:var(--good)}.mlcx-tests li.no .mlcx-mk{color:var(--bad)}
.mlcx-got{color:var(--muted);margin-left:6px}
.mlcx-err{margin:4px 0 0;color:var(--ink-2);line-height:1.5}
@media (max-width:900px){.mlcx-cols{grid-template-columns:minmax(0,1fr)}.mlcx-r{position:static}}
.lr-card-v.ai-live{display:grid;align-content:center;gap:4px;min-height:244px;padding:10px 12px;border-bottom:1px solid var(--line);background:var(--canvas)}

/* on a fitted stage (.lr-fit) a plot is never taller than the canvas: it is drawn smaller, whole. Two pictures one above
   the other share the height; a matrix sum has its chart beside it */
.ds-stage.lr-fit>.ml-canvas .ml-svg{max-height:100cqh}
.ds-stage.lr-fit>.ml-canvas .ml-pane:has(>.ml-svg+*) .ml-svg{max-height:calc(100cqh - 30px)}
.ds-stage.lr-fit>.ml-canvas:has(>.ml-sc+*) .ml-svg{max-height:calc(100cqh - 46px)}   /* a line of numbers under the plot */
.ds-stage.lr-fit>.ml-canvas:has(>.ml-sc+*) .ml-pane:has(>.ml-svg+*) .ml-svg{max-height:calc(100cqh - 76px)}
.ds-stage.lr-fit>.ml-canvas>.ml-sc{align-items:safe center}
@media (min-width:1024px) and (min-height:600px){
  .ds-stage.lr-fit>.ml-canvas>.ml-sc.col:has(>:nth-child(2)){align-items:stretch}
  .ds-stage.lr-fit>.ml-canvas>.ml-sc.col:has(>:nth-child(2)) .ml-svg{max-height:max(120px,calc(50cqh - 12px))}
  .ds-stage.lr-fit>.ml-canvas>.ml-sc.col:has(.ml-la){flex-direction:row;align-items:safe center}
  .ds-stage.lr-fit>.ml-canvas>.ml-sc.col:has(.ml-la)>.ml-pane{flex:1.35 1 0!important}
  .ds-stage.lr-fit>.ml-canvas>.ml-sc.col:has(.ml-la)>.ml-pane:has(>.ml-svg){flex:1 1 0!important}
}
`);
export {
  ML,
  MLD,
  MLI_LV,
  MLI_RATES,
  MLPL_MODELS,
  MLPL_NOISE,
  MLPL_SAMPLE2,
  MLPL_SETS,
  ML_ACT_DATA,
  ML_ALPHAS,
  ML_BARS,
  ML_BARS_T,
  ML_CH,
  ML_CHAPTER,
  ML_CH_BY,
  ML_CH_LEVELS,
  ML_CL,
  ML_CVDATA,
  ML_CX,
  ML_CX_BY,
  ML_CX_JUDGE,
  ML_DATA,
  ML_DB_BOX,
  ML_DB_DATA,
  ML_DEEP_X,
  ML_DELIVERY,
  ML_DET,
  ML_ENGINES,
  ML_F1_MODELS,
  ML_FILMS,
  ML_FLATS,
  ML_FL_FEAT,
  ML_FL_HOUSES,
  ML_FRUIT,
  ML_GATE_BOX,
  ML_GD_RATES,
  ML_GUIDE,
  ML_HC,
  ML_HOUSE,
  ML_HOUSES,
  ML_KERNELS,
  ML_LAMS,
  ML_LASSO,
  ML_LC,
  ML_LC_N,
  ML_LC_VAL,
  ML_LES,
  ML_LOOP,
  ML_LOSS_PTS,
  ML_LR_RATES,
  ML_MATS,
  ML_MM,
  ML_MOONS,
  ML_NN,
  ML_ORDER,
  ML_RATERS,
  ML_RATINGS,
  ML_RAVINE,
  ML_SEQ_STARTS,
  ML_SHAPE,
  ML_SHOP,
  ML_SIMS,
  ML_SIZE,
  ML_SVM_C,
  ML_TABS,
  ML_TDEGS,
  ML_THUMB,
  ML_TLAMS,
  ML_TRACKS,
  ML_TUNE,
  ML_TUNE_TEST,
  ML_TWEEN,
  ML_WKEY,
  ML_WLAB,
  ML_WORDS,
  ML_WQ,
  ml,
  mlAcc,
  mlBars,
  mlCentre,
  mlChDone,
  mlChGoal,
  mlChJudge,
  mlChLeave,
  mlChModels,
  mlChOpen,
  mlChOpenView,
  mlChips,
  mlCnt,
  mlConf,
  mlCounts,
  mlCvScore,
  mlCxDone,
  mlCxFn,
  mlCxOpenView,
  mlCxOutHtml,
  mlCxRun,
  mlCxSt,
  mlDays,
  mlDeliveries,
  mlDetector,
  mlDone,
  mlDots,
  mlDwell,
  mlE,
  mlFocus,
  mlGateData,
  mlGo,
  mlGrid,
  mlGridPos,
  mlGuide,
  mlHeat,
  mlHomes,
  mlIndex,
  mlInterviewRender,
  mlKb,
  mlKbOpen,
  mlLegend,
  mlLineTxt,
  mlLive,
  mlMatrix,
  mlMoonPlot,
  mlNNMemo,
  mlNetAcc,
  mlNetDiagram,
  mlNetMap,
  mlNext,
  mlNum,
  mlNums,
  mlOpen,
  mlP,
  mlP1,
  mlPara,
  mlPayments,
  mlPctS,
  mlPlayRender,
  mlPlayStop,
  mlPlayer,
  mlPlot,
  mlPolyMse,
  mlPolyPath,
  mlPracticeRender,
  mlR,
  mlRegion,
  mlRenderLesson,
  mlRingFeat,
  mlRows,
  mlSave,
  mlSeqAcc,
  mlSeqDraw,
  mlSeqInit,
  mlSeqRun,
  mlSeqSignal,
  mlSeqView,
  mlSeqs,
  mlStage,
  mlStartList,
  mlStop,
  mlStrip,
  mlStudents,
  mlTab,
  mlTabReady,
  mlThumbs,
  mlTimes,
  mlTrackOf,
  mlTreeDiagram,
  mlTruth,
  mlTween,
  mlWave,
  mlWireIndex,
  mlcx,
  mli,
  mliCard,
  mliList,
  mliSave,
  mliSee,
  mliState,
  mlpl,
  mlplCfg,
  mlplChStart,
  mlplControls,
  mlplData,
  mlplDefaults,
  mlplDraw,
  mlplGo,
  mlplGoalText,
  mlplHist,
  mlplLocked,
  mlplLogLoss,
  mlplMeets,
  mlplMetrics,
  mlplNew,
  mlplPlay,
  mlplPoly,
  mlplRecord,
  mlplRun,
  mlplScore,
  mlplSecond,
  mlplSeg,
  mlplSide,
  mlplSync,
  mlplVerdict,
  mlplWhy,
  nqFmtSafe,
  renderMl
};
