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
require(process.argv[1]); const { ML } = require(require('path').join(require('path').dirname(process.argv[1]), '52-ml-0-engine.js'));   // ES modules: the file adds its functions to the engine's ML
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


# track 3: the classic algorithms (52-ml-0b-algo.js) against scikit-learn, SciPy and NumPy
from sklearn.naive_bayes import GaussianNB  # noqa: E402
from sklearn.tree import DecisionTreeClassifier  # noqa: E402
from sklearn.ensemble import GradientBoostingRegressor  # noqa: E402
from sklearn.svm import SVC  # noqa: E402
from sklearn.cluster import DBSCAN  # noqa: E402
from sklearn.decomposition import PCA  # noqa: E402
from sklearn.linear_model import Lasso  # noqa: E402
from scipy.cluster.hierarchy import linkage  # noqa: E402
from scipy.spatial.distance import mahalanobis  # noqa: E402
ALGO = ROOT / "src" / "js" / "52-ml-0b-algo.js"
ALGO_JS = r"""
{ /* a block keeps this ML out of the global scope, where the algorithms file looks for the page's ML */
require(process.argv[1]); const { ML } = require(require('path').join(require('path').dirname(process.argv[1]), '52-ml-0-engine.js'));   // ES modules: the file adds its functions to the engine's ML
const B = ML.blobs([[2, 2], [3.5, 3.2]], 25, 1, 4), Mo = ML.moons(30, .2, 6);
const grid = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) grid.push([-1.5 + 4.5 * i / 8, -1.2 + 3 * j / 8]);
const nb = ML.nbFit(B.X, B.y);
const T = ML.treeFit(Mo.X, Mo.y, {depth: 3}), Te = ML.treeFit(Mo.X, Mo.y, {depth: 4, crit: 'entropy'});
const xs = Array.from({length: 40}, (_, i) => -1 + 2 * i / 39), ys = xs.map((x, i) => Math.sin(3 * x) + 0.2 * Math.cos(7 * i));
const G = ML.boost(xs.map(x => [x]), ys, 20, 0.3, 2);
const F = ML.forestFit(Mo.X, Mo.y, 7, 4, 3);
const S = ML.svmFit(B.X, B.y, 1, 'linear'), Sr = ML.svmFit(Mo.X, Mo.y, 3, 'rbf', 2);
const C3 = ML.blobs([[0, 0], [4, 1], [1, 4]], 10, .8, 9).X;
const D = ML.dbscan(Mo.X, .35, 4);
const P = ML.pca(ML.blobs([[0, 0]], 30, 1, 2).X.map(([a, b], i) => [a, 0.8 * a + 0.4 * b, (i % 5) * 0.1]));
const LX = Array.from({length: 30}, (_, i) => [Math.sin(i), Math.cos(1.3 * i), (i % 7) / 3, Math.sin(i * 0.7) * 2]), Ly = LX.map(r => 3 * r[0] - 2 * r[3] + 0.1 * Math.sin(5 * r[1]));
const Ga = ML.gaussFit(B.X.slice(0, 25));
const R = [[5, 3, null, 1], [4, null, null, 1], [1, 1, null, 5], [1, null, null, 4], [null, 1, 5, 4]];
const A = ML.als(R, 2, 0.1, 15, 1);
console.log(JSON.stringify({B, Mo, grid,
  nb: grid.map(g => ML.nbProba(nb, g)[1]), tree: grid.map(g => ML.treePredict(T, g)), treeE: grid.map(g => ML.treePredict(Te, g)),
  xs, ys, boost: xs.map(x => G.at([x])), forest: F.trees.map(t => ({pick: t.pick, gain: t.T.nodes[0].gain, pred: grid.map(g => ML.treePredict(t.T, g))})), fvote: grid.map(g => ML.forestPredict(F, g)),
  svm: {w: S.w, b: S.b, sv: S.sv}, rbf: grid.map(g => Sr.f(g)), rbfsv: Sr.sv,
  C3, single: ML.agglomerate(C3, 'single').map(m => m.d), complete: ML.agglomerate(C3, 'complete').map(m => m.d), average: ML.agglomerate(C3, 'average').map(m => m.d),
  cut: ML.cutTree(C3.length, ML.agglomerate(C3, 'average'), 3), db: D.lab,
  pcaX: P, pca: (() => { const X = ML.blobs([[0, 0]], 30, 1, 2).X.map(([a, b], i) => [a, 0.8 * a + 0.4 * b, (i % 5) * 0.1]); const p = ML.pca(X); return {X, comps: p.comps, vars: p.vars}; })(),
  LX, Ly, lasso: [0.01, 0.1, 0.5].map(a => ML.lasso(LX, Ly, a)), gauss: {X: B.X.slice(0, 25), d: [[2, 2], [5, 5], [3, 1]].map(Ga.dist)},
  R, als: {U0: A.U0, V0: A.V0, U: A.U, V: A.V, rmse: A.hist.map(h => h.rmse)},
}));
}
"""
al = json.loads(subprocess.run(["node", "-e", ALGO_JS, str(ALGO)], capture_output=True, text=True, check=True).stdout)
BX, By = np.array(al["B"]["X"]), np.array(al["B"]["y"]); MX, My = np.array(al["Mo"]["X"]), np.array(al["Mo"]["y"]); g = np.array(al["grid"])
close("naive Bayes chances = GaussianNB", al["nb"], GaussianNB().fit(BX, By).predict_proba(g)[:, 1], 1e-9)
close("decision tree (gini, depth 3) = DecisionTreeClassifier", al["tree"], DecisionTreeClassifier(max_depth=3, random_state=0).fit(MX, My).predict(g))
close("decision tree (entropy, depth 4)", al["treeE"], DecisionTreeClassifier(max_depth=4, criterion="entropy", random_state=0).fit(MX, My).predict(g))
xs, ys = np.array(al["xs"]).reshape(-1, 1), np.array(al["ys"])
close("gradient boosting = GradientBoostingRegressor", al["boost"], GradientBoostingRegressor(n_estimators=20, learning_rate=0.3, max_depth=2, random_state=0).fit(xs, ys).predict(xs), 1e-9)
for t, tr in enumerate(al["forest"]):
    p = np.array(tr["pick"])
    sk = DecisionTreeClassifier(max_depth=4, random_state=0).fit(MX[p], My[p]).tree_
    n0, l, r = sk.weighted_n_node_samples[0], sk.children_left[0], sk.children_right[0]
    gain = sk.impurity[0] - (sk.weighted_n_node_samples[l] * sk.impurity[l] + sk.weighted_n_node_samples[r] * sk.impurity[r]) / n0
    close(f"forest tree {t + 1}: its first split on its bootstrap sample is as good as scikit-learn's", tr["gain"], gain)
