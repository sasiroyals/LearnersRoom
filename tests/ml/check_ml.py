"""The Machine Learning module's maths (src/js/52-ml-0-engine.js) against NumPy and scikit-learn, and every lesson's
code sample against what it really prints.

    pip install numpy scikit-learn pandas && python tests/ml/check_ml.py

The engine runs in Node on fixed inputs and prints JSON; the same quantities are computed here with NumPy (and
scikit-learn's LinearRegression for the least-squares line). Named check_*.py so pytest does not collect it."""
import json
import subprocess
import sys
import tomllib
from pathlib import Path

import numpy as np
from sklearn.cluster import KMeans
from sklearn.linear_model import LinearRegression, LogisticRegression, Ridge
from sklearn.neighbors import KNeighborsClassifier
from sklearn.preprocessing import StandardScaler

ROOT = Path(__file__).resolve().parents[2]
ENGINE = ROOT / "src" / "js" / "52-ml-0-engine.js"

JS = r"""
const ML = require(process.argv[1]);
const r = ML.rng(42), xs = Array.from({length: 25}, () => ML.gauss(r) * 3 + 1);
const A = [[1, 2, 3], [4, 5, 6]], B = [[7, 8], [9, 10], [11, 12]];
const D = ML.lineData(12, 3, 2, 1.2, 7, 0, 5);
const fit = ML.fitLine(D.xs, D.ys, -1, 8, 0.04, 3000);
const ys = D.ys, p = ML.predictLine(1.1, 0.5, D.xs);
const probs = [0.9, 0.2, 0.65, 0.4, 0.01], labels = [1, 0, 1, 1, 0];
console.log(JSON.stringify({
  xs, dot: ML.dot([1, -2, 3.5], [4, 0.5, -1]), norm: ML.norm([3, -4, 12]), cos: ML.cosine([1, 2, 3], [-2, 1, 0.5]),
  angle: ML.angleDeg([1, 0], [1, 1]), matmul: ML.matmul(A, B), matvec: ML.matvec(A, [1, 0, -1]), det: ML.det2([[3, 1], [2, 4]]),
  mean: ML.mean(xs), median: ML.median(xs), median4: ML.median([4, 1, 3, 2]), var0: ML.variance(xs), var1: ML.variance(xs, 1),
  std0: ML.std(xs), std1: ML.std(xs, 1), hist: ML.histogram(xs, -8, 10, 9),
  cdf: [-2, -1, 0, 0.5, 1.96].map(z => ML.normCdf(z)), pdf: [-1, 0, 2].map(z => ML.normPdf(z, 0.5, 1.5)),
  data: D, fit: fit[fit.length - 1], ls: ML.leastSquares(D.xs, D.ys), grad: ML.lineGrad(D.xs, D.ys, 0.5, -1),
  mse: ML.mse(ys, p), mae: ML.mae(ys, p), huber: ML.huber(ys, p, 1), logloss: ML.logLoss(labels, probs),
  bayes: ML.bayesCounts(1000, 0.02, 0.95, 0.05),
  bowl: [ML.BOWL.dx(2, 1), ML.BOWL.dy(2, 1)], hill: [ML.HILL.dx(0.3, -1.2), ML.HILL.dy(0.3, -1.2)],
  descend: ML.descend2(ML.BOWL, -1.5, 1.5, 0.1, 300).pop(),
  how: (() => {
    const H = [[55, 2, 42], [78, 3, 15], [105, 4, 30], [70, 3, 60], [140, 5, 8], [38, 1, 25], [96, 4, 5], [62, 2, 70]], hy = [168, 262, 281, 251, 389, 149, 339, 151];
    const W = (() => { const r = ML.rng(5), xs = [], ys = []; for (let i = 0; i < 12; i++) { const x = -1 + 2 * (i + r()) / 12; xs.push(x); ys.push(Math.sin(3 * x) + 0.25 * ML.gauss(r)); } return {xs, ys}; })();
    const B = ML.blobs([[2, 2], [4.5, 4]], 20, 1, 3), R = ML.rings(30, 2), M = ML.moons(30, 0.18, 6);
    const B2 = ML.blobs([[2, 2], [3.5, 3]], 20, 1.2, 3), lg = ML.logisticGD(B2.X, B2.y, [0, 0], 0, 0.5, 5000).pop();
    const km = ML.kmeans(ML.blobs([[7.6, 3], [6, 7.6], [4.6, 2.4]], 12, 0.7, 4).X, 3, 1);
    return {H, hy, W, B, B2, R, M, corr: ML.corr(H.map(r => r[0]), hy), solve: ML.solve([[4, -2, 1], [3, 6, -4], [2, 1, 8]], [12, -25, 32]),
      lin: ML.linearFit(H, hy), poly: ML.polyFit(W.xs, W.ys, 5), ridge: ML.polyFit(W.xs, W.ys, 9, 0.001),
      gd: ML.linearGD(H.map(r => r.slice(0, 2)), hy, [0, 0], 0, 1e-5, 200).pop(), std: ML.standardize(H), lg, sig: [-3, 0, 2.5].map(ML.sigmoid),
      knn: [[3, 3], [2.5, 4], [4, 2], [3.2, 3.1]].map(q => ML.knn(B.X, B.y, q, 5).label),
      km: km[0].C, kmEnd: km[km.length - 1], kmX: ML.blobs([[7.6, 3], [6, 7.6], [4.6, 2.4]], 12, 0.7, 4).X,
      sgd: ML.lineSGD([1, 2, 3, 4], [3, 5, 7, 9], 0, 0, 0.05, 1, 2, 3), split: ML.split(20, 0.25, 7), acc: ML.accuracy([1, 0, 1, 1], [1, 1, 1, 0])};
  })(),
}));
"""

