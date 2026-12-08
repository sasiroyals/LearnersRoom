"""The Machine Learning module's maths (src/js/52-ml-0-engine.js) against NumPy and scikit-learn, and every lesson's
code sample against what it really prints.

    pip install numpy scikit-learn && python tests/ml/check_ml.py

The engine runs in Node on fixed inputs and prints JSON; the same quantities are computed here with NumPy (and
scikit-learn's LinearRegression for the least-squares line). Named check_*.py so pytest does not collect it."""
import json
import subprocess
import sys
import tomllib
from pathlib import Path

import numpy as np
from sklearn.linear_model import LinearRegression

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