votes = np.array([tr["pred"] for tr in al["forest"]]); close("forest = majority vote", al["fvote"], (votes.mean(axis=0) > 0.5).astype(int))
sv = SVC(kernel="linear", C=1, tol=1e-8).fit(BX, By)
close("linear SVM weights and offset = SVC", [*al["svm"]["w"], al["svm"]["b"]], [*sv.coef_[0], sv.intercept_[0]], 1e-4)
close("linear SVM support vectors", sorted(al["svm"]["sv"]), sorted(sv.support_))
sr = SVC(kernel="rbf", C=3, gamma=2, tol=1e-8).fit(MX, My)
close("RBF SVM decision values = SVC", al["rbf"], sr.decision_function(g), 1e-4)
C3 = np.array(al["C3"])
for m in ("single", "complete", "average"):
    close(f"hierarchical clustering ({m}) merge heights = SciPy linkage", al[m], linkage(C3, m)[:, 2], 1e-9)
close("DBSCAN labels = scikit-learn", al["db"], DBSCAN(eps=0.35, min_samples=4).fit(MX).labels_)
px = np.array(al["pca"]["X"]); pc = PCA().fit(px)
close("PCA variances = scikit-learn", al["pca"]["vars"], pc.explained_variance_, 1e-9)
close("PCA directions (up to sign)", np.abs(np.sum(np.array(al["pca"]["comps"]) * pc.components_, axis=1)), [1, 1, 1], 1e-9)
LX, Ly = np.array(al["LX"]), np.array(al["Ly"])
for a, l in zip([0.01, 0.1, 0.5], al["lasso"]):
    sk = Lasso(alpha=a, tol=1e-14, max_iter=1000000).fit(LX, Ly)
    close(f"lasso alpha {a} = scikit-learn Lasso", [*l["w"], l["b"]], [*sk.coef_, sk.intercept_], 1e-7)
