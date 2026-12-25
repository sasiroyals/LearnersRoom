import {
  aiServe,
  kPlay
} from "./c.4JNFNT6X.js";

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
  const G = {}, of = (v, s, r) => typeof v === "function" ? v(s, r) : v;
  return kPlay({
    n,
    rate,
    seed,
    keep,
    look,
    even,
    setup(s) {
      if (keep && also) also(s);
    },
    *make(r, s) {
      const way = of(path, s, r), last = way[way.length - 1], g = G[last] || (G[last] = { seat: s.st(last, seats && seats[last] || (typeof seats === "number" ? seats : 1e6)), work: s.st(last, 1e9) }), up = way.slice(0, -1).map((p, i) => [p, way[i + 1]]), down = up.slice().reverse(), dot = of(cls, s, r);
      const back = function* (c) {
        for (const [a, b] of down) yield ["back", a, b, hop / 2, c];
      };
      for (const [i, [a, b]] of up.entries()) {
        yield ["go", a, b, hop / 2, i ? "up" : dot];
        if (!i && no && no(s, r)) {
          r.bad = 1;
          yield ["back", a, b, hop / 2, "fail"];
          return;
        }
      }
      yield ["take", g.seat, up[up.length - 1][0], "up"];
      const A = of(read, s, r) * 1e3, T = of(write, s, r) * 1e3, k = keep && stream ? of(say, s, r) : 1;
      if (keep) for (let i = 1; i < k; i++) s.at(s.t + A + T * i / k, () => s.side(() => back("res")));
      yield ["in", g.work, A + T, null, "up"];
      s.free(g.seat);
      yield* back("res");
    }
  });
}
function kaiStops({ n, rate, seed, keep, front, stops, seats = {}, look = 300, cls = "req", no, even }) {
  const G = {}, H = keep ? look : 0.5, of = (v, s, r) => typeof v === "function" ? v(s, r) : v, me = front[front.length - 1], up = front.slice(0, -1).map((p, i) => [p, front[i + 1]]), down = up.slice().reverse();
  return kPlay({ n, rate, seed, keep, even, *make(r, s) {
    const dot = of(cls, s, r), back = function* (c) {
      for (const [a, b] of down) yield ["back", a, b, H, c];
    };
    const ask = function* ([id, sec, words]) {
      const S = G[id] || (G[id] = s.st(id, seats[id] || 1e6));
      yield ["go", me, id, H, "up"];
      if (keep && words) for (let i = 1; i < words; i++) s.at(s.t + sec * 1e3 * i / words, () => s.side(function* () {
        yield ["back", me, id, H, "res"];
        yield* back("res");
      }));
      yield ["in", S, sec * 1e3, me, "up"];
      yield ["back", me, id, H, "res"];
    };
    for (const [a, b] of up) yield ["go", a, b, H, dot];
    if (no && no(s, r)) {
      r.bad = 1;
      yield* back("fail");
      return;
    }
    for (const x of of(stops, s, r)) {
      if (x === "say") s.side(() => back("res"));
      else if (Array.isArray(x[0])) yield ["all", x.map(ask)];
      else yield* ask(x);
    }
    yield* back(r.end || "res");
  } });
}
var kaiEach = (S) => S.usdHour / (S.rps * 3600);
var kaiMonth = (S, n) => S.usdHour * 730 * n;
var kaiUsd = (v) => !isFinite(v) ? "–" : v >= 100 ? "$" + Math.round(v).toLocaleString("en") : v >= 1 ? "$" + v.toFixed(2) : v >= 0.01 ? (v * 100).toFixed(1) + " ¢" : (v * 100).toFixed(v < 1e-4 ? 4 : 3) + " ¢";
var kaiSec = (s) => !isFinite(s) ? "–" : s < 1 ? Math.round(s * 1e3) + " ms" : s < 100 ? s.toFixed(s < 10 ? 1 : 0) + " s" : Math.round(s / 60) + " min";
var kaiPer = (v) => v < 1 ? `1 in ${Math.round(1 / v)} s` : Math.round(v).toLocaleString("en") + "/s";
var key = (p) => `<p class="st-key">${p.filter((r) => r[2]).map(([t, , w]) => `<i class="${t}"></i>${w}`).join(" ")}</p>`;
function kaiMap(parts) {
  const n = 60, out = [];
  let sum = 0;
  for (const [t, v] of parts) {
    sum += v;
    const to = Math.min(n, Math.round(sum * n));
    if (v > 0 && out.length === to && to < n) out.push(t);
    while (out.length < to) out.push(t);
  }
  while (out.length < n) out.push("f");
  return `<div class="ai-map">${out.map((t) => `<i class="${t}"></i>`).join("")}</div>${key(parts)}`;
}
var kaiLanes = (rows, end, names) => `<div class="ai-lanes">${rows.map((r) => `<div>${r.map(([a, b, t]) => `<u class="${t}" style="left:${(100 * a / end).toFixed(1)}%;width:${(100 * (Math.min(end, b) - a) / end - 0.6).toFixed(1)}%"></u>`).join("")}</div>`).join("")}</div>${key(names.map(([t, w]) => [t, 0, w]))}`;
var kaiGb = (b) => (b / 1e9 >= 100 ? Math.round(b / 1e9) : (b / 1e9).toFixed(1).replace(/\.0$/, "")) + " GB";
var kaiMb = (b) => b >= 1e9 ? kaiGb(b) : Math.round(b / 1e6) + " MB";

export {
  kaiLoad,
  kaiTalk,
  kaiStops,
  kaiEach,
  kaiMonth,
  kaiUsd,
  kaiSec,
  kaiPer,
  kaiMap,
  kaiLanes,
  kaiGb,
  kaiMb
};