fails = 0


def close(name, got, want, tol=1e-9):
    global fails
    got, want = np.asarray(got, dtype=float), np.asarray(want, dtype=float)
    good = got.shape == want.shape and np.allclose(got, want, rtol=tol, atol=tol)
    print(("ok   " if good else "FAIL ") + name + ("" if good else f": {got} != {want}"))
    fails += not good


out = json.loads(subprocess.run(["node", "-e", JS, str(ENGINE)], capture_output=True, text=True, check=True).stdout)
xs = np.array(out["xs"])
A, B = np.array([[1, 2, 3], [4, 5, 6]]), np.array([[7, 8], [9, 10], [11, 12]])
close("dot product", out["dot"], np.dot([1, -2, 3.5], [4, 0.5, -1]))
close("vector length", out["norm"], np.linalg.norm([3, -4, 12]))
a, b = np.array([1, 2, 3.0]), np.array([-2, 1, 0.5])
close("cosine similarity", out["cos"], a @ b / np.linalg.norm(a) / np.linalg.norm(b))
close("angle between vectors", out["angle"], 45.0)
close("matrix product", out["matmul"], A @ B)
close("matrix times vector", out["matvec"], A @ np.array([1, 0, -1]))
close("2×2 determinant", out["det"], np.linalg.det(np.array([[3, 1], [2, 4]])), 1e-9)
close("mean", out["mean"], xs.mean())
close("median (odd count)", out["median"], np.median(xs))
close("median (even count)", out["median4"], np.median([4, 1, 3, 2]))
close("variance ÷ n", out["var0"], xs.var())
close("variance ÷ (n − 1)", out["var1"], xs.var(ddof=1))
close("standard deviation ÷ n", out["std0"], xs.std())
close("standard deviation ÷ (n − 1)", out["std1"], xs.std(ddof=1))
close("histogram counts", out["hist"], np.histogram(np.clip(xs, -8, 10 - 1e-12), bins=9, range=(-8, 10))[0])
from math import erf, sqrt, exp, pi  # noqa: E402
close("normal CDF (erf approximation, error < 2e-7)", out["cdf"], [0.5 * (1 + erf(z / sqrt(2))) for z in (-2, -1, 0, 0.5, 1.96)], 2e-7)
close("normal density", out["pdf"], [exp(-((x - 0.5) ** 2) / (2 * 1.5 ** 2)) / (1.5 * sqrt(2 * pi)) for x in (-1, 0, 2)])