GX = np.array(al["gauss"]["X"]); VI = np.linalg.inv(np.cov(GX.T))
close("Mahalanobis distance = SciPy", al["gauss"]["d"], [mahalanobis(p, GX.mean(axis=0), VI) for p in ([2, 2], [5, 5], [3, 1])])
R = np.array([[np.nan if v is None else v for v in row] for row in al["R"]]); U, V = np.array(al["als"]["U0"]), np.array(al["als"]["V0"]); lam = 0.1
for _ in range(15):
    for u in range(len(U)):
        m = ~np.isnan(R[u]); U[u] = np.linalg.solve(V[m].T @ V[m] + lam * np.eye(2), V[m].T @ R[u, m])
    for i in range(len(V)):
        m = ~np.isnan(R[:, i]); V[i] = np.linalg.solve(U[m].T @ U[m] + lam * np.eye(2), U[m].T @ R[m, i])
close("matrix factorisation (ALS) = NumPy replay", [*np.ravel(al["als"]["U"]), *np.ravel(al["als"]["V"])], [*np.ravel(U), *np.ravel(V)], 1e-9)


# track 4: judging a model (52-ml-0c-eval.js) against scikit-learn
from sklearn.metrics import (confusion_matrix, precision_score, recall_score, f1_score, accuracy_score, roc_curve,  # noqa: E402
                             roc_auc_score, average_precision_score, precision_recall_curve, mean_absolute_error, mean_squared_error, r2_score)
from sklearn.feature_selection import SelectKBest, f_classif  # noqa: E402
from sklearn.neighbors import NearestCentroid  # noqa: E402
EVAL = ROOT / "src" / "js" / "52-ml-0c-eval.js"
EVAL_JS = r"""
{
require(process.argv[1]); const { ML } = require(require('path').join(require('path').dirname(process.argv[1]), '52-ml-0-engine.js'));   // ES modules: the file adds its functions to the engine's ML
const r = ML.rng(3), n = 120, y = Array.from({length:n}, (_, i)=> +(r() < .2)), s = y.map(v=> +(v*.8 + ML.gauss(r)*.7).toFixed(2));
const pred = ML.threshold(s, .4), c = ML.confusion(y, pred), R = ML.roc(y, s), C = ML.prc(y, s);
const yr = Array.from({length:30}, (_, i)=> 2 + .5*i + Math.sin(i)), pr = yr.map((v, i)=> v + Math.cos(3*i));
const folds = ML.kfold(23, 5, 4);
const N = ML.noiseData(40, 60, 7), top = ML.topFeatures(N.X, N.y, 5), Cn = ML.centroidFit(N.X.map(x=> top.map(j=> x[j])), N.y);
console.log(JSON.stringify({y, s, pred, c, rates:ML.rates(c), R:{fpr:R.fpr, tpr:R.tpr, thr:R.thr.slice(1)}, auc:ML.rocAuc(y, s), ap:ML.averagePrecision(y, s), C,
  yr, pr, rmse:ML.rmse(yr, pr), mae:ML.mae(yr, pr), r2:ML.r2(yr, pr), folds, NX:N.X, Ny:N.y, top, nc:N.X.map(x=> ML.centroidPredict(Cn, top.map(j=> x[j])))}));
}

"""
ev = json.loads(subprocess.run(["node", "-e", EVAL_JS, str(EVAL)], capture_output=True, text=True, check=True).stdout)
y,s,p=np.array(ev["y"]),np.array(ev["s"]),np.array(ev["pred"])
tn,fp,fn,tp=confusion_matrix(y,p).ravel(); c=ev["c"]
close("confusion",[c["tp"],c["fp"],c["tn"],c["fn"]],[tp,fp,tn,fn])
r=ev["rates"]; close("acc/prec/rec/f1",[r["acc"],r["prec"],r["rec"],r["f1"]],[accuracy_score(y,p),precision_score(y,p),recall_score(y,p),f1_score(y,p)])
fpr,tpr,thr=roc_curve(y,s,drop_intermediate=False); close("roc fpr",ev["R"]["fpr"],fpr); close("roc tpr",ev["R"]["tpr"],tpr); close("roc thr",ev["R"]["thr"],thr[1:])
close("auc",ev["auc"],roc_auc_score(y,s)); close("ap",ev["ap"],average_precision_score(y,s))
P,R,T=precision_recall_curve(y,s); close("pr curve (precision by threshold)", ev["C"]["prec"][::-1], P[:-1]); close("pr recall", ev["C"]["rec"][::-1], R[:-1])
yr,pr=ev["yr"],ev["pr"]; close("rmse",ev["rmse"],mean_squared_error(yr,pr)**.5); close("mae",ev["mae"],mean_absolute_error(yr,pr)); close("r2",ev["r2"],r2_score(yr,pr))
fo=ev["folds"]; close("folds partition", sorted(i for x in fo for i in x["test"]), list(range(23))); close("fold sizes",[len(x["test"]) for x in fo],[5,5,5,4,4])
X,yy=np.array(ev["NX"]),np.array(ev["Ny"]); sk=SelectKBest(f_classif,k=5).fit(X,yy); close("top features = SelectKBest(f_classif)",ev["top"],np.sort(sk.get_support(indices=True)))
nc=NearestCentroid().fit(X[:,ev["top"]],yy); close("nearest centroid",ev["nc"],nc.predict(X[:,ev["top"]]))

