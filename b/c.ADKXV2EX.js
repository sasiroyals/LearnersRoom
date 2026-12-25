import {
  aiServe,
  kPlay
} from "./c.ZRJI6443.js";

// src/js/13u-live-ai.js
function kaiLoad(o) {
  const S = aiServe(o), r = o.rps / (o.n || 1), gen = (B) => S.prefill + S.O * S.stepAt(Math.max(1, B)), use = S.rps ? r / S.rps : Infinity;
  if (!(use < 1)) return { S, use, stuck: true, B: S.batch, step: S.step, words: S.perUser, gen: S.gen, first: NaN, out: S.rps * (o.n || 1) };
  let a = 0, b = S.batch;
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    if (r * gen(m) > m) a = m;
    else b = m;
  }
  const step = S.stepAt(Math.max(1, b));
  return { S, use, B: b, step, words: 1 / step, gen: S.prefill + S.O * step, first: S.prefill + step, out: o.rps };
}
function kaiTalk({ n, rate, seed, keep, path, seats, read, write, stream = 1, say = 6, hop = 40, look = 550, no, also, cls = "req", even }) {
  let G;
  const last = path[path.length - 1], up = path.slice(0, -1).map((p, i) => [p, path[i + 1]]), down = up.slice().reverse();
  return kPlay({
    n,
    rate,
    seed,
    keep,
    look,
    even,
    setup(s) {
      G = s.st(last, seats || 1e6);
      if (keep && also) also(s);
    },
    *make(r, s) {
      const back = function* (c) {
        for (const [a, b] of down) yield ["back", a, b, hop / 2, c];
      };
      for (const [i, [a, b]] of up.entries()) {
        yield ["go", a, b, hop / 2, i ? "up" : cls];
        if (!i && no && no(s, r)) {
          r.bad = 1;
          yield ["back", a, b, hop / 2, "fail"];
          return;
        }
      }
      yield ["take", G, up[up.length - 1][0], "up"];
      yield (typeof read === "function" ? read(s, r) : read) * 1e3;
      const T = (typeof write === "function" ? write(s, r) : write) * 1e3, k = keep && stream ? say : 1;
      for (let i = 0; i < k; i++) {
        yield T / k;
        if (i < k - 1) s.side(() => back("res"));
      }
      s.free(G);
      yield* back("res");
    }
  });
}
var kaiEach = (S) => S.usdHour / (S.rps * 3600);
var kaiMonth = (S, n) => S.usdHour * 730 * n;
var kaiUsd = (v) => !isFinite(v) ? "–" : v >= 100 ? "$" + Math.round(v).toLocaleString("en") : v >= 1 ? "$" + v.toFixed(2) : v >= 0.01 ? (v * 100).toFixed(1) + " ¢" : (v * 100).toFixed(v < 1e-4 ? 4 : 3) + " ¢";
var kaiSec = (s) => !isFinite(s) ? "–" : s < 1 ? Math.round(s * 1e3) + " ms" : s < 100 ? s.toFixed(s < 10 ? 1 : 0) + " s" : Math.round(s / 60) + " min";
var kaiPer = (v) => v < 1 ? `1 in ${Math.round(1 / v)} s` : Math.round(v).toLocaleString("en") + "/s";

export {
  kaiLoad,
  kaiTalk,
  kaiEach,
  kaiMonth,
  kaiUsd,
  kaiSec,
  kaiPer
};