dx, dy = np.array(out["data"]["xs"]), np.array(out["data"]["ys"])
lr = LinearRegression().fit(dx.reshape(-1, 1), dy)
close("least-squares line = scikit-learn LinearRegression", [out["ls"]["w"], out["ls"]["b"]], [lr.coef_[0], lr.intercept_])
close("gradient descent reaches the least-squares line", [out["fit"]["w"], out["fit"]["b"]], [lr.coef_[0], lr.intercept_], 1e-6)
e = 0.5 * dx - 1 - dy
close("gradient of the mean squared error", out["grad"], [2 * (e * dx).mean(), 2 * e.mean()])
p = 1.1 * dx + 0.5
close("mean squared error", out["mse"], ((dy - p) ** 2).mean())
close("mean absolute error", out["mae"], np.abs(dy - p).mean())
r = np.abs(dy - p)
close("Huber loss", out["huber"], np.where(r <= 1, 0.5 * r ** 2, r - 0.5).mean())
y, q = np.array([1, 0, 1, 1, 0]), np.array([0.9, 0.2, 0.65, 0.4, 0.01])
close("log loss", out["logloss"], -(y * np.log(q) + (1 - y) * np.log(1 - q)).mean())
bc = out["bayes"]
close("Bayes counts give the posterior", [bc["tp"], bc["fp"], bc["posterior"]], [19, 49, 19 / 68])
close("Bayes formula", bc["formula"], 0.95 * 0.02 / (0.95 * 0.02 + 0.05 * 0.98))
h = 1e-6
bowl = lambda x, y: x * x + 2 * y * y + x * y - 2 * x  # noqa: E731
hill = lambda x, y: np.sin(x) * np.cos(y) + 0.1 * (x * x + y * y)  # noqa: E731
close("partial derivatives of the bowl", out["bowl"], [(bowl(2 + h, 1) - bowl(2 - h, 1)) / (2 * h), (bowl(2, 1 + h) - bowl(2, 1 - h)) / (2 * h)], 1e-6)
close("partial derivatives of the hills", out["hill"], [(hill(0.3 + h, -1.2) - hill(0.3 - h, -1.2)) / (2 * h), (hill(0.3, -1.2 + h) - hill(0.3, -1.2 - h)) / (2 * h)], 1e-6)
close("descent on the bowl ends at its exact minimum", out["descend"][:2], np.linalg.solve([[2, 1], [1, 4]], [2, 0]), 1e-6)

# How machine learning works: correlation, solving, least squares, ridge, scaling, logistic regression, k-NN, k-means
hw = out["how"]
H, hy = np.array(hw["H"], dtype=float), np.array(hw["hy"], dtype=float)
close("correlation = numpy corrcoef", hw["corr"], np.corrcoef(H[:, 0], hy)[0, 1])
close("solving a linear system", hw["solve"], np.linalg.solve([[4, -2, 1], [3, 6, -4], [2, 1, 8]], [12, -25, 32]))
lr = LinearRegression().fit(H, hy)
close("least squares with three features = scikit-learn", [hw["lin"]["b"], *hw["lin"]["w"]], [lr.intercept_, *lr.coef_], 1e-7)
wx, wy = np.array(hw["W"]["xs"]), np.array(hw["W"]["ys"])
close("polynomial fit (degree 5) = numpy polyfit", [hw["poly"]["b"], *hw["poly"]["w"]], np.polyfit(wx, wy, 5)[::-1], 1e-6)
P9 = np.column_stack([wx ** k for k in range(1, 10)])
rg = Ridge(alpha=len(wx) * 0.001).fit(P9, wy)
close("ridge (λ = 0.001, intercept not penalised) = scikit-learn Ridge(alpha = n·λ)", [hw["ridge"]["b"], *hw["ridge"]["w"]], [rg.intercept_, *rg.coef_], 1e-5)
g = hw["gd"]
X2 = H[:, :2]
w, b = np.zeros(2), 0.0
for _ in range(200):
    e = X2 @ w + b - hy
    w, b = w - 1e-5 * 2 * X2.T @ e / len(hy), b - 1e-5 * 2 * e.mean()