# track 5: deep learning (52-ml-0d-deep.js). No PyTorch here, so every forward pass is rewritten in NumPy/SciPy from the
# textbook formulas and every gradient is compared with central finite differences of that NumPy version.
from scipy.signal import correlate2d  # noqa: E402
DEEP = ROOT / "src" / "js" / "52-ml-0d-deep.js"
DEEP_JS = r"""
{
require(process.argv[1]); const { ML } = require(require('path').join(require('path').dirname(process.argv[1]), '52-ml-0-engine.js'));   // ES modules: the file adds its functions to the engine's ML
const X = [[.5, -1], [1.2, .3], [-.7, .8], [.1, .1], [.9, -.4]], Y = [[1], [0], [1], [0], [1]];
const nets = [{act:'tanh'}, {act:'relu', bn:true}, {act:'sigmoid', bn:true, out:'linear'}].map(o=>{ const net = ML.mlpInit([2, 3, 3, 1], {...o, seed:3}); net.L.forEach(L=> L.b = L.b.map((_, i)=> .1*i - .05)); net.L.forEach(L=> L.g = L.g.map((_, i)=> 1 + .2*i));
  const F = ML.mlpForward(net, X, {train:true}); return {o, net, out:F.out, loss:ML.mlpLoss(net, F.out, Y), G:ML.mlpBackward(net, F, Y)}; });
const xs = [[1, 0], [0, 1], [.5, .5], [1, 1], [-.3, .2]];
const rnns = ['rnn', 'lstm'].map(k=>{ const P = ML.rnnInit(2, 3, 5, k, 1.5); const g = ML.rnnGrad(P, xs, 1); return {P, p:g.p, loss:g.loss, G:g.G}; });
const C = ML.cnnInit(2, 4); C.fb = [.1, -.2]; const imgs = [0, 1, 2].map(s=> Array.from({length:6}, (_, i)=> Array.from({length:6}, (_, j)=> +Math.sin(i*3 + j*s + 1).toFixed(4)))), ys = [1, 0, 1];
const cg = ML.cnnGrad(C, imgs, ys);
const img = Array.from({length:7}, (_, i)=> Array.from({length:8}, (_, j)=> ((i*5 + j*3) % 7) - 3)), k = [[1, 0, -1], [2, 1, 0], [0, -1, 1]];
const grads = [[.5, -1, .2], [.4, -.8, .1], [-.3, .9, .05], [.2, .2, -.4], [1, -1, 1]], opt = {};
['sgd', 'momentum', 'adam'].forEach(kind=>{ const w = [1, -2, .5], O = ML.optimiser(kind, .1); grads.forEach(g=> O.step([['w', w, g]])); opt[kind] = w; });
const q = [1.2, -.4, .7], K = [[1, 0, .5], [.2, .9, -.3], [-1, .4, .8], [.6, .6, .6]], V = [[1, 2], [0, -1], [3, .5], [-2, 1]];
console.log(JSON.stringify({X, Y, nets, xs, rnns, C, imgs, ys, cnn:{loss:cg.loss, G:cg.G, p:imgs.map(g=> ML.cnnForward(C, g).p)},
  img, k, conv:ML.conv2d(img, k), conv2:ML.conv2d(img, k, 2, 1), pool:ML.maxPool(img, 2).out, grads, opt, q, K, V, att:[1, .5].map(t=> ML.attend(q, K, V, t))}));
}
"""
dp = json.loads(subprocess.run(["node", "-e", DEEP_JS, str(DEEP)], capture_output=True, text=True, check=True).stdout)
ACTS = {"tanh": np.tanh, "relu": lambda z: np.maximum(z, 0), "sigmoid": lambda z: 1 / (1 + np.exp(-z)), "linear": lambda z: z}


def fd(f, params, eps=1e-6):
    """central finite differences of f() for every entry of every array in params (edited in place and restored)"""
    out = []
    for a in params:
        g = np.zeros_like(a)
        for i in np.ndindex(a.shape):
            v = a[i]; a[i] = v + eps; up = f(); a[i] = v - eps; dn = f(); a[i] = v; g[i] = (up - dn) / (2 * eps)
        out.append(g)
    return out


DX, DY = np.array(dp["X"]), np.array(dp["Y"])
for case in dp["nets"]:
    Ls = [{k: np.array(v, dtype=float) for k, v in L.items() if k in ("W", "b", "g", "be")} | {"act": L["act"], "bn": L["bn"]} for L in case["net"]["L"]]

    def mlp_out(Ls=Ls):
        A = DX
        for L in Ls:
            Z = A @ L["W"].T + L["b"]
            if L["bn"]:
                Z = L["g"] * (Z - Z.mean(0)) / np.sqrt(Z.var(0) + 1e-5) + L["be"]
            A = ACTS[L["act"]](Z)
        return A

    def mlp_loss(Ls=Ls):
        P = mlp_out()
        if Ls[-1]["act"] == "sigmoid":
            return float(-(DY * np.log(P) + (1 - DY) * np.log(1 - P)).mean())
        return float((0.5 * (P - DY) ** 2).sum(1).mean())
    name = "+".join(f"{k}={v}" for k, v in case["o"].items())
    close(f"network forward pass ({name}) = NumPy", case["out"], mlp_out())
    close(f"network loss ({name}) = NumPy", case["loss"], mlp_loss())
    arrays = [L[k] for L in Ls for k in (("W", "b", "g", "be") if L["bn"] else ("W", "b"))]
    mine = [np.array(G[k]) for G, L in zip(case["G"], Ls) for k in (("W", "b", "g", "be") if L["bn"] else ("W", "b"))]
    close(f"backpropagation ({name}) = finite differences", np.concatenate([m.ravel() for m in mine]), np.concatenate([g.ravel() for g in fd(mlp_loss, arrays)]), 1e-7)

sg = lambda z: 1 / (1 + np.exp(-z))  # noqa: E731
XS = np.array(dp["xs"])
for R in dp["rnns"]:
    P = {k: np.array(v, dtype=float) for k, v in R["P"].items() if isinstance(v, list)}; c0 = R["P"]["c"]; kind = R["P"]["kind"]; H = R["P"]["h"]

    def rnn_p(P=P, kind=kind, H=H, c0=c0):
        h, c = np.zeros(H), np.zeros(H)
        for x in XS:
            if kind == "lstm":
                z = P["W"] @ np.concatenate([x, h]) + P["b"]
                i, f, g, o = sg(z[:H]), sg(z[H:2 * H]), np.tanh(z[2 * H:3 * H]), sg(z[3 * H:])
                c = f * c + i * g; h = o * np.tanh(c)
            else:
                h = np.tanh(P["Wx"] @ x + P["Wh"] @ h + P["b"])
        return sg(P["V"] @ h + c0)
    close(f"{kind.upper()} forward pass = NumPy", R["p"], rnn_p())
    keys = ["W", "b", "V"] if kind == "lstm" else ["Wx", "Wh", "b", "V"]
    close(f"{kind.upper()} backpropagation through time = finite differences", np.concatenate([np.ravel(R["G"][k]) for k in keys]),
          np.concatenate([g.ravel() for g in fd(lambda: float(-np.log(rnn_p())), [P[k] for k in keys])]), 1e-7)