close("full-batch gradient descent with two features, 200 steps", [*g["w"], g["b"]], [*w, b], 1e-9)
sc = StandardScaler().fit(H)
close("standardising = scikit-learn StandardScaler", [hw["std"]["mu"], hw["std"]["sd"]], [sc.mean_, sc.scale_])
close("standardised columns", hw["std"]["Z"], sc.transform(H))
close("sigmoid", hw["sig"], 1 / (1 + np.exp(-np.array([-3, 0, 2.5]))))
BX, By = np.array(hw["B2"]["X"]), np.array(hw["B2"]["y"])
lg = LogisticRegression(C=1e12, tol=1e-12, max_iter=10000).fit(BX, By)  # C this large = no penalty
close("logistic regression by gradient descent reaches scikit-learn's unpenalised fit", [*hw["lg"]["w"], hw["lg"]["b"]], [*lg.coef_[0], lg.intercept_[0]], 1e-4)
p = lg.predict_proba(BX)[:, 1]
close("its log loss", hw["lg"]["loss"], -(By * np.log(p) + (1 - By) * np.log(1 - p)).mean(), 1e-6)
BX, By = np.array(hw["B"]["X"]), np.array(hw["B"]["y"])
close("5 nearest neighbours = scikit-learn", hw["knn"], KNeighborsClassifier(5).fit(BX, By).predict([[3, 3], [2.5, 4], [4, 2], [3.2, 3.1]]))
kX = np.array(hw["kmX"])
km = KMeans(3, init=np.array(hw["km"]), n_init=1, algorithm="lloyd", tol=0).fit(kX)
close("k-means from the same start = scikit-learn KMeans", sorted(map(tuple, hw["kmEnd"]["C"])), sorted(map(tuple, km.cluster_centers_)), 1e-9)
close("k-means inertia", hw["kmEnd"]["inertia"], km.inertia_, 1e-9)
sg = hw["sgd"]
close("mini-batch steps use only their batch", [len(s.get("batch", [])) for s in sg[1:]], [2, 2])
close("train/test split keeps every row once", sorted(hw["split"]["train"] + hw["split"]["test"]), list(range(20)))
close("accuracy", hw["acc"], 0.5)
for name, d in (("rings", hw["R"]), ("moons", hw["M"])):
    close(f"{name}: two balanced classes", np.bincount(d["y"]), [30, 30])

# every code sample prints exactly what its lesson says
for path in sorted((ROOT / "content" / "ml" / "lessons").glob("*.toml")):
    for lesson in tomllib.loads(path.read_text())["lesson"]:
        for sample in lesson["real"]:
            if "out" not in sample:
                continue
            run = subprocess.run([sys.executable, "-c", sample["code"]], capture_output=True, text=True)
            got = run.stdout.rstrip("\n")
            good = run.returncode == 0 and got == sample["out"]
            print(("ok   " if good else "FAIL ") + f"{lesson['id']}: “{sample['title']}” prints what the lesson shows" + ("" if good else f"\n     got {got!r}{run.stderr[-300:]}"))
            fails += not good

print(f"{fails} failed")
sys.exit(1 if fails else 0)