CF, Cfb, Cw = np.array(dp["C"]["F"]), np.array(dp["C"]["fb"]), np.array(dp["C"]["w"]); IM, CY = [np.array(g) for g in dp["imgs"]], np.array(dp["ys"])


def cnn_p():
    return np.array([sg(dp["C"]["b"] + sum(Cw[k] * max(0.0, (correlate2d(g, CF[k], mode="valid") + Cfb[k]).max()) for k in range(len(CF)))) for g in IM])


close("tiny CNN forward pass = SciPy correlate2d + max", dp["cnn"]["p"], cnn_p())
close("tiny CNN gradients = finite differences", np.concatenate([np.ravel(dp["cnn"]["G"]["F"]), dp["cnn"]["G"]["fb"], dp["cnn"]["G"]["w"]]),
      np.concatenate([g.ravel() for g in fd(lambda: float(-(CY * np.log(cnn_p()) + (1 - CY) * np.log(1 - cnn_p())).mean()), [CF, Cfb, Cw])]), 1e-7)
IMG, KK = np.array(dp["img"], dtype=float), np.array(dp["k"], dtype=float)
close("convolution = SciPy correlate2d", dp["conv"], correlate2d(IMG, KK, mode="valid"))
close("convolution with stride 2 and padding 1 = SciPy", dp["conv2"], correlate2d(np.pad(IMG, 1), KK, mode="valid")[::2, ::2])
close("2 × 2 max pooling = NumPy", dp["pool"], IMG[:6, :8].reshape(3, 2, 4, 2).max(axis=(1, 3)))
for kind in ("sgd", "momentum", "adam"):
    w, v, m, t = np.array([1, -2, .5]), np.zeros(3), np.zeros(3), 0
    for g in map(np.array, dp["grads"]):
        t += 1
        if kind == "sgd":
            w = w - .1 * g
        elif kind == "momentum":
            v = .9 * v + g; w = w - .1 * v
        else:
            m = .9 * m + .1 * g; v = .999 * v + .001 * g * g; w = w - .1 * (m / (1 - .9 ** t)) / (np.sqrt(v / (1 - .999 ** t)) + 1e-8)
    close(f"{kind} optimiser, 5 steps = NumPy replay of the PyTorch formulas", dp["opt"][kind], w, 1e-12)
Q, KA, VA = np.array(dp["q"]), np.array(dp["K"]), np.array(dp["V"])
for t, A in zip((1, .5), dp["att"]):
    sc = KA @ Q / np.sqrt(3); w = np.exp(sc / t - (sc / t).max()); w /= w.sum()
    close(f"attention (temperature {t}) = NumPy softmax(q·K/√d)·V", [*A["scores"], *A["w"], *A["out"]], [*sc, *w, *(w @ VA)])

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


# ML code exercises (content/ml/code.toml): each reference solution against NumPy / scikit-learn / SciPy on random inputs
from sklearn.metrics import mean_squared_error, roc_auc_score, precision_recall_fscore_support  # noqa: E402
from scipy.special import softmax as sp_softmax  # noqa: E402
CODE = {c["id"]: c for c in tomllib.loads((ROOT / "content" / "ml" / "code.toml").read_text())["code"]}


def sol(cid):
    g = {}
    exec(CODE[cid]["solution"], g)
    return g


rng = np.random.default_rng(7)
for rep in range(5):
    a, b = rng.normal(size=6), rng.normal(size=6)
    close(f"code dot-product #{rep} = np.dot", sol("dot-product")["dot"](list(a), list(b)), np.dot(a, b))
    close(f"code mean-and-spread #{rep} = np.mean/np.std", sol("mean-and-spread")["mean_std"](list(a)), [a.mean(), a.std()])
    close(f"code mse #{rep} = sklearn mean_squared_error", sol("mse")["mse"](list(a), list(b)), mean_squared_error(a, b))
    M = rng.normal(size=(3, 6))
    close(f"code matrix-vector #{rep} = M @ v", sol("matrix-vector")["matvec"](M.tolist(), list(a)), M @ a)
    z = rng.normal(size=5) * 50
    close(f"code safe-softmax #{rep} = scipy softmax", sol("safe-softmax")["softmax"](list(z)), sp_softmax(z), tol=6e-5)
    y, p = rng.integers(0, 2, 30), rng.integers(0, 2, 30)
    tn, fp, fn, tp = confusion_matrix(y, p, labels=[0, 1]).ravel()
    close(f"code confusion-counts #{rep} = sklearn confusion_matrix", sol("confusion-counts")["confusion"](list(y), list(p)), [tp, fp, fn, tn])
    pr, rc, f1, _ = precision_recall_fscore_support(y, p, average="binary", zero_division=0)
    close(f"code precision-recall-f1 #{rep} = sklearn", sol("precision-recall-f1")["prf"](list(y), list(p)), [pr, rc, f1], tol=6e-5)
    s = rng.integers(0, 6, 30).astype(float)
    close(f"code auc #{rep} = sklearn roc_auc_score (with ties)", sol("auc")["auc"](list(y), list(s)), roc_auc_score(y, s), tol=6e-5)
    xs, ys = rng.normal(size=12), rng.normal(size=12)
    lr_ = LinearRegression().fit(xs[:, None], ys)
    close(f"code fit-a-line #{rep} = sklearn LinearRegression", sol("fit-a-line")["fit_line"](list(xs), list(ys)), [lr_.coef_[0], lr_.intercept_], tol=6e-5)
    sc = StandardScaler().fit(xs[:, None])
    tr, te = sol("scale-without-leaking")["standardize"](list(xs[:8]), list(xs[8:]))
    sc = StandardScaler().fit(xs[:8, None])
    close(f"code scale-without-leaking #{rep} = StandardScaler fit on train", tr + te, sc.transform(xs[:, None]).ravel(), tol=6e-5)
    w, b0 = rng.normal(), rng.normal()
    def mse_wb(v): return np.mean((v[0] * xs + v[1] - ys) ** 2)
    Pw = np.array([w, b0])
    g = fd(lambda: mse_wb(Pw), [Pw])[0]
    close(f"code gradient-step #{rep} = finite differences", sol("gradient-step")["gd_step"](w, b0, list(xs), list(ys), 0.1), [w - 0.1 * g[0], b0 - 0.1 * g[1]], tol=1e-6)
    X, Y = rng.normal(size=(20, 2)), rng.integers(0, 3, 20)
    q = rng.normal(size=2)
    kn = KNeighborsClassifier(n_neighbors=1).fit(X, Y)
    close(f"code knn-vote #{rep} k=1 = sklearn", [sol("knn-vote")["knn_predict"](X.tolist(), list(Y), list(q), 1)], kn.predict([q]))
    pts, cen = rng.normal(size=(15, 2)), rng.normal(size=(3, 2))
    labels, new = sol("k-means-step")["kmeans_step"](pts.tolist(), cen.tolist())
    d = ((pts[:, None, :] - cen[None]) ** 2).sum(-1)
    lab = d.argmin(1)
    want = np.array([pts[lab == j].mean(0) if (lab == j).any() else cen[j] for j in range(3)])
    close(f"code k-means-step #{rep} = NumPy assign + mean", list(labels) + list(np.ravel(new)), list(lab) + list(want.ravel()), tol=6e-5)
    xs1, ys1 = rng.integers(0, 8, 14).astype(float), rng.integers(0, 2, 14)
    t, score = sol("best-split")["best_split"](list(xs1), list(ys1))
    dt = DecisionTreeClassifier(max_depth=1, criterion="gini").fit(xs1[:, None], ys1)
    imp = dt.tree_.impurity
    n_ = dt.tree_.weighted_n_node_samples
    close(f"code best-split #{rep}: same weighted Gini as sklearn's depth-1 tree", [score], [(n_[1] * imp[1] + n_[2] * imp[2]) / n_[0]], tol=6e-5)
    W1, b1, w2 = rng.normal(size=(3, 2)), rng.normal(size=3), rng.normal(size=3)
    x2, b2, yt = rng.normal(size=2), rng.normal(), rng.normal()
    def net(P):
        W, bb, ww, b_ = P[:6].reshape(3, 2), P[6:9], P[9:12], P[12]
        return (ww @ np.tanh(W @ x2 + bb) + b_ - yt) ** 2
    P = np.concatenate([W1.ravel(), b1, w2, [b2]])
    dW1, db1, dw2, db2 = sol("tiny-backprop")["grads"](W1.tolist(), list(b1), list(w2), b2, list(x2), yt)
    close(f"code tiny-backprop #{rep} = finite differences", list(np.ravel(dW1)) + list(db1) + list(dw2) + [db2], fd(lambda: net(P), [P])[0], tol=1e-4)
    img, ker = rng.integers(-3, 4, (6, 7)), rng.integers(-2, 3, (2, 3))
    cv = correlate2d(img, ker, mode="valid")
    H, W = cv.shape[0] // 2 * 2, cv.shape[1] // 2 * 2
    pool = cv[:H, :W].reshape(H // 2, 2, W // 2, 2).max(axis=(1, 3))
    close(f"code conv-and-pool #{rep} = scipy correlate2d + max pool", sol("conv-and-pool")["conv_pool"](img.tolist(), ker.tolist()), pool)
    qv, K, V = rng.normal(size=4), rng.normal(size=(5, 4)), rng.normal(size=(5, 3))
    wts = sp_softmax(K @ qv / 2)
    ws, o = sol("attention-step")["attend"](list(qv), K.tolist(), V.tolist())
    close(f"code attention-step #{rep} = softmax(Kq/sqrt d) V", list(ws) + list(o), list(wts) + list(wts @ V), tol=6e-5)
    gw = rng.normal(size=3)
    mm, vv, t_ = rng.normal(size=3) * .1, rng.random(3) * .1, 4
    m2 = .9 * mm + .1 * gw
    v2 = .999 * vv + .001 * gw ** 2
    w0 = rng.normal(size=3)
    nw, nm, nv = sol("adam-step")["adam_step"](list(w0), list(gw), list(mm), list(vv), t_, 0.01)
    close(f"code adam-step #{rep} = Adam (Kingma & Ba) by NumPy", nw + nm + nv, list(w0 - 0.01 * (m2 / (1 - .9 ** t_)) / (np.sqrt(v2 / (1 - .999 ** t_)) + 1e-8)) + list(m2) + list(v2), tol=2e-6)
    labs = list(rng.integers(0, 3, 12))
    cnt = np.bincount(labs, minlength=3) / 12
    close(f"code gini #{rep} = 1 - sum p^2", [sol("gini")["gini"](labs)], [1 - (cnt ** 2).sum()], tol=6e-5)
# logistic regression: many plain gradient steps reach the same (unregularised) optimum as SciPy's minimiser
from scipy.optimize import minimize  # noqa: E402
Xl = rng.normal(size=(40, 2))
yl = (Xl @ [1.5, -1] + rng.normal(size=40) * 1.2 > 0).astype(int)
wl, bl = sol("train-logistic")["train_logistic"](Xl.tolist(), list(yl), 1.0, 3000)
def nll(v): z = Xl @ v[:2] + v[2]; return np.mean(np.logaddexp(0, z) - yl * z)
opt = minimize(nll, np.zeros(3), method="BFGS", options={"gtol": 1e-10}).x
close("code train-logistic: 3000 steps reach SciPy's minimum of the log loss", list(wl) + [bl], opt, tol=2e-3)
kf = sol("k-fold")["k_fold"](11, 3)
from sklearn.model_selection import KFold  # noqa: E402
close("code k-fold = sklearn KFold (no shuffle)", [i for tr_, te_ in kf for i in tr_ + te_], [i for tr_, te_ in KFold(3).split(np.zeros(11)) for i in list(tr_) + list(te_)])

print(f"{fails} failed")
sys.exit(1 if fails else 0)
