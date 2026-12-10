import {
  DD_F,
  DD_KC,
  DD_ORDERS,
  MG_16MB,
  MG_ARRAY_Q,
  MG_COMMENT,
  MG_ESR,
  MG_ORDERS,
  MG_PRODUCTS,
  MG_SCHEMA,
  NOSQL_DATA,
  NP_DDB_TWEAK,
  NP_ENG,
  NP_EX,
  NP_FRESH,
  NP_HELP,
  NP_MAX_SHOW,
  NP_ORDERS,
  NP_REDIS_SEED,
  NP_REDIS_TWEAK,
  NP_RUN,
  NP_START,
  NP_VIEW,
  NQ,
  NQI_ENG,
  NQI_LV,
  NQP_ENG,
  NQP_LV,
  NQP_TWEAK,
  NQ_BSONTYPE,
  NQ_BSON_TYPE,
  NQ_CHAPTER,
  NQ_CRC16,
  NQ_DDB_RESERVED,
  NQ_ENGINES,
  NQ_GLYPH,
  NQ_GUIDE,
  NQ_LES,
  NQ_OK,
  NQ_ORDER,
  NQ_R_CMDS,
  NQ_R_OVERHEAD,
  NQ_SIMS,
  NQ_TABS,
  NQ_THUMB,
  NQ_TYPE_NAMES,
  NQ_TYPE_ORDER,
  NqCollection,
  NqDdbError,
  NqError,
  NqLsm,
  NqRedis,
  NqRedisError,
  NqTable,
  RD_LABEL,
  ddBigOrders,
  ddDraw,
  ddJ,
  ddK,
  ddOrders,
  ddParts,
  ddShort,
  ddText,
  ddTry,
  ddU,
  mgCatalogue,
  mgChanged,
  mgChip,
  mgDoc,
  mgFlow,
  mgFlowDraw,
  mgIndexDraw,
  mgIndexView,
  mgKey,
  mgOne,
  mgParse,
  mgPostSize,
  mgShop,
  mgWhy,
  np,
  npArgs,
  npChain,
  npDb,
  npDdb,
  npDdbRun,
  npDdbView,
  npDrawOut,
  npDrawState,
  npExec,
  npIds,
  npMongo,
  npMongoRun,
  npMongoView,
  npOutHtml,
  npParen,
  npPlain,
  npRedis,
  npRedisRun,
  npRedisView,
  npRun,
  npShowDocs,
  npSplit,
  nq,
  nqAcc,
  nqAggregate,
  nqApplyUpdate,
  nqBars,
  nqBloom,
  nqBound,
  nqBson,
  nqBytes,
  nqCandidates,
  nqCanon,
  nqCentre,
  nqChip,
  nqClone,
  nqCmp,
  nqComparable,
  nqCounts,
  nqCrc16,
  nqDdbApplyUpdate,
  nqDdbClone,
  nqDdbCmp,
  nqDdbCond,
  nqDdbEq,
  nqDdbEval,
  nqDdbGetPath,
  nqDdbLex,
  nqDdbNumSize,
  nqDdbParser,
  nqDdbProject,
  nqDdbReserved,
  nqDdbSize,
  nqDdbType,
  nqDdbVal,
  nqDdbValSize,
  nqDocCard,
  nqDone,
  nqDrop,
  nqDwell,
  nqEq,
  nqEsc,
  nqExpandPath,
  nqExpr,
  nqFieldMatch,
  nqFmt,
  nqFnv,
  nqFocus,
  nqGet,
  nqGlob,
  nqGo,
  nqGuide,
  nqHotLoad,
  nqHotTrack,
  nqInB,
  nqIndex,
  nqInterviewRender,
  nqKeySlot,
  nqLeaderSim,
  nqMachine,
  nqMatch,
  nqMurmur3,
  nqNext,
  nqOid,
  nqOpMatch,
  nqOpen,
  nqOpenProblem,
  nqOpenQuestion,
  nqP,
  nqPackets,
  nqPara,
  nqParse,
  nqPathTree,
  nqPct,
  nqPick,
  nqPlayRender,
  nqPlayer,
  nqPracticeRender,
  nqPreds,
  nqProject,
  nqQuorumSim,
  nqRFloat,
  nqRInt,
  nqRPop,
  nqRScore,
  nqRSetExp,
  nqRShow,
  nqRSplit,
  nqRand,
  nqRange,
  nqRebalance,
  nqRenderLesson,
  nqRenderProblem,
  nqRing,
  nqRows,
  nqSave,
  nqSet,
  nqShow,
  nqSort,
  nqSortKey,
  nqStage,
  nqStop,
  nqTabReady,
  nqTable,
  nqThumbs,
  nqTokenFrac,
  nqTrackOf,
  nqTruthy,
  nqTry,
  nqTryCode,
  nqType,
  nqUnset,
  nqUtf8,
  nqValidate,
  nqWireIndex,
  nqWires,
  nqZBound,
  nqZsorted,
  nqi,
  nqiCard,
  nqiSave,
  nqiSee,
  nqiState,
  nqp,
  nqpById,
  nqpCanon,
  nqpDraw,
  nqpDump,
  nqpEdKey,
  nqpJudge,
  nqpLastRead,
  nqpRule,
  nqpRun,
  nqpRunIt,
  nqpSame,
  nqpSave,
  nqpState,
  nqpSubmit,
  rdDraw,
  rdKeys,
  rdQ,
  rdRun,
  rdSay,
  rdScript,
  rdSp,
  renderNosql
} from "./c.BVYM76UM.js";
import "./c.YAU7WSLR.js";
import "./c.ERDPVABR.js";
import {
  nqBm25,
  nqRrf,
  nqWords
} from "./c.HA7CIJDO.js";

// src/js/40-nosql-4-vector.js
var nqDot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
var nqNorm = (a) => Math.sqrt(nqDot(a, a));
var nqCos = (a, b) => {
  const d = nqNorm(a) * nqNorm(b);
  return d ? nqDot(a, b) / d : 0;
};
var nqEuc = (a, b) => Math.sqrt(a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0));
var NQ_METRIC = { cosine: { f: (a, b) => 1 - nqCos(a, b), name: "cosine distance (1 − cosine similarity)" }, euclidean: { f: nqEuc, name: "Euclidean distance" }, dot: { f: (a, b) => -nqDot(a, b), name: "negative dot product" } };
function nqKnn(points, q, k, metric, filter) {
  const f = NQ_METRIC[metric || "euclidean"].f;
  let comps = 0;
  const all = [];
  points.forEach((p, i) => {
    if (filter && !filter(p)) return;
    comps++;
    all.push({ i, d: f(p.v, q) });
  });
  all.sort((a, b) => a.d - b.d || a.i - b.i);
  return { hits: all.slice(0, k), comps };
}
function nqCloud(n, dims, seed, clusters) {
  const r = nqRand(seed || 7), c = clusters || 5, gauss = () => {
    let u = 0, v = 0;
    while (!u) u = r();
    while (!v) v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  const centres = Array.from({ length: c }, () => Array.from({ length: dims }, () => 0.15 + r() * 0.7));
  const cats = ["books", "music", "games", "tools", "food", "films"];
  return Array.from({ length: n }, (_, i) => {
    const ci = i % c;
    return { id: i, v: centres[ci].map((x) => Math.max(0, Math.min(1, x + gauss() * 0.07))), c: ci, cat: cats[Math.floor(r() * cats.length)], price: Math.round(5 + r() * 95) };
  });
}
var NqHnsw = class {
  constructor(o = {}) {
    this.M = o.M || 6;
    this.M0 = 2 * this.M;
    this.efC = o.efC || 32;
    this.metric = o.metric || "euclidean";
    this.mL = 1 / Math.log(this.M);
    this.r = nqRand(o.seed || 11);
    this.nodes = [];
    this.entry = -1;
    this.top = -1;
    this.comps = 0;
  }
  dist(a, b) {
    this.comps++;
    return NQ_METRIC[this.metric].f(a, b);
  }
  level() {
    return Math.floor(-Math.log(Math.max(1e-9, this.r())) * this.mL);
  }
  /* the ef closest points found on one layer, starting from the entry points */
  layerSearch(q, eps, ef, lc, trace) {
    const vis = new Set(eps), cand = eps.map((e) => ({ i: e, d: this.dist(q, this.nodes[e].v) })), best = cand.slice();
    while (cand.length) {
      cand.sort((a, b) => a.d - b.d);
      const c = cand.shift();
      best.sort((a, b) => a.d - b.d);
      const far = best[best.length - 1];
      if (c.d > far.d && best.length >= ef) break;
      if (trace) trace.push({ layer: lc, at: c.i });
      for (const nb of this.nodes[c.i].links[lc] || []) {
        if (vis.has(nb)) continue;
        vis.add(nb);
        const d = this.dist(q, this.nodes[nb].v);
        best.sort((a, b) => a.d - b.d);
        if (best.length < ef || d < best[best.length - 1].d) {
          cand.push({ i: nb, d });
          best.push({ i: nb, d });
          if (best.length > ef) {
            best.sort((a, b) => a.d - b.d);
            best.pop();
          }
        }
      }
    }
    return best.sort((a, b) => a.d - b.d || a.i - b.i);
  }
  /* keep the closest neighbours (the paper's simple selection) */
  select(cands, m) {
    return cands.slice(0, m).map((c) => c.i);
  }
  add(v, extra) {
    const i = this.nodes.length, L = this.level();
    this.nodes.push({ id: i, v, L, links: Array.from({ length: L + 1 }, () => []), ...extra || {} });
    if (this.entry < 0) {
      this.entry = i;
      this.top = L;
      return i;
    }
    let ep = [this.entry];
    for (let lc = this.top; lc > L; lc--) ep = [this.layerSearch(v, ep, 1, lc)[0].i];
    for (let lc = Math.min(L, this.top); lc >= 0; lc--) {
      const W = this.layerSearch(v, ep, this.efC, lc), m = lc ? this.M : this.M0;
      const nb = this.select(W, this.M);
      this.nodes[i].links[lc] = nb.slice();
      for (const n of nb) {
        const L2 = this.nodes[n].links[lc];
        L2.push(i);
        if (L2.length > m) {
          const sorted = L2.map((x) => ({ i: x, d: NQ_METRIC[this.metric].f(this.nodes[n].v, this.nodes[x].v) })).sort((a, b) => a.d - b.d);
          this.nodes[n].links[lc] = this.select(sorted, m);
        }
      }
      ep = W.map((w) => w.i);
    }
    if (L > this.top) {
      this.top = L;
      this.entry = i;
    }
    return i;
  }
  search(q, k, ef) {
    this.comps = 0;
    const trace = [];
    let ep = [this.entry];
    for (let lc = this.top; lc > 0; lc--) {
      const r = this.layerSearch(q, ep, 1, lc, trace);
      ep = [r[0].i];
    }
    const res = this.layerSearch(q, ep, Math.max(ef || k, k), 0, trace);
    return { hits: res.slice(0, k), comps: this.comps, trace };
  }
};
function nqRecall(exact, approx) {
  const s = new Set(exact.map((h) => h.i));
  return exact.length ? approx.filter((h) => s.has(h.i)).length / exact.length : 1;
}
function nqKmeans(points, k, seed, iters) {
  const r = nqRand(seed || 3), P = points.map((p) => p.v || p), steps = [];
  const cent = [P[Math.floor(r() * P.length)].slice()];
  while (cent.length < k) {
    const d = P.map((p) => Math.min(...cent.map((c) => nqEuc(p, c))) ** 2), sum = d.reduce((s, x) => s + x, 0);
    let t = r() * sum, i = 0;
    while (i < d.length - 1 && t > d[i]) {
      t -= d[i];
      i++;
    }
    cent.push(P[i].slice());
  }
  let assign = P.map(() => -1);
  for (let it = 0; it < (iters || 20); it++) {
    const na = P.map((p) => {
      let b = 0, bd = Infinity;
      cent.forEach((c, j) => {
        const d = nqEuc(p, c);
        if (d < bd) {
          bd = d;
          b = j;
        }
      });
      return b;
    });
    const moved = na.filter((a, i) => a !== assign[i]).length;
    assign = na;
    cent.forEach((c, j) => {
      const mine = P.filter((_, i) => assign[i] === j);
      if (mine.length) cent[j] = c.map((_, d) => mine.reduce((s, p) => s + p[d], 0) / mine.length);
    });
    steps.push({ cent: cent.map((c) => c.slice()), assign: assign.slice(), moved });
    if (!moved) break;
  }
  return { cent, assign, steps };
}
function nqIvf(points, nlist, seed) {
  const km = nqKmeans(points, nlist, seed);
  const lists = km.cent.map(() => []);
  km.assign.forEach((a, i) => lists[a].push(i));
  return { cent: km.cent, lists, search(q, k, nprobe, metric) {
    const order = km.cent.map((c, j) => ({ j, d: nqEuc(q, c) })).sort((a, b) => a.d - b.d).slice(0, nprobe);
    let comps = km.cent.length;
    const f = NQ_METRIC[metric || "euclidean"].f, all = [];
    order.forEach((o) => lists[o.j].forEach((i) => {
      comps++;
      all.push({ i, d: f(points[i].v, q) });
    }));
    all.sort((a, b) => a.d - b.d || a.i - b.i);
    return { hits: all.slice(0, k), comps, probed: order.map((o) => o.j) };
  } };
}
var NqGraph = class {
  constructor() {
    this.nodes = /* @__PURE__ */ new Map();
    this.out = /* @__PURE__ */ new Map();
    this.inn = /* @__PURE__ */ new Map();
    this.edges = [];
  }
  addNode(id, label, props) {
    this.nodes.set(id, { id, label, props: props || {} });
    if (!this.out.has(id)) this.out.set(id, []);
    if (!this.inn.has(id)) this.inn.set(id, []);
    return this;
  }
  addEdge(a, type, b, props) {
    const e = { a, type, b, props: props || {} };
    this.edges.push(e);
    this.out.get(a).push(e);
    this.inn.get(b).push(e);
    return this;
  }
  nbrs(id, type, dir) {
    const o = dir === "in" ? [] : this.out.get(id).filter((e) => !type || e.type === type).map((e) => e.b);
    const i = dir === "out" ? [] : dir === "in" || dir === "both" ? this.inn.get(id).filter((e) => !type || e.type === type).map((e) => e.a) : [];
    return [...o, ...i];
  }
  /* breadth-first: the frontier at each hop, and how many edges were followed (index-free adjacency: each step reads
     only the node's own edge list) */
  bfs(start, type, maxHops, dir) {
    const dist = /* @__PURE__ */ new Map([[start, 0]]), layers = [[start]];
    let touched = 0, parent = /* @__PURE__ */ new Map();
    for (let h = 0; h < (maxHops || 9); h++) {
      const next = [];
      for (const n of layers[h]) {
        const ns = this.nbrs(n, type, dir || "out");
        touched += ns.length;
        for (const m of ns) {
          if (!dist.has(m)) {
            dist.set(m, h + 1);
            parent.set(m, n);
            next.push(m);
          }
        }
      }
      if (!next.length) break;
      layers.push(next);
    }
    return { layers, dist, touched, parent };
  }
  path(a, b, type, dir) {
    const r = this.bfs(a, type, 50, dir);
    if (!r.dist.has(b)) return null;
    const p = [b];
    while (p[0] !== a) p.unshift(r.parent.get(p[0]));
    return p;
  }
  /* friends of friends who are not already friends, ranked by mutual friends */
  suggest(id, type) {
    const mine = new Set(this.nbrs(id, type, "both"));
    const score = /* @__PURE__ */ new Map();
    for (const f of mine) for (const g of this.nbrs(f, type, "both")) {
      if (g === id || mine.has(g)) continue;
      score.set(g, (score.get(g) || []).concat(f));
    }
    return [...score.entries()].map(([n, via]) => ({ n, via, mutual: via.length })).sort((a, b) => b.mutual - a.mutual || (a.n < b.n ? -1 : 1));
  }
  degree(id) {
    return this.out.get(id).length + this.inn.get(id).length;
  }
  /* edges leaving a node in a direction: [{e, to}] */
  hop(id, type, dir) {
    const o = dir === "in" ? [] : this.out.get(id).filter((e) => !type || e.type === type).map((e) => ({ e, to: e.b }));
    const i = dir === "out" ? [] : this.inn.get(id).filter((e) => !type || e.type === type).map((e) => ({ e, to: e.a }));
    return [...o, ...i];
  }
  /* pattern matching as in Cypher: pattern = {vars:{p:'Person', m:'Movie'}, edges:[['p', 'ACTED_IN', 'm'], …]}.
     Binds the first variable by scanning its label, then follows edges from bound nodes. A relationship is used at most
     once per match (Cypher's relationship uniqueness). Returns the rows and, per start node, how many edges it read. */
  match(pat) {
    const vars = Object.keys(pat.vars), rows = [], starts = [];
    const ok = (v, id) => !pat.vars[v] || this.nodes.get(id).label === pat.vars[v];
    const order = [vars[0]], todo = pat.edges.slice(), plan = [];
    while (todo.length) {
      const i = todo.findIndex(([a2, , b2]) => order.includes(a2) || order.includes(b2));
      const [a, t, b] = todo.splice(i, 1)[0];
      const fwd = order.includes(a);
      plan.push({ from: fwd ? a : b, to: fwd ? b : a, type: t, dir: fwd ? "out" : "in" });
      [a, b].forEach((v) => {
        if (!order.includes(v)) order.push(v);
      });
    }
    for (const id of this.nodes.keys()) {
      if (!ok(vars[0], id)) continue;
      const st = { id, read: 0, rows: [] };
      starts.push(st);
      const go = (k, bind, used) => {
        if (k === plan.length) {
          const r = Object.assign({}, bind);
          r.$e = used.slice();
          rows.push(r);
          st.rows.push(r);
          return;
        }
        const s = plan[k];
        for (const { e, to } of this.hop(bind[s.from], s.type, s.dir)) {
          st.read++;
          if (used.includes(e) || !ok(s.to, to) || bind[s.to] != null && bind[s.to] !== to) continue;
          const was = bind[s.to];
          bind[s.to] = to;
          used.push(e);
          go(k + 1, bind, used);
          used.pop();
          if (was == null) delete bind[s.to];
        }
      };
      go(0, { [vars[0]]: id }, []);
    }
    return { rows, starts };
  }
  /* variable-length traversal with relationship uniqueness: every trail of 1..maxHops edges from start.
     Per hop: how many trails end there and how many distinct nodes they reach. */
  trails(start, type, maxHops, dir) {
    const per = Array.from({ length: maxHops }, () => ({ paths: 0, ends: /* @__PURE__ */ new Set(), first: null }));
    let read = 0;
    const go = (at, used, nodes) => {
      if (used.length === maxHops) return;
      for (const { e, to } of this.hop(at, type, dir || "both")) {
        read++;
        if (used.includes(e)) continue;
        const h = per[used.length];
        h.paths++;
        if (to !== start) h.ends.add(to);
        if (!h.first) h.first = nodes.concat(to);
        used.push(e);
        go(to, used, nodes.concat(to));
        used.pop();
      }
    };
    go(start, [], [start]);
    return { per: per.map((h) => ({ paths: h.paths, ends: [...h.ends], first: h.first })), read };
  }
  /* Dijkstra on a numeric edge property, both directions (roads). Returns the order nodes were settled in. */
  dijkstra(a, prop, type) {
    const dist = /* @__PURE__ */ new Map([[a, 0]]), parent = /* @__PURE__ */ new Map(), done = /* @__PURE__ */ new Set(), order = [];
    let read = 0;
    while (true) {
      let u = null;
      for (const [n, d] of dist) if (!done.has(n) && (u === null || d < dist.get(u) || d === dist.get(u) && n < u)) u = n;
      if (u === null) break;
      done.add(u);
      const front = [];
      for (const { e, to } of this.hop(u, type, "both")) {
        read++;
        const nd = dist.get(u) + e.props[prop];
        if (!done.has(to) && (!dist.has(to) || nd < dist.get(to))) {
          dist.set(to, nd);
          parent.set(to, u);
          front.push(to);
        }
      }
      order.push({ n: u, d: dist.get(u), relaxed: front });
    }
    return { order, dist, parent, read, path: (b) => {
      if (!dist.has(b)) return null;
      const p = [b];
      while (p[0] !== a) p.unshift(parent.get(p[0]));
      return p;
    } };
  }
  /* connected components, ignoring direction, over the given relationship types */
  components(types) {
    const seen = /* @__PURE__ */ new Set(), out = [];
    for (const id of this.nodes.keys()) {
      if (seen.has(id)) continue;
      const comp = [id];
      seen.add(id);
      for (let i = 0; i < comp.length; i++) for (const { e, to } of this.hop(comp[i], null, "both")) {
        if (types && !types.includes(e.type)) continue;
        if (!seen.has(to)) {
          seen.add(to);
          comp.push(to);
        }
      }
      out.push(comp);
    }
    return out;
  }
  /* PageRank by power iteration on out-edges. Pages without out-links share their rank with every page (as NetworkX
     does). Returns the rank after each iteration, starting with the uniform guess. */
  pagerank(d, iters, type) {
    const ids = [...this.nodes.keys()], N = ids.length;
    let r = new Map(ids.map((x) => [x, 1 / N]));
    const hist = [r];
    for (let it = 0; it < iters; it++) {
      const nx = new Map(ids.map((x) => [x, (1 - d) / N]));
      let dang = 0;
      for (const u of ids) {
        const outs = this.nbrs(u, type, "out");
        if (!outs.length) {
          dang += r.get(u);
          continue;
        }
        for (const v of outs) nx.set(v, nx.get(v) + d * r.get(u) / outs.length);
      }
      ids.forEach((x) => nx.set(x, nx.get(x) + d * dang / N));
      r = nx;
      hist.push(r);
    }
    return hist;
  }
};
function nqSeries(n, seed, stepSec) {
  const r = nqRand(seed || 5);
  let v = 21;
  const out = [];
  for (let i = 0; i < n; i++) {
    v += (r() - 0.5) * 0.8 + Math.sin(i / 12) * 0.15;
    out.push({ t: i * (stepSec || 60), v: Math.round(v * 10) / 10 });
  }
  return out;
}
function nqBucket(points, sizeSec, fn) {
  const m = /* @__PURE__ */ new Map();
  points.forEach((p) => {
    const b = Math.floor(p.t / sizeSec) * sizeSec;
    (m.get(b) || m.set(b, []).get(b)).push(p.v);
  });
  return [...m.entries()].map(([t, vs]) => ({ t, n: vs.length, v: fn === "max" ? Math.max(...vs) : fn === "min" ? Math.min(...vs) : Math.round(vs.reduce((s, x) => s + x, 0) / vs.length * 100) / 100 }));
}
function nqDeltaOfDelta(ts) {
  const d = ts.map((t, i) => i ? t - ts[i - 1] : t);
  return d.map((x, i) => i < 2 ? x : x - d[i - 1]);
}

// src/js/41-nosql-1-found.js
import { esc } from "lr-shell";
var NQ_CAP = 1e4;
function nqQueueMs(load, cap) {
  const r = load / cap;
  return r >= 1 ? null : 1 / (1 - r);
}
NQ_SIMS["why-nosql"] = {
  title: "One database server, then many",
  engine: "calc",
  controls: [
    { k: "act", type: "seg", label: "Set-up", opts: [["one", "One big server"], ["many", "Spread over nodes"]], def: "one" },
    { k: "traffic", type: "range", label: "Writes a second at peak", min: 2e3, max: 8e4, step: 2e3, def: 4e4, fmt: nqFmt },
    { k: "nodes", type: "range", label: "Nodes (spread set-up)", min: 2, max: 12, def: 5 }
  ],
  run(p) {
    const steps = [], ramp = [0.1, 0.25, 0.5, 0.75, 1].map((f) => Math.round(p.traffic * f / 100) * 100);
    const users = Array.from({ length: 600 }, (_, i) => "user" + i);
    const share = (n) => {
      const c = new Array(n).fill(0);
      users.forEach((u) => c[nqFnv(u) % n]++);
      return c.map((x) => x / users.length);
    };
    const assume = `Assumption: one server takes ${nqFmt(NQ_CAP)} writes a second; one write needs 1 ms of work, and waiting grows as 1 ÷ (1 − busy share).`;
    if (p.act === "one") {
      ramp.forEach((load, i) => {
        const ms = nqQueueMs(load, NQ_CAP), drop = Math.max(0, load - NQ_CAP), util = Math.min(1, load / NQ_CAP);
        steps.push({
          note: ms ? `${nqFmt(load)} writes a second. The one server is ${Math.round(util * 100)}% busy and each write waits about ${ms.toFixed(1)} ms.` : !drop ? `${nqFmt(load)} writes a second: exactly what the server can take. It is 100% busy, so any small burst makes the queue grow without end.` : `${nqFmt(load)} writes a second, but the server can take only ${nqFmt(NQ_CAP)}. ${nqFmt(drop)} writes a second have nowhere to go: they queue, time out and fail.`,
          why: i === 0 ? "Every write goes to the same machine, because one machine holds all the data." : ms && util > 0.7 ? "Waiting grows fast near the limit: at 90% busy a write waits ten times as long as when idle." : !ms ? "A bigger machine only moves the wall. At some size there is no bigger machine to buy." : "",
          view: { act: "one", load, util, ms, drop, nodes: [{ id: "db", load, cap: NQ_CAP }], msgs: Array.from({ length: Math.min(6, 2 + i) }, (_, j) => ({ from: "app", to: "db", kind: !ms && j > 2 ? "lost" : "write" })) },
          metrics: [["Writes a second", nqFmt(load)], ["Server busy", Math.round(util * 100) + "%", util > 0.85 ? "bad" : ""], ["Wait per write", ms ? ms.toFixed(1) + " ms" : "unbounded", ms ? "" : "bad"], ["Failing writes a second", nqFmt(drop), drop ? "bad" : ""]],
          deep: assume,
          kind: ms ? "info" : "fail"
        });
      });
    } else {
      const sh = share(p.nodes);
      ramp.forEach((load, i) => {
        const per = sh.map((s) => s * load), worst = Math.max(...per), ms = nqQueueMs(worst, NQ_CAP), drop = per.reduce((s, x) => s + Math.max(0, x - NQ_CAP), 0);
        steps.push({
          note: i === 0 ? `${p.nodes} nodes. Each user's data lives on one node, picked by hashing the user's id, so each node gets about 1/${p.nodes} of the writes.` : drop ? `${nqFmt(load)} writes a second. The busiest node gets ${nqFmt(Math.round(worst))}, past its ${nqFmt(NQ_CAP)}: add nodes.` : `${nqFmt(load)} writes a second spread over ${p.nodes} nodes. The busiest node takes ${nqFmt(Math.round(worst))} and a write waits about ${ms.toFixed(1)} ms.`,
          why: i === 0 ? "Hashing spreads users evenly without anyone choosing where each user goes." : "No node holds everything, so no node takes every write. Adding a node adds capacity.",
          view: { act: "many", load, nodes: per.map((l, j) => ({ id: "n" + (j + 1), load: l, cap: NQ_CAP })), msgs: Array.from({ length: Math.min(p.nodes, 6) }, (_, j) => ({ from: "app", to: "n" + (j + 1), kind: "write" })) },
          metrics: [["Writes a second", nqFmt(load)], ["Busiest node", nqFmt(Math.round(worst))], ["Its wait per write", ms ? ms.toFixed(1) + " ms" : "unbounded", ms ? "" : "bad"], ["Failing writes a second", nqFmt(Math.round(drop)), drop ? "bad" : ""], ["Users on the busiest node", Math.round(Math.max(...sh) * 600) + " of 600"]],
          deep: assume + " Users are 600 ids hashed with FNV-1a; real systems hash too (MongoDB, Cassandra and DynamoDB each have their own function).",
          kind: drop ? "fail" : "ok"
        });
      });
      steps.push({ note: `The cost of spreading: a question about many users at once (say, "the 10 newest sign-ups") now has to ask all ${p.nodes} nodes and merge the answers. NoSQL designs avoid such questions or plan for them.`, view: { act: "many", load: p.traffic, nodes: sh.map((s, j) => ({ id: "n" + (j + 1), load: s * p.traffic, cap: NQ_CAP })), fan: true, msgs: sh.map((_, j) => ({ from: "app", to: "n" + (j + 1), kind: "read" })) }, metrics: [["Nodes one cross-user query asks", p.nodes + " of " + p.nodes]], deep: "This is why the rest of the module keeps asking: which questions will the application ask, and can each be answered by one partition?" });
    }
    return { steps };
  },
  draw(v) {
    const W = 1e3, H = 460, n = v.nodes.length;
    const ms = [{ id: "app", kind: "app", x: 500, y: 70, title: "Your app", body: `<span class="nq-big tnum">${nqFmt(v.load)}</span><span class="nq-unit">writes a second</span>` }];
    v.nodes.forEach((d, j) => {
      const x = n === 1 ? 500 : 80 + j * (840 / (n - 1)), u = d.load / d.cap;
      ms.push({
        id: d.id,
        kind: "db",
        x,
        y: 330,
        w: n === 1 ? 1.4 : n > 8 ? 0.8 : 1,
        title: n === 1 ? "Database server" : d.id,
        st: u > 1 ? "bad" : u > 0.85 ? "hot" : v.fan ? "cur" : "ok",
        body: `<div class="nq-gauge${u > 1 ? " over" : u > 0.85 ? " hot" : ""}"><i style="width:${Math.min(100, u * 100).toFixed(1)}%"></i></div><span class="nq-unit tnum">${nqFmt(Math.round(d.load))}/s · ${Math.round(u * 100)}%</span>`
      });
    });
    return nqStage(W, H, ms, v.nodes.map((d) => ["app", d.id, d.load > d.cap ? "bad" : "on"])) + (v.act === "one" && v.drop ? `<p class="nq-cap t-bad">${nqFmt(v.drop)} writes a second fail</p>` : "");
  }
};
var NQ_BLOG = {
  users: [{ id: "u1", name: "Ada" }, { id: "u2", name: "Bo" }, { id: "u3", name: "Cy" }],
  posts: [{ id: "p1", author: "u1", title: "Hello" }, { id: "p2", author: "u2", title: "Caching" }, { id: "p3", author: "u1", title: "Indexes" }, { id: "p4", author: "u3", title: "Queues" }],
  comments: [{ id: "c1", post: "p1", by: "u2", text: "Nice" }, { id: "c2", post: "p2", by: "u1", text: "+1" }, { id: "c3", post: "p2", by: "u3", text: "TTL?" }, { id: "c4", post: "p2", by: "u2", text: "Yes" }, { id: "c5", post: "p3", by: "u2", text: "B-tree?" }, { id: "c6", post: "p4", by: "u1", text: "Retry" }, { id: "c7", post: "p4", by: "u2", text: "DLQ" }, { id: "c8", post: "p1", by: "u3", text: "Hi" }]
};
function nqBlogDocs() {
  const nm = (id) => NQ_BLOG.users.find((u) => u.id === id).name;
  return NQ_BLOG.posts.map((p) => ({ _id: p.id, title: p.title, author: { id: p.author, name: nm(p.author) }, comments: NQ_BLOG.comments.filter((c) => c.post === p.id).map((c) => ({ by: { id: c.by, name: nm(c.by) }, text: c.text })) }));
}
NQ_SIMS["sql-vs-nosql"] = {
  title: "The same blog in tables and in documents",
  engine: "doc",
  controls: [
    { k: "q", type: "seg", label: "The question", opts: [["page", "Show post p2"], ["user", "All of Bo's comments"], ["rename", "Bo renames to Bea"]], def: "page" },
    { k: "store", type: "seg", label: "Stored as", opts: [["sql", "Tables (SQL)"], ["doc", "Documents"]], def: "sql" }
  ],
  run(p) {
    const steps = [];
    const T = { users: NQ_BLOG.users.map((x) => ({ ...x })), posts: NQ_BLOG.posts.map((x) => ({ ...x })), comments: NQ_BLOG.comments.map((x) => ({ ...x })) };
    const coll = new NqCollection("posts");
    coll.insertMany(nqBlogDocs());
    const docs = () => coll.docs.map((d) => nqClone(d));
    if (p.store === "sql") {
      const hl = { users: [], posts: [], comments: [] }, push = (note, extra) => steps.push({ note, view: { store: "sql", T: JSON.parse(JSON.stringify(T)), hl: JSON.parse(JSON.stringify(hl)), ...extra }, ...extra && extra.meta });
      let rows = 0, seeks = 0;
      push("Three tables. Each fact is written once: a user's name lives only in users, and other rows point to it by id.", { meta: { log: [["-- users(id, name), posts(id, author, title), comments(id, post, by, text)", ""]] } });
      if (p.q === "page") {
        seeks++;
        rows++;
        hl.posts.push("p2");
        push("Look up post p2 by its primary key: one index seek, one row.", { meta: { metrics: [["Index seeks", seeks], ["Rows read", rows]], log: [["SELECT * FROM posts WHERE id = 'p2';", "1 row"]] } });
        seeks++;
        rows++;
        hl.users.push("u2");
        push("Its author is u2: a second seek, into users.", { meta: { metrics: [["Index seeks", seeks], ["Rows read", rows]], log: [["… JOIN users ON users.id = posts.author", "Bo"]] } });
        const cs = T.comments.filter((c) => c.post === "p2");
        seeks++;
        rows += cs.length;
        cs.forEach((c) => hl.comments.push(c.id));
        push(`Its comments: a seek on the comments(post) index, then ${cs.length} rows.`, { meta: { metrics: [["Index seeks", seeks], ["Rows read", rows]], log: [["… JOIN comments ON comments.post = posts.id", cs.length + " rows"]] } });
        const who = [...new Set(cs.map((c) => c.by))];
        seeks += who.length;
        rows += who.length;
        who.forEach((u) => hl.users.push(u));
        push(`Each comment shows its writer's name, so ${who.length} more seeks into users. The page needed ${seeks} seeks across 3 tables, joined into one answer.`, { meta: { metrics: [["Index seeks", seeks], ["Rows read", rows], ["Tables touched", 3]], log: [["… JOIN users AS w ON w.id = comments.by", who.length + " rows"]] } });
      } else if (p.q === "user") {
        const cs = T.comments.filter((c) => c.by === "u2");
        seeks++;
        rows += cs.length;
        cs.forEach((c) => hl.comments.push(c.id));
        push(`With an index on comments(by), Bo's comments are one seek away: ${cs.length} rows, wherever the posts are.`, { meta: { metrics: [["Index seeks", seeks], ["Rows read", rows]], log: [["SELECT * FROM comments WHERE by = 'u2';", cs.length + " rows"]] } });
        push("Tables answer questions nobody planned for: any column can get an index, and joins combine anything with anything.", { meta: { metrics: [["Index seeks", seeks], ["Rows read", rows]] } });
      } else {
        T.users.find((u) => u.id === "u2").name = "Bea";
        hl.users.push("u2");
        rows++;
        seeks++;
        push("Bo becomes Bea: one row in users changes. Every page that joins to users shows the new name at once.", { meta: { metrics: [["Rows changed", 1]], log: [["UPDATE users SET name = 'Bea' WHERE id = 'u2';", "UPDATE 1"]] } });
      }
    } else {
      const push = (note, hi, extra) => steps.push({ note, view: { store: "doc", docs: docs(), hi: hi || {} }, ...extra });
      push("One document per post. The author's name and every comment (with its writer's name) are copied inside it, shaped like the page that shows it.", {}, { log: [["db.posts.findOne()", nqShow(coll.docs[0])]] });
      if (p.q === "page") {
        const e = coll.explain({ _id: "p2" });
        push("Show post p2: one read by _id returns the whole page. No joins.", { p2: ["title", "author", "comments"] }, { log: [['db.posts.findOne({ _id: "p2" })', "1 document"]], metrics: [["Documents read", e.executionStats.totalDocsExamined], ["Index keys read", e.executionStats.totalKeysExamined], ["Plan", e.winningPlan.inputStage ? "IXSCAN _id_" : "COLLSCAN"]] });
      } else if (p.q === "user") {
        const e = coll.explain({ "comments.by.id": "u2" }), found = coll.find({ "comments.by.id": "u2" });
        const hi = {};
        found.forEach((d) => hi[d._id] = d.comments.map((c, i) => c.by.id === "u2" ? "comments." + i : null).filter(Boolean));
        push(`Bo's comments are spread through ${found.length} posts. With no index on comments.by.id, every post document has to be read.`, hi, { log: [['db.posts.find({ "comments.by.id": "u2" })', found.length + " documents"]], metrics: [["Documents read", e.executionStats.totalDocsExamined, "bad"], ["Documents returned", e.executionStats.nReturned], ["Plan", "COLLSCAN", "bad"]] });
        coll.createIndex({ "comments.by.id": 1 });
        const e2 = coll.explain({ "comments.by.id": "u2" });
        push(`Add a multikey index on comments.by.id and it drops to ${e2.executionStats.totalDocsExamined} documents read. Documents can be indexed too, but each new question needs its own plan.`, hi, { log: [['db.posts.createIndex({ "comments.by.id": 1 })', "comments.by.id_1"]], metrics: [["Documents read", e2.executionStats.totalDocsExamined], ["Index keys read", e2.executionStats.totalKeysExamined], ["Plan", "IXSCAN comments.by.id_1"]] });
      } else {
        const a = coll.updateMany({ "author.id": "u2" }, { $set: { "author.name": "Bea" } });
        const b = coll.updateMany({ "comments.by.id": "u2" }, { $set: { "comments.$[c].by.name": "Bea" } }, { arrayFilters: [{ "c.by.id": "u2" }] });
        const hi = {};
        coll.docs.forEach((d) => {
          const h = [];
          if (d.author.id === "u2") h.push("author.name");
          d.comments.forEach((c, i) => {
            if (c.by.id === "u2") h.push("comments." + i + ".by.name");
          });
          if (h.length) hi[d._id] = h;
        });
        const copies = Object.values(hi).reduce((s, h) => s + h.length, 0);
        push(`Bo becomes Bea. The name was copied into ${copies} places across ${Object.keys(hi).length} documents, and every copy has to be found and changed.`, hi, { log: [['db.posts.updateMany({ "author.id": "u2" }, { $set: { "author.name": "Bea" } })', `matched ${a.matchedCount}, modified ${a.modifiedCount}`], ['db.posts.updateMany({ "comments.by.id": "u2" },\n  { $set: { "comments.$[c].by.name": "Bea" } },\n  { arrayFilters: [{ "c.by.id": "u2" }] })', `matched ${b.matchedCount}, modified ${b.modifiedCount}`]], metrics: [["Copies of the name", copies, "warn"], ["Documents changed", a.modifiedCount + b.modifiedCount]] });
        push("That is the price of copying data to make reads fast. Many apps accept it for names that rarely change, or keep only the id and look the name up.", hi, {});
      }
    }
    return { steps };
  },
  draw(v) {
    if (v.store === "sql") {
      const t = (name, cols, rows) => `<div class="nq-tbox"><div class="nq-tname">${name}</div>${nqTable(cols, rows.map((r) => ({ ...r, _k: name + r.id, _c: v.hl[name].includes(r.id) ? "hi" : "" })))}</div>`;
      return `<div class="nq-tables">${t("users", [["id", "id"], ["name", "name"]], v.T.users)}${t("posts", [["id", "id"], ["author", "author"], ["title", "title"]], v.T.posts)}${t("comments", [["id", "id"], ["post", "post"], ["by", "by"], ["text", "text"]], v.T.comments)}</div>`;
    }
    return `<div class="nq-docs">${v.docs.map((d) => nqDocCard(d, { k: "d" + d._id, hi: v.hi[d._id] || [], dim: Object.keys(v.hi).length && !v.hi[d._id] })).join("")}</div>`;
  }
};
NQ_SIMS["document-db"] = {
  title: "A collection of documents",
  engine: "doc",
  controls: [
    { k: "doc", type: "text", label: "Insert a document", def: '{ name: "Lin", address: { city: "Pune", zip: "411001" }, langs: ["Go", "SQL"] }' },
    { k: "filter", type: "text", label: "Then find", def: '{ "address.city": "Pune" }' }
  ],
  run(p) {
    const c = new NqCollection("people"), steps = [];
    const seed = [{ name: "Ana", age: 31, address: { city: "Lagos" } }, { name: "Ben", address: { city: "Pune", zip: "411002" }, langs: ["Java"] }, { name: "Cy", age: 24, pets: [{ kind: "cat", name: "Mo" }] }];
    steps.push({ note: "An empty collection called people. Unlike a table, it has no columns to declare first.", view: { docs: [] }, log: [['db.createCollection("people")', "{ ok: 1 }"]] });
    seed.forEach((d) => {
      const r = c.insertOne(d);
      steps.push({ note: `Insert ${d.name}. ${d.address && d.pets ? "" : d.pets ? "This one has a list of pets, each a small document of its own." : d.langs ? "This one has a zip code and a list of languages; the others do not, and that is fine." : "A document is a set of fields; a field can hold a value, a list, or another document."} MongoDB gives it a unique _id.`, view: { docs: c.docs.map(nqClone), fresh: String(r.insertedId.$oid) }, log: [[`db.people.insertOne(${nqShow(d, 0)})`, `{ acknowledged: true, insertedId: ObjectId("${r.insertedId.$oid}") }`]], metrics: [["Documents", c.docs.length]] });
    });
    const mine = nqTry(() => nqParse(p.doc));
    if (mine.err !== void 0 || typeof mine !== "object" || Array.isArray(mine)) steps.push({ note: `Your document could not be read: ${esc(mine.err || "it must be a { … } document")}. Fix it in Inputs and press Run.`, view: { docs: c.docs.map(nqClone) }, log: [["db.people.insertOne(…)", "SyntaxError: " + (mine.err || "not a document"), "bad"]], kind: "fail" });
    else {
      const r = nqTry(() => c.insertOne(mine));
      steps.push(r.err ? { note: "The insert failed: " + esc(r.err), view: { docs: c.docs.map(nqClone) }, log: [[`db.people.insertOne(${nqShow(mine, 0)})`, r.err, "bad"]], kind: "fail" } : { note: "Your document goes in as it is. Its shape did not need to match the others.", view: { docs: c.docs.map(nqClone), fresh: r.insertedId.$oid || String(r.insertedId) }, log: [[`db.people.insertOne(${nqShow(mine, 0)})`, `{ acknowledged: true, insertedId: ${nqShow(r.insertedId)} }`]], metrics: [["Documents", c.docs.length], ["BSON size of yours", nqBson(c.docs[c.docs.length - 1]).size + " bytes"]] });
    }
    const f = nqTry(() => nqParse(p.filter));
    if (f.err !== void 0 || typeof f !== "object") steps.push({ note: "Your filter could not be read: " + esc(f.err || "it must be a { … } document"), view: { docs: c.docs.map(nqClone) }, kind: "fail" });
    else {
      const res = nqTry(() => c.find(f));
      if (res.err) steps.push({ note: "The query failed: " + esc(res.err), view: { docs: c.docs.map(nqClone) }, log: [[`db.people.find(${nqShow(f, 0)})`, res.err, "bad"]], kind: "fail" });
      else {
        const ids = new Set(res.map((d) => JSON.stringify(d._id))), paths = Object.keys(f).filter((k) => k[0] !== "$");
        const e = c.explain(f);
        steps.push({
          note: `find(${esc(nqShow(f, 0))}) checks every document${paths.some((x) => x.includes(".")) ? " and reaches inside nested documents with the dotted path" : ""}. ${res.length} match${res.length === 1 ? "es" : ""}.${c.docs.some((d) => paths.some((k) => nqGet(d, k) === void 0)) ? " Documents without the field simply do not match." : ""}`,
          view: { docs: c.docs.map(nqClone), match: [...ids], paths },
          log: [[`db.people.find(${nqShow(f, 0)})`, res.length ? res.map((d) => nqShow(d, 0)).join("\n") : "(no documents)"]],
          metrics: [["Matched", res.length], ["Documents examined", e.executionStats.totalDocsExamined], ["Plan", e.winningPlan.stage === "COLLSCAN" ? "COLLSCAN (no index yet)" : "IXSCAN"]]
        });
      }
    }
    return { steps };
  },
  draw(v) {
    if (!v.docs.length) return `<div class="nq-empty-c">people · 0 documents</div>`;
    const m = v.match ? new Set(v.match) : null;
    return `<div class="nq-docs">${v.docs.map((d) => {
      const k = JSON.stringify(d._id);
      return nqDocCard(d, { k: "d" + k, hi: m && m.has(k) ? v.paths : [], dim: m && !m.has(k), cls: v.fresh && d._id && (d._id.$oid === v.fresh || String(d._id) === v.fresh) ? "fresh" : m && m.has(k) ? "match" : "" });
    }).join("")}</div>`;
  }
};
NQ_SIMS["key-value-db"] = {
  title: "Keys, values and hash buckets",
  engine: "redis",
  controls: [{ k: "cmds", type: "text", label: "Commands (separate with ;)", def: 'SET user:7 Ada; SET user:9 Bo; SET cart:7 "3 items"; GET user:7; GET user:4; KEYS user:*' }],
  run(p) {
    const r = new NqRedis(), B = 8, steps = [];
    const view = (hot, ok, scan) => ({ buckets: Array.from({ length: B }, (_, b) => [...r.db.keys()].filter((k) => nqFnv(k) % B === b).map((k) => ({ k, v: r.db.get(k).type === "string" ? r.db.get(k).v : r.db.get(k).type }))), hot, ok, scan });
    steps.push({ note: `A key-value store is a giant dictionary. This one has ${B} buckets; a key's hash picks its bucket, so finding a key never needs a search.`, view: view() });
    const cmds = String(p.cmds).split(";").map((s) => s.trim()).filter(Boolean).slice(0, 14);
    let gets = 0;
    for (const line of cmds) {
      const out = r.run(line), argv = nqTry(() => nqRSplit(line), []), cmd = (argv[0] || "").toUpperCase(), key = argv[1];
      const reply = out.ok ? nqRShow(out.v) : "(error) " + out.err;
      if (cmd === "KEYS") {
        steps.push({ note: `${esc(line)} has no bucket to go to: it has to look at every key in every bucket. Fine for 4 keys; a production store with millions blocks while it does this.`, view: { ...view(null, null, true) }, log: [[line, reply, out.ok ? "" : "bad"]], metrics: [["Keys looked at", r.db.size, "warn"], ["Buckets visited", B + " of " + B]] });
        continue;
      }
      if (!key || !out.ok) {
        steps.push({ note: out.ok ? esc(line) : `That command failed: ${esc(out.err)}`, view: view(), log: [[line, reply, out.ok ? "" : "bad"]], kind: out.ok ? "info" : "fail" });
        continue;
      }
      const b = nqFnv(key) % B;
      if (cmd === "GET") gets++;
      steps.push({
        note: cmd === "GET" ? out.v === null ? `GET ${esc(key)}: hash it, go to bucket ${b}, and it is not there. The answer is nil, found just as fast.` : `GET ${esc(key)}: hash it, go straight to bucket ${b}, and the value is ${esc(out.v)}. One step, however many keys there are.` : `${cmd} ${esc(key)}: the hash of "${esc(key)}" picks bucket ${b}.`,
        view: view(b, out.ok && out.v !== null),
        log: [[line, reply]],
        metrics: [["Bucket", b], ["FNV-1a hash", nqFnv(key)], ["Keys stored", r.db.size]]
      });
    }
    steps.push({ note: 'The value is opaque to the store: it cannot answer "which users are named Ada?" without reading everything. You choose keys that match the questions you will ask.', view: view() });
    return { steps };
  },
  draw(v) {
    return `<div class="nq-buckets">${v.buckets.map((b, i) => `<div class="nq-bk${v.hot === i ? v.ok ? " hit" : " miss" : ""}${v.scan ? " scan" : ""}" data-node="b${i}"><span class="nq-bkn">bucket ${i}</span>${b.map((x) => `<span class="nq-kv" data-k="kv-${nqEsc(x.k)}"><b>${nqEsc(x.k)}</b><span>${nqEsc(x.v)}</span></span>`).join("") || '<span class="nq-null">empty</span>'}</div>`).join("")}</div>`;
  }
};
NQ_SIMS["wide-column-db"] = {
  title: "Partitions and clustering columns",
  engine: "dist",
  controls: [{ k: "q", type: "seg", label: "Query", opts: [["range", "Sensor s2, 10:00 to 10:20"], ["latest", "Latest reading of s4"], ["temp", "Any reading above 24°"]], def: "range" }],
  run(p) {
    const nodes = ["A", "B", "C", "D"], ring = nqRing(nodes, { vnodes: 4 }), r = nqRand(4);
    const rows = [];
    ["s1", "s2", "s3", "s4", "s5", "s6"].forEach((s) => {
      for (let m = 0; m < 30; m += 5) rows.push({ sensor: s, ts: `10:${String(m).padStart(2, "0")}`, temp: Math.round((19 + r() * 7) * 10) / 10 });
    });
    const parts = {};
    rows.forEach((x) => (parts[x.sensor] = parts[x.sensor] || []).push(x));
    Object.values(parts).forEach((a) => a.sort((x, y) => x.ts < y.ts ? -1 : 1));
    const place = {};
    Object.keys(parts).forEach((s) => place[s] = ring.owners(s, 1)[0]);
    const base = (hl) => ({ nodes: nodes.map((n) => ({ id: n, parts: Object.keys(parts).filter((s) => place[s] === n).map((s) => ({ s, rows: parts[s], tok: nqMurmur3(s).toString() })) })), hl: hl || {} });
    const steps = [{ note: "CREATE TABLE readings (sensor text, ts text, temp float, PRIMARY KEY ((sensor), ts)). The partition key, sensor, decides which node stores the rows; the clustering column, ts, keeps them sorted inside the partition.", view: base(), log: [["CREATE TABLE readings (sensor text, ts text, temp float,\n  PRIMARY KEY ((sensor), ts));", ""]] }];
    steps.push({ note: "Each sensor name is hashed with Murmur3 to a token on the ring; the node owning that part of the ring holds the whole partition.", view: base(), metrics: Object.keys(parts).map((s) => [s + " token", nqMurmur3(s).toString().slice(0, 9) + "…"]), deep: "These tokens are what Cassandra's Murmur3Partitioner computes for these keys (checked against the DataStax driver)." });
    if (p.q === "range" || p.q === "latest") {
      const s = p.q === "range" ? "s2" : "s4", n = place[s];
      const hit = p.q === "range" ? parts[s].filter((x) => x.ts >= "10:00" && x.ts <= "10:20") : [parts[s][parts[s].length - 1]];
      const cql = p.q === "range" ? `SELECT * FROM readings WHERE sensor = 's2' AND ts >= '10:00' AND ts <= '10:20';` : `SELECT * FROM readings WHERE sensor = 's4' ORDER BY ts DESC LIMIT 1;`;
      steps.push({ note: `The query names the partition key, so the coordinator hashes ${s} and asks only node ${n}.`, view: { ...base({ node: n, part: s }), msgs: [{ from: "client", to: "node" + n, kind: "read", label: s }] }, log: [[cql, ""]] });
      steps.push({ note: `Inside the partition the rows are already sorted by ts, so the answer is one contiguous slice: ${hit.length} row${hit.length > 1 ? "s" : ""}, read in order.`, view: base({ node: n, part: s, rows: hit.map((x) => s + x.ts) }), log: [[cql, hit.map((x) => `${x.sensor} | ${x.ts} | ${x.temp}`).join("\n")]], metrics: [["Nodes asked", "1 of 4"], ["Partitions read", 1], ["Rows read", hit.length]] });
    } else {
      const hit = rows.filter((x) => x.temp > 24);
      steps.push({ note: "temp is not part of the key. Cassandra refuses the query unless you add ALLOW FILTERING, because it would have to read every partition on every node.", view: base(), log: [[`SELECT * FROM readings WHERE temp > 24;`, "InvalidRequest: Cannot execute this query as it might involve data filtering … use ALLOW FILTERING", "bad"]], kind: "fail" });
      steps.push({ note: `With ALLOW FILTERING it runs: all 4 nodes, all ${Object.keys(parts).length} partitions, all ${rows.length} rows read to keep ${hit.length}.`, view: { ...base({ all: true, rows: hit.map((x) => x.sensor + x.ts) }), msgs: nodes.map((n) => ({ from: "client", to: "node" + n, kind: "read" })) }, log: [[`SELECT * FROM readings WHERE temp > 24 ALLOW FILTERING;`, hit.length + " rows"]], metrics: [["Nodes asked", "4 of 4", "bad"], ["Rows read", rows.length, "bad"], ["Rows returned", hit.length]] });
      steps.push({ note: "The fix in a wide-column store is another table keyed for this question (for example partitioned by day, clustered by temp), written alongside the first. One table per query is normal here.", view: base() });
    }
    return { steps };
  },
  draw(v) {
    const W = 1e3, H = 520;
    const ms = [{ id: "client", kind: "client", x: 500, y: 46, title: "Client" }, ...v.nodes.map((n, i) => ({
      id: "node" + n.id,
      kind: "node",
      x: 130 + i * 247,
      y: 290,
      w: 1.05,
      title: "Node " + n.id,
      st: v.hl.all || v.hl.node === n.id ? "cur" : "",
      body: n.parts.map((pt) => `<div class="nq-part${v.hl.part === pt.s || v.hl.all ? " on" : ""}" data-k="pt-${pt.s}"><div class="nq-ph">${pt.s}</div>${pt.rows.map((x) => `<span class="nq-cell${v.hl.rows && v.hl.rows.includes(pt.s + x.ts) ? " hi" : ""}">${x.ts}<em>${x.temp}</em></span>`).join("")}</div>`).join("") || '<span class="nq-null">no partitions</span>'
    }))];
    return nqStage(W, H, ms, v.nodes.map((n) => ["client", "node" + n.id, v.hl.all || v.hl.node === n.id ? "on" : ""]));
  }
};
var NQ_PEOPLE = { ana: [120, 220], ben: [300, 110], cy: [310, 330], dee: [500, 60], eli: [520, 220], fay: [500, 400], gus: [700, 120], hal: [720, 320], ivy: [880, 220], jo: [880, 420] };
var NQ_FRIENDS = [["ana", "ben"], ["ana", "cy"], ["ben", "dee"], ["ben", "eli"], ["cy", "eli"], ["cy", "fay"], ["dee", "gus"], ["eli", "gus"], ["eli", "hal"], ["fay", "hal"], ["gus", "ivy"], ["hal", "ivy"], ["hal", "jo"]];
NQ_SIMS["graph-db"] = {
  title: "Friends of friends",
  engine: "graph",
  controls: [{ k: "start", type: "select", label: "Start from", opts: Object.keys(NQ_PEOPLE).map((x) => [x, x]), def: "ana" }, { k: "hops", type: "range", label: "Hops", min: 1, max: 4, def: 2 }],
  run(p) {
    const g = new NqGraph();
    Object.keys(NQ_PEOPLE).forEach((x) => g.addNode(x, "Person"));
    NQ_FRIENDS.forEach(([a, b]) => g.addEdge(a, "FRIEND", b));
    const r = g.bfs(p.start, "FRIEND", p.hops, "both"), steps = [], E = NQ_FRIENDS.length * 2;
    const seen = [p.start];
    let followed = 0;
    steps.push({ note: `${Object.keys(NQ_PEOPLE).length} people and ${NQ_FRIENDS.length} friendships. Start at ${p.start}.`, view: { layers: [[p.start]], edges: [] }, log: [[`MATCH (me:Person {name: '${p.start}'})-[:FRIEND*1..${p.hops}]-(other)
RETURN DISTINCT other.name;`, ""]] });
    const used = [];
    for (let h = 1; h < r.layers.length; h++) {
      const front = r.layers[h - 1];
      front.forEach((n) => g.nbrs(n, "FRIEND", "both").forEach((m) => {
        followed++;
        if (r.layers[h].includes(m) && r.parent.get(m) === n) used.push([n, m]);
      }));
      seen.push(...r.layers[h]);
      const probes = front.length * Math.ceil(Math.log2(E));
      steps.push({
        note: `Hop ${h}: from ${front.join(", ")}, follow each person's own friend list. New: ${r.layers[h].join(", ")}.`,
        why: "A graph database stores each node's edges with the node, so one hop reads only those edges: the cost follows the edges you touch, not the size of the whole graph.",
        view: { layers: r.layers.slice(0, h + 1), edges: used.slice() },
        metrics: [["Hop", h], ["People reached", seen.length - 1], ["Edges followed so far", followed], ["Same hop in SQL: index probes", probes]],
        deep: `In SQL, each hop is a self-join on friendships(a, b): for each of the ${front.length} people in the frontier, an index lookup costs about log₂(${E}) ≈ ${Math.ceil(Math.log2(E))} page steps. At four or five hops, and millions of rows, those joins dominate; the graph keeps following pointers.`
      });
    }
    steps.push({ note: `Within ${p.hops} hop${p.hops > 1 ? "s" : ""} of ${p.start}: ${seen.length - 1} people. Suggestions (friends of friends you do not know yet, by mutual friends): ${g.suggest(p.start, "FRIEND").slice(0, 3).map((x) => `${x.n} (${x.mutual})`).join(", ") || "none"}.`, view: { layers: r.layers, edges: used }, metrics: [["Reached", seen.length - 1], ["Edges followed", followed]] });
    return { steps };
  },
  draw(v) {
    const at = {};
    v.layers.forEach((L, i) => L.forEach((n) => at[n] = i));
    const used = new Set(v.edges.map(([a, b]) => [a, b].sort().join("-")));
    return `<div class="nq-graph"><svg viewBox="0 0 1000 470" aria-hidden="true">${NQ_FRIENDS.map(([a, b]) => {
      const A = NQ_PEOPLE[a], B = NQ_PEOPLE[b];
      return `<line class="${used.has([a, b].sort().join("-")) ? "on" : ""}" x1="${A[0]}" y1="${A[1] + 20}" x2="${B[0]}" y2="${B[1] + 20}"/>`;
    }).join("")}</svg>
      ${Object.entries(NQ_PEOPLE).map(([n, [x, y]]) => `<span class="nq-gn${at[n] === 0 ? " me" : at[n] != null ? " h" + Math.min(at[n], 4) : ""}" data-k="g-${n}" style="left:${x / 10}%;top:${(y + 20) / 4.7}%">${n}${at[n] ? `<em>${at[n]}</em>` : ""}</span>`).join("")}</div>`;
  }
};
NQ_SIMS["time-series-db"] = {
  title: "Readings in time chunks",
  engine: "ts",
  controls: [{ k: "bucket", type: "seg", label: "Downsample to", opts: [["600", "10 minutes"], ["1800", "30 minutes"]], def: "600" }, { k: "keep", type: "range", label: "Keep raw data for (hours)", min: 1, max: 5, def: 3 }],
  run(p) {
    const raw = nqSeries(360, 9, 60), steps = [], bs = +p.bucket;
    const chunk = (t) => Math.floor(t / 3600);
    const view = (upto, extra) => ({ pts: raw.slice(0, upto), down: extra && extra.down, gone: extra && extra.gone || 0, n: upto, mark: extra && extra.mark });
    steps.push({ note: "A temperature sensor reports once a minute. New readings always arrive at the end of time, never in the middle: that is what time-series stores are built around.", view: view(30), metrics: [["Readings", 30]] });
    for (let h = 1; h <= 6; h++) steps.push({ note: `Hour ${h} closes. Its ${60} readings are sealed into one chunk; recent chunks stay in memory, older ones are compressed on disk.`, view: view(h * 60, { mark: h }), metrics: [["Readings", h * 60], ["Chunks", h]] });
    const ts = raw.map((x) => x.t), dod = nqDeltaOfDelta(ts);
    const bits = dod.reduce((s, d, i) => s + (i < 2 ? 64 : d === 0 ? 1 : Math.abs(d) <= 63 ? 9 : Math.abs(d) <= 255 ? 12 : Math.abs(d) <= 2047 ? 16 : 36), 0);
    steps.push({ note: `Compression: store the difference between differences of timestamps. Readings exactly 60 s apart become 0, 0, 0… Here ${dod.slice(2).filter((x) => x === 0).length} of ${dod.length - 2} timestamps encode as a single 0 bit.`, view: view(360, { mark: 6 }), metrics: [["Timestamps as raw 64-bit", nqFmt(ts.length * 8) + " bytes"], ["With delta of delta", nqFmt(Math.ceil(bits / 8)) + " bytes"], ["Saved", Math.round(100 - 100 * bits / (ts.length * 64)) + "%"]], deep: "The bit sizes follow the Gorilla scheme (Facebook, 2015): 0 → 1 bit; small differences → a short prefix plus 7, 9 or 12 bits; anything else → 36 bits.", log: [["first deltas of delta", dod.slice(0, 8).join(", ") + " …"]] });
    const down = nqBucket(raw, bs);
    steps.push({ note: `Downsample: average every ${bs / 60} minutes. ${raw.length} readings become ${down.length} points: enough for a month-long chart, at ${Math.round(100 * down.length / raw.length)}% of the size.`, view: view(360, { down, mark: 6 }), metrics: [["Raw points", raw.length], ["Downsampled points", down.length]], log: [[`SELECT time_bucket('${bs / 60} minutes', t) AS bucket, avg(temp) FROM readings GROUP BY bucket;`, down.slice(0, 3).map((x) => `${x.t / 60} min | ${x.v}`).join("\n") + "\n…"]] });
    const drop = Math.max(0, 6 - p.keep);
    steps.push({ note: `Retention: keep raw data for ${p.keep} hour${p.keep > 1 ? "s" : ""}. ${drop ? `The ${drop} oldest chunk${drop > 1 ? "s are" : " is"} dropped whole, which is a cheap file delete, not ${drop * 60} row deletes.` : "Nothing is old enough to drop yet."} The downsampled series stays.`, view: view(360, { down, gone: drop * 60, mark: 6 }), metrics: [["Chunks dropped", drop], ["Raw readings kept", 360 - drop * 60]], log: [[`SELECT drop_chunks('readings', older_than => INTERVAL '${p.keep} hours');`, drop + " chunks dropped"]] });
    return { steps };
  },
  draw(v) {
    const W = 1e3, H = 300, lo = 17, hi = 27, x = (t) => 20 + t / 21600 * 960, y = (val) => H - 20 - (val - lo) / (hi - lo) * (H - 40);
    const raw = v.pts.filter((p) => p.t >= v.gone * 60);
    const path = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)} ${y(p.v).toFixed(1)}`).join("");
    return `<div class="nq-ts"><svg viewBox="0 0 ${W} ${H}" aria-label="Temperature readings">
      ${[0, 1, 2, 3, 4, 5].map((h) => `<rect class="nq-chunk${h < v.gone / 60 ? " gone" : h < (v.mark || 0) ? " sealed" : ""}" x="${x(h * 3600)}" y="8" width="${x(3600) - x(0) - 2}" height="${H - 24}" rx="6"/><text class="nq-chl" x="${x(h * 3600) + 8}" y="24">hour ${h + 1}</text>`).join("")}
      <path class="nq-raw" d="${path(raw)}"/>${v.down ? `<path class="nq-down" d="${path(v.down.map((d) => ({ t: d.t + 300, v: d.v })))}"/>${v.down.map((d) => `<circle class="nq-dp" cx="${x(d.t + 300)}" cy="${y(d.v)}" r="4"/>`).join("")}` : ""}</svg>
      <p class="lx-key"><span><i></i>raw readings (${raw.length})</span>${v.down ? `<span><i class="on"></i>downsampled (${v.down.length})</span>` : ""}</p></div>`;
  }
};
var NQ_FOODS = { "mango sorbet": [0.05, 0.1], "fruit salad": [0.1, 0.2], "tiramisu": [0.15, 0.6], "cheesecake": [0.2, 0.75], "pancakes": [0.3, 0.7], "miso soup": [0.85, 0.2], "green salad": [0.7, 0.1], "ramen": [0.9, 0.7], "lasagne": [0.85, 0.9], "burrito": [0.8, 0.85], "sushi": [0.75, 0.4], "honey toast": [0.25, 0.45] };
NQ_SIMS["vector-db"] = {
  title: "Find dishes like this one",
  engine: "vector",
  controls: [{ k: "q", type: "select", label: "I feel like", opts: Object.keys(NQ_FOODS).map((x) => [x, x]), def: "tiramisu" }, { k: "k", type: "range", label: "How many results", min: 1, max: 5, def: 3 }, { k: "metric", type: "seg", label: "Distance", opts: [["euclidean", "Euclidean"], ["cosine", "Cosine"]], def: "euclidean" }],
  run(p) {
    const pts = Object.entries(NQ_FOODS).map(([n, v], i) => ({ id: i, n, v })).filter((x) => x.n !== p.q), q = NQ_FOODS[p.q], f = NQ_METRIC[p.metric].f;
    const steps = [{ note: `Each dish is stored as a vector: two numbers, sweet to savoury and light to filling (built by hand for this lesson). "${p.q}" is at (${q.join(", ")}).`, view: { q, pts, d: {}, top: [] }, log: [['keyword search: dishes whose name contains "' + p.q.split(" ")[0] + '"', pts.filter((x) => x.n.includes(p.q.split(" ")[0])).map((x) => x.n).join(", ") || "(none)"]] }];
    const d = {};
    pts.forEach((x) => d[x.n] = f(x.v, q));
    steps.push({ note: `Measure the ${NQ_METRIC[p.metric].name} from "${p.q}" to every dish. A keyword search would find nothing, because no other dish shares its words.`, view: { q, pts, d, top: [] }, metrics: pts.slice().sort((a, b) => d[a.n] - d[b.n]).slice(0, 6).map((x) => [x.n, d[x.n].toFixed(3)]) });
    const top = nqKnn(pts, q, p.k, p.metric).hits.map((h) => pts.find((x) => x.id === pts[h.i].id).n);
    steps.push({
      note: `The ${p.k} nearest: ${top.join(", ")}. Near in this space means similar in the qualities the vectors describe.`,
      view: { q, pts, d, top },
      metrics: [["Distances computed", pts.length], ...top.map((n) => [n, d[n].toFixed(3)])],
      log: [[`db.dishes.aggregate([{ $vectorSearch: { queryVector: [${q.join(", ")}], path: "taste", limit: ${p.k} } }])`, top.join("\n")]],
      deep: p.metric === "cosine" ? "Cosine compares directions from the origin and ignores length. With only two numbers, dishes in the same direction (say, both mostly savoury) count as alike even if one is much heavier." : "Euclidean distance is the straight line between the two points."
    });
    steps.push({ note: `Comparing with every vector is fine for ${pts.length} dishes. For millions, vector databases build an index (HNSW, IVF) that checks a small fraction and returns almost the same answer. The vector lessons show how.`, view: { q, pts, d, top } });
    return { steps };
  },
  draw(v) {
    const X = (a) => 60 + a * 880, Y = (b) => 420 - b * 380;
    return `<div class="nq-plane"><svg viewBox="0 0 1000 460" aria-hidden="true"><line class="nq-ax" x1="60" y1="420" x2="960" y2="420"/><line class="nq-ax" x1="60" y1="420" x2="60" y2="30"/>
      <text class="nq-axl" x="60" y="448">sweet</text><text class="nq-axl" x="960" y="448" text-anchor="end">savoury</text><text class="nq-axl" x="70" y="40">filling</text>
      ${v.top.map((n) => {
      const p = v.pts.find((x) => x.n === n);
      return `<line class="nq-near" x1="${X(v.q[0])}" y1="${Y(v.q[1])}" x2="${X(p.v[0])}" y2="${Y(p.v[1])}"/>`;
    }).join("")}</svg>
      ${v.pts.map((p) => `<span class="nq-pt${v.top.includes(p.n) ? " top" : ""}" data-k="f-${nqEsc(p.n)}" style="left:${X(p.v[0]) / 10}%;top:${Y(p.v[1]) / 4.6}%"><i></i>${nqEsc(p.n)}${v.d[p.n] != null ? `<em>${v.d[p.n].toFixed(2)}</em>` : ""}</span>`).join("")}
      <span class="nq-pt q" style="left:${X(v.q[0]) / 10}%;top:${Y(v.q[1]) / 4.6}%"><i></i>query</span></div>`;
  }
};
NQ_SIMS["flexible-schema"] = {
  title: "Shapes change; typos too",
  engine: "doc",
  controls: [{ k: "val", type: "seg", label: "Schema validation", opts: [["off", "Off"], ["on", "On"]], def: "off" }],
  run(p) {
    const validator = { $jsonSchema: { required: ["name", "price"], properties: { name: { bsonType: "string" }, price: { bsonType: ["int", "double"], minimum: 0 } } } };
    const c = new NqCollection("products", p.val === "on" ? { validator } : {}), steps = [];
    steps.push({ note: p.val === "on" ? "A products collection with a validator: every document needs a name (text) and a price (a number, zero or more). Anything else is free." : "A products collection with no rules at all.", view: { docs: [] }, log: [[p.val === "on" ? `db.createCollection("products", { validator: ${nqShow(validator, 0)} })` : 'db.createCollection("products")', "{ ok: 1 }"]] });
    const ins = [
      [{ name: "Notebook", price: 4, pages: 120 }, "A book has pages."],
      [{ name: "T-shirt", price: 12, size: "M", colour: "blue" }, "A shirt has a size and colour instead. Same collection, different fields: no migration needed."],
      [{ name: "Gift card", price: 25, delivery: { email: true } }, "Next year the shop adds gift cards with a delivery option. The old documents do not change."],
      [{ name: "Mug", prcie: 8 }, "A typo: prcie instead of price."]
    ];
    for (const [d, say] of ins) {
      const r = nqTry(() => c.insertOne(d));
      steps.push(r.err ? { note: `${say} The validator rejects it: ${esc(r.err.replace(/^DocumentValidationFailure: /, ""))}.`, view: { docs: c.docs.map(nqClone), bad: d }, log: [[`db.products.insertOne(${nqShow(d, 0)})`, "MongoServerError: " + r.err, "bad"]], kind: "fail" } : { note: `${say}${d.prcie ? " With no validator it is stored without complaint." : ""}`, view: { docs: c.docs.map(nqClone), fresh: c.docs.length - 1 }, log: [[`db.products.insertOne(${nqShow(d, 0)})`, "{ acknowledged: true }"]], metrics: [["Documents", c.docs.length], ["Distinct field names", new Set(c.docs.flatMap((x) => Object.keys(x))).size]] });
    }
    const cheap = c.find({ price: { $lt: 10 } });
    steps.push({ note: `find({ price: { $lt: 10 } }) returns ${cheap.map((d) => d.name).join(", ")}. ${p.val === "off" ? "The mug costs 8 but is missing: its price is stored under the wrong name, and nothing warned anyone." : "The mug never got in, so the data stayed honest."}`, view: { docs: c.docs.map(nqClone), match: cheap.map((d) => d.name) }, log: [["db.products.find({ price: { $lt: 10 } })", cheap.map((d) => nqShow(d, 0)).join("\n")]], kind: p.val === "off" ? "stale" : "ok" });
    return { steps };
  },
  draw(v) {
    return `<div class="nq-docs">${v.docs.map((d, i) => nqDocCard(d, { k: "p" + d.name, hideId: true, cls: v.fresh === i ? "fresh" : v.match && v.match.includes(d.name) ? "match" : d.prcie ? "warn" : "", dim: v.match && !v.match.includes(d.name) })).join("")}${v.bad ? nqDocCard(v.bad, { k: "bad", cls: "rejected", title: "rejected" }) : ""}</div>`;
  }
};
function nqOrders() {
  const r = nqRand(21), out = [];
  for (let i = 0; i < 36; i++) {
    const c = "c" + (1 + Math.floor(r() * 6)), d = `2025-${String(1 + Math.floor(r() * 11)).padStart(2, "0")}-${String(1 + Math.floor(r() * 27)).padStart(2, "0")}`;
    out.push({ orderId: "o" + (1001 + i), customer: c, date: d, total: Math.round(r() * 300), lines: "x".repeat(900 + Math.floor(r() * 900)) });
  }
  return out;
}
NQ_SIMS["access-patterns"] = {
  title: "Design the key for the questions",
  engine: "ddb",
  controls: [{ k: "design", type: "seg", label: "Key design", opts: [["id", "Key: orderId"], ["cust", "Key: customer + date"], ["both", "Customer + date, and an index on orderId"]], def: "id" }],
  run(p) {
    const O = nqOrders(), steps = [];
    const t = p.design === "id" ? new NqTable({ name: "Orders", pk: "orderId" }) : new NqTable({ name: "Orders", pk: "customer", sk: "sk", gsi: p.design === "both" ? [{ name: "byOrderId", pk: "orderId", projection: "ALL" }] : [] });
    O.forEach((o) => t.put(p.design === "id" ? o : { ...o, sk: o.date + "#" + o.orderId }));
    const base = (hl) => ({ items: [...t.items.values()].map((x) => ({ k: x.orderId, c: x.customer, d: x.date, part: t.partitionOf(x[t.pk], 4) })), hl: hl || [], pk: t.pk });
    steps.push({ note: p.design === "id" ? "Orders keyed by orderId: each order is spread wherever its id hashes." : "Orders keyed by customer, sorted by date then orderId: one customer's orders sit together, in date order.", view: base(), log: [[`aws dynamodb create-table --table-name Orders --key-schema ${p.design === "id" ? "AttributeName=orderId,KeyType=HASH" : "AttributeName=customer,KeyType=HASH AttributeName=sk,KeyType=RANGE"}${p.design === "both" ? " \\\n  --global-secondary-indexes IndexName=byOrderId,KeySchema=[{AttributeName=orderId,KeyType=HASH}]" : ""}`, ""]], deep: "Items are about 1 to 2 KB each (they carry the order lines). Which partition an item lands on is this model's FNV-1a hash." });
    let r1, how1;
    if (p.design === "id") {
      r1 = t.scan({ FilterExpression: "customer = :c", ExpressionAttributeValues: { ":c": "c3" } });
      how1 = "Scan + filter";
    } else {
      r1 = t.query({ KeyConditionExpression: "customer = :c", ExpressionAttributeValues: { ":c": "c3" }, ScanIndexForward: false, Limit: 3 });
      how1 = "Query, newest first, Limit 3";
    }
    const got1 = p.design === "id" ? r1.Items.sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 3) : r1.Items;
    steps.push({
      note: `Question 1: "the 3 latest orders of customer c3". ${p.design === "id" ? `The key does not help, so DynamoDB must Scan every item (${r1.ScannedCount}) and filter. Sorting by date happens in your code afterwards.` : `One Query on c3's partition reads its newest items in order and stops after 3.`}`,
      view: base(p.design === "id" ? [...t.items.values()].map((x) => x.orderId) : got1.map((x) => x.orderId)),
      log: [[p.design === "id" ? 'aws dynamodb scan --table-name Orders --filter-expression "customer = :c"' : 'aws dynamodb query --table-name Orders --key-condition-expression "customer = :c" --no-scan-index-forward --limit 3', got1.map((x) => `${x.orderId} ${x.date}`).join("\n")]],
      metrics: [["How", how1], ["Items read", r1.ScannedCount, p.design === "id" ? "bad" : ""], ["Items returned", got1.length], ["Read capacity used", r1.ConsumedCapacity.ReadCapacityUnits + " RCU", p.design === "id" ? "bad" : ""]]
    });
    let r2, how2, n2;
    if (p.design === "id") {
      r2 = t.get({ orderId: "o1017" });
      how2 = "GetItem";
      n2 = 1;
    } else if (p.design === "both") {
      r2 = t.query({ IndexName: "byOrderId", KeyConditionExpression: "orderId = :o", ExpressionAttributeValues: { ":o": "o1017" } });
      how2 = "Query on the index";
      n2 = r2.ScannedCount;
    } else {
      r2 = t.scan({ FilterExpression: "orderId = :o", ExpressionAttributeValues: { ":o": "o1017" } });
      how2 = "Scan + filter";
      n2 = r2.ScannedCount;
    }
    steps.push({
      note: `Question 2: "order o1017". ${p.design === "id" ? "Its key is the orderId, so it is one GetItem." : p.design === "both" ? "The global secondary index keyed by orderId answers it with one Query; DynamoDB keeps the index up to date on every write." : "The key is the customer, which we do not know, so this design must Scan everything."}`,
      view: base(p.design === "cust" ? [...t.items.values()].map((x) => x.orderId) : ["o1017"]),
      log: [[p.design === "id" ? `aws dynamodb get-item --table-name Orders --key '{"orderId":{"S":"o1017"}}'` : p.design === "both" ? 'aws dynamodb query --table-name Orders --index-name byOrderId --key-condition-expression "orderId = :o"' : 'aws dynamodb scan --table-name Orders --filter-expression "orderId = :o"', "o1017"]],
      metrics: [["How", how2], ["Items read", n2, n2 > 1 ? "bad" : ""], ["Read capacity used", r2.ConsumedCapacity.ReadCapacityUnits + " RCU", n2 > 1 ? "bad" : ""]]
    });
    steps.push({ note: p.design === "both" ? "Both questions are now cheap reads. That is access-pattern design: list the questions first, then choose keys and indexes so each one is a Get or a Query." : "One of the two questions needs a full Scan. Try another key design in Inputs.", view: base() });
    return { steps };
  },
  draw(v) {
    const parts = [0, 1, 2, 3].map((i) => v.items.filter((x) => x.part === i));
    return `<div class="nq-parts">${parts.map((ps, i) => `<div class="nq-pcol"><div class="nq-ph">partition ${i + 1}</div>${ps.sort((a, b) => v.pk === "customer" ? a.c + a.d < b.c + b.d ? -1 : 1 : 0).map((x) => `<span class="nq-item${v.hl.includes(x.k) ? " hi" : ""}" data-k="it-${x.k}"><b>${v.pk === "customer" ? x.c : x.k}</b><em>${v.pk === "customer" ? x.d.slice(5) + " " + x.k : x.c}</em></span>`).join("")}</div>`).join("")}</div>`;
  }
};
NQ_SIMS["cap"] = {
  title: "A network split, two choices",
  engine: "dist",
  controls: [{ k: "mode", type: "seg", label: "When the network splits", opts: [["cp", "Stay consistent (CP)"], ["ap", "Stay available (AP)"]], def: "cp" }],
  run(p) {
    const steps = [], N = ["A", "B", "C"], val = { A: "v1", B: "v1", C: "v1" }, ts = { A: 1, B: 1, C: 1 };
    const view = (cut, extra = {}) => ({ val: { ...val }, cut, ...extra });
    steps.push({ note: "Three replicas of the same data, all holding x = v1. Normally every write reaches all three.", view: view(false), log: [["GET x (any replica)", "v1"]] });
    steps.push({ note: "The network splits: C can no longer talk to A and B. Each side can still talk to its own clients.", view: view(true, { msgs: [{ from: "A", to: "C", kind: "lost" }, { from: "B", to: "C", kind: "lost" }] }), kind: "fail" });
    if (p.mode === "cp") {
      steps.push({ note: "A client on C's side writes x = v2. C can reach only itself, 1 of 3, not a majority, so it refuses. The client gets an error: unavailable, but never wrong.", view: view(true, { msgs: [{ from: "c2", to: "C", kind: "write", label: "x=v2" }], refuse: "C" }), log: [["SET x v2  (via C)", "error: not enough replicas (1 of 3, need 2)", "bad"]], kind: "fail", metrics: [["Writes accepted on C's side", 0], ["Replicas that disagree", 0]] });
      val.A = val.B = "v3";
      ts.A = ts.B = 3;
      steps.push({ note: "A client on the majority side writes x = v3. A and B are 2 of 3, a majority, so it succeeds there.", view: view(true, { msgs: [{ from: "c1", to: "A", kind: "write", label: "x=v3" }, { from: "A", to: "B", kind: "repl", label: "v3" }] }), log: [["SET x v3  (via A)", "OK"]], metrics: [["Writes accepted", 1]] });
      steps.push({ note: "C's side cannot read either, or it might return the old v1 as if it were current. CP systems give up availability on the minority side.", view: view(true, { refuse: "C" }), log: [["GET x  (via C)", "error: cannot reach a majority", "bad"]], kind: "fail" });
      val.C = "v3";
      ts.C = 3;
      steps.push({ note: "The network heals. C catches up from the majority and everyone holds v3. Nothing has to be reconciled.", view: view(false, { msgs: [{ from: "A", to: "C", kind: "repl", label: "v3" }] }), kind: "ok", metrics: [["Conflicts to resolve", 0]] });
    } else {
      val.C = "v2";
      ts.C = 5;
      steps.push({ note: "A client on C's side writes x = v2 at 10:00:05. C accepts it on its own and answers OK. Available, but now the replicas disagree.", view: view(true, { msgs: [{ from: "c2", to: "C", kind: "write", label: "x=v2" }] }), log: [["SET x v2  (via C, 10:00:05)", "OK"]], metrics: [["Replicas that disagree", 1, "warn"]] });
      val.A = val.B = "v3";
      ts.A = ts.B = 4;
      steps.push({ note: `Meanwhile a client on A's side writes x = v3 at 10:00:04 and also gets OK. Two different "latest" values exist.`, view: view(true, { msgs: [{ from: "c1", to: "A", kind: "write", label: "x=v3" }, { from: "A", to: "B", kind: "repl", label: "v3" }] }), log: [["SET x v3  (via A, 10:00:04)", "OK"]], metrics: [["Different values in the cluster", 2, "warn"]] });
      steps.push({ note: "Reads on each side answer at once, with different values. That is the AP promise: always an answer, maybe not the latest.", view: view(true, { msgs: [{ from: "C", to: "c2", kind: "reply", label: "v2" }, { from: "A", to: "c1", kind: "reply", label: "v3" }] }), log: [["GET x  (via A)", "v3"], ["GET x  (via C)", "v2"]], kind: "stale" });
      val.A = val.B = "v2";
      ts.A = ts.B = 5;
      steps.push({ note: "The network heals and the replicas compare. With last-write-wins, the later timestamp (v2 at 10:00:05) wins everywhere and v3 is silently lost. Systems that cannot lose writes keep both versions and let the app merge them.", view: view(false, { msgs: [{ from: "C", to: "A", kind: "repair", label: "v2" }, { from: "C", to: "B", kind: "repair", label: "v2" }], lost: "v3" }), kind: "stale", metrics: [["Writes lost to last-write-wins", 1, "bad"]] });
    }
    return { steps };
  },
  draw(v) {
    const W = 1e3, H = 440;
    const ms = [
      { id: "A", kind: "node", x: 220, y: 150, title: "Replica A", st: v.refuse === "A" ? "bad" : "", body: `<span class="nq-big">x = ${v.val.A}</span>` },
      { id: "B", kind: "node", x: 220, y: 340, title: "Replica B", body: `<span class="nq-big">x = ${v.val.B}</span>` },
      { id: "C", kind: "node", x: 760, y: 245, title: "Replica C", st: v.refuse === "C" ? "bad" : "", body: `<span class="nq-big">x = ${v.val.C}</span>` },
      { id: "c1", kind: "client", x: 60, y: 245, title: "Client 1" },
      { id: "c2", kind: "client", x: 940, y: 245, title: "Client 2" }
    ];
    return nqStage(W, H, ms, [["A", "B", "on"], ["A", "C", v.cut ? "cut" : "on"], ["B", "C", v.cut ? "cut" : "on"], ["c1", "A"], ["c2", "C"]]) + (v.cut ? '<span class="nq-split" aria-hidden="true"></span>' : "") + (v.lost ? `<p class="nq-cap t-bad">${v.lost} was overwritten and lost</p>` : "");
  }
};
NQ_SIMS["pacelc"] = {
  title: "Latency or consistency, every day",
  engine: "dist",
  controls: [{ k: "cl", type: "seg", label: "Reads and writes wait for", opts: [["1", "ONE replica"], ["2", "QUORUM (2 of 3)"], ["3", "ALL 3"]], def: "1" }, { k: "far", type: "range", label: "Delay between the regions (ms)", min: 20, max: 150, step: 10, def: 80 }],
  run(p) {
    const F = +p.far, W = +p.cl, R = +p.cl;
    const home = { local: 1, near: 4, far: F }, away = { far: 1, near: F, local: F + 1 };
    const tookAway = 2 * [1, F, F + 1][W - 1], readAt = 400 + tookAway + 5;
    const script = [{ at: 0, op: "write", key: "x", val: "v1", via: "home", lat: home }, { at: 400, op: "write", key: "x", val: "v2", via: "away", lat: away }, { at: readAt, op: "read", key: "x", via: "home", lat: home }];
    const sim = nqQuorumSim({ nodes: ["local", "near", "far"], N: 3, W, R, lat: home, jitter: 0, readRepair: false, hinted: false, seed: 3 }, script);
    const who = (f) => f.via === "away" ? "app2" : "app";
    const lab = { home: "the app in your region", away: "the app in the far region" };
    const steps = sim.frames.map((f, i) => ({
      note: (f.via && f.kind === "send" ? `From ${lab[f.via]}: ` : "") + f.note,
      why: f.via === "away" && f.kind === "send" ? `This app sits next to the far replica, ${F} ms from the other two.` : f.kind === "stale" ? "Waiting for one replica was fast, but the one replica it heard from had not received the newest write yet." : "",
      view: { nodes: f.nodes, msgs: f.msgs.map((m) => ({ ...m, from: m.from === "client" ? who(f) : m.from, to: m.to === "client" ? who(f) : m.to })), F },
      kind: f.kind
    }));
    const w = sim.results.filter((x) => x.op === "write" && x.ok), r = sim.results.filter((x) => x.op === "read" && x.ok), st = r.filter((x) => !x.fresh).length;
    const w2 = w.find((x) => x.stamp === 1002);
    steps.push({
      note: st ? `The far app's write was confirmed after ${w2.took} ms, and ${readAt - 400 - w2.took} ms later your read returned the old value. Without any failure, waiting for ONE bought speed and gave up consistency: the "else latency" half of PACELC.` : `Your read saw the far app's write, because ${W === 3 ? "every replica had to confirm it" : "the write and the read each waited for 2 of 3 replicas, so they overlap in at least one"}. The price: that write took ${w2.took} ms instead of 2 ms. No failure happened, and you still chose between latency and consistency.`,
      view: { nodes: sim.frames[sim.frames.length - 1].nodes, msgs: [], F },
      kind: st ? "stale" : "ok",
      metrics: [["Far app's write took", w2.took + " ms", W > 1 ? "warn" : ""], ["Your read took", r[0].took + " ms"], ["Stale reads", `${st} of ${r.length}`, st ? "bad" : "ok"]]
    });
    steps.forEach((s) => {
      if (!s.metrics) s.metrics = [["Waits for", p.cl + " of 3 replicas"], ["Delay between regions", F + " ms one way"]];
      s.deep = s.deep || "Modelled: one-way delays exactly as set, no jitter, no failures. Cassandra calls these levels ONE, QUORUM and ALL; DynamoDB and MongoDB make the same choice with other names (eventually consistent reads, read concern, write concern).";
    });
    return { steps };
  },
  draw(v) {
    const W = 1e3, H = 420, ms = [{ id: "app", kind: "app", x: 90, y: 210, title: "Your app" }, { id: "app2", kind: "app", x: 930, y: 210, title: "Far app" }];
    const tag = { local: "1 ms from you", near: "4 ms from you", far: v.F + " ms from you" };
    v.nodes.forEach((n, i) => ms.push({ id: n.id, kind: "node", x: [320, 520, 730][i], y: [120, 320, 120][i], title: n.id + " replica", tag: tag[n.id], body: `<span class="nq-big">x = ${n.data.x ? n.data.x.v : "–"}</span>` }));
    return nqStage(W, H, ms, [["app", "local", "on"], ["app", "near", "on"], ["app", "far", "long"], ["app2", "far", "on"], ["app2", "near", "long"], ["app2", "local", "long"]]);
  }
};
NQ_SIMS["consistency"] = {
  title: "Read your own write",
  engine: "dist",
  controls: [{ k: "from", type: "seg", label: "Read from", opts: [["primary", "The primary"], ["secondary", "A secondary"]], def: "secondary" }, { k: "lag", type: "range", label: "Replication lag (ms)", min: 0, max: 800, step: 50, def: 300 }, { k: "wait", type: "range", label: "Read this long after the write (ms)", min: 0, max: 1e3, step: 50, def: 100 }],
  run(p) {
    const sim = nqLeaderSim({ nodes: ["primary", "second-1", "second-2"], lag: { "second-1": +p.lag, "second-2": +p.lag + 150 }, w: 1, readFrom: p.from }, [{ at: 0, op: "write", key: "bio", val: "old" }, { at: 2e3, op: "write", key: "bio", val: "new" }, { at: 2e3 + +p.wait, op: "read", key: "bio", from: p.from === "primary" ? "primary" : "second-1" }, { at: 2e3 + +p.wait + 1200, op: "read", key: "bio", from: p.from === "primary" ? "primary" : "second-1" }]);
    const steps = sim.frames.map((f) => ({ note: f.note, view: { nodes: f.nodes, msgs: f.msgs.map((m) => ({ ...m, from: m.from === "client" ? "you" : m.from, to: m.to === "client" ? "you" : m.to })) }, kind: f.kind }));
    const reads = sim.results.filter((x) => x.op === "read");
    steps.push({
      note: reads[0].fresh ? `Your read ${p.wait} ms after saving showed "new". ${p.from === "primary" ? "Reading from the primary is strongly consistent: it always has the latest write." : `The secondary had caught up within ${p.lag} ms. Lucky timing, not a promise.`}` : `You saved "new", but the read ${p.wait} ms later showed "${reads[0].v}". The secondary was ${p.lag} ms behind. A little later the same read shows "new": the data is eventually consistent.`,
      view: { nodes: sim.frames[sim.frames.length - 1].nodes, msgs: [] },
      kind: reads[0].fresh ? "ok" : "stale",
      metrics: [["First read", reads[0].v + (reads[0].fresh ? " (latest)" : " (stale)"), reads[0].fresh ? "ok" : "bad"], ["Second read", reads[1].v], ["Lag", p.lag + " ms"]],
      deep: 'Fixes in real systems: read from the primary for things the user just changed, use a "read your own writes" session (MongoDB causal consistency), or wait for majority acknowledgement.'
    });
    return { steps };
  },
  draw(v) {
    const W = 1e3, H = 400, ms = [{ id: "you", kind: "client", x: 110, y: 200, title: "You" }];
    v.nodes.forEach((n, i) => ms.push({ id: n.id, kind: "db", x: [460, 820, 820][i], y: [200, 100, 300][i], title: n.id, tag: !n.up ? "down" : n.role === "primary" && n.id !== "primary" ? "now the primary" : "", st: n.up ? n.role === "primary" ? "cur" : "" : "down", body: `<span class="nq-big">bio = ${n.data.bio || "–"}</span>` }));
    return nqStage(W, H, ms, [["you", "primary"], ["you", "second-1", "dim"], ["primary", "second-1", "on"], ["primary", "second-2", "on"]]);
  }
};
NQ_SIMS["quorum"] = {
  title: "Quorum reads and writes",
  engine: "dist",
  controls: [{ k: "N", type: "range", label: "N, copies of each key", min: 3, max: 5, def: 3 }, { k: "W", type: "range", label: "W, replies a write waits for", min: 1, max: 5, def: 2 }, { k: "R", type: "range", label: "R, replies a read waits for", min: 1, max: 5, def: 2 }, { k: "down", type: "seg", label: "Failure", opts: [["none", "None"], ["one", "One replica down"], ["two", "Two down"]], def: "none" }],
  run(p) {
    const N = p.N, W = Math.min(p.W, N), R = Math.min(p.R, N), nodes = ["n1", "n2", "n3", "n4", "n5", "n6"];
    const lat = { n1: 3, n2: 9, n3: 22, n4: 14, n5: 30, n6: 6 };
    const reps = nqRing(nodes).owners("cart:7", N);
    const script = [{ at: 0, op: "write", key: "cart:7", val: "2 items" }, { at: 300, op: "write", key: "cart:7", val: "3 items" }, { at: 301, afterAck: 1, op: "read", key: "cart:7" }, { at: 600, op: "read", key: "cart:7" }];
    if (p.down !== "none") script.push({ at: 250, op: "down", node: reps[N - 1] });
    if (p.down === "two") script.push({ at: 250, op: "down", node: reps[N - 2] });
    let stale = 0, reads = 0, fails = 0, ops = 0, shown = 0;
    for (let s = 1; s <= 200; s++) {
      const r = nqQuorumSim({ nodes, N, W, R, lat, jitter: 25, seed: s, hinted: false, readRepair: false }, script).results;
      r.forEach((x) => {
        ops++;
        if (!x.ok) fails++;
        if (x.op === "read" && x.ok) {
          reads++;
          if (!x.fresh) {
            stale++;
            if (!shown) shown = s;
          }
        }
      });
    }
    const seed = shown || 1;
    const sim = nqQuorumSim({ nodes, N, W, R, lat, jitter: 25, seed, hinted: false, readRepair: false }, script);
    const base = [["N, W, R", `${N}, ${W}, ${R}`], ["Replicas of cart:7", reps.join(", ")]];
    if (shown) sim.frames[0].note += ` On stage: run ${shown} of 200, the first one with a stale read.`;
    const steps = sim.frames.map((f) => ({ note: f.note, view: { nodes: f.nodes, reps, msgs: f.msgs.map((m) => ({ ...m, from: m.from === "client" ? "coord" : m.from, to: m.to === "client" ? "coord" : m.to })) }, kind: f.kind, metrics: base }));
    const overlap = R + W > N;
    steps.push({
      note: overlap ? `R + W = ${R + W} > N = ${N}: any ${R} replicas a read hears from must include at least one of the ${W} that confirmed the last write, so reads see it. Over 200 runs with random delays: ${stale} stale reads.` : `R + W = ${R + W} ≤ N = ${N}: a read can hear only from replicas the last write has not reached yet. Over 200 runs with random delays, ${stale} of ${reads} reads were stale (${Math.round(100 * stale / Math.max(1, reads))}%).`,
      view: { nodes: sim.frames[sim.frames.length - 1].nodes, reps, msgs: [], overlap: { N, W, R } },
      kind: overlap ? "ok" : "stale",
      metrics: [["R + W", `${R} + ${W} = ${R + W}`], ["Overlap guaranteed", overlap ? "yes" : "no", overlap ? "ok" : "bad"], ["Stale reads in 200 runs", `${stale} of ${reads}`, stale ? "bad" : "ok"], ["Failed operations", `${fails} of ${ops}`, fails ? "bad" : ""]],
      deep: `Failures: with ${p.down === "none" ? "no replica" : p.down === "one" ? "one replica" : "two replicas"} down, an operation needs ${W} live replicas to write and ${R} to read. Higher W or R means more consistency but less tolerance of failures, and the wait is set by the ${Math.max(W, R)}${Math.max(W, R) === 1 ? "st" : Math.max(W, R) === 2 ? "nd" : Math.max(W, R) === 3 ? "rd" : "th"}-fastest replica.`
    });
    return { steps };
  },
  draw(v) {
    const W = 1e3, H = 470, cx = 560, cy = 240, R = 175;
    const ms = [{ id: "coord", kind: "coord", x: 110, y: 240, title: "Coordinator" }];
    v.nodes.forEach((n, i) => {
      const a = -Math.PI / 2 + 2 * Math.PI * i / v.nodes.length;
      const rep = v.reps.includes(n.id);
      ms.push({ id: n.id, kind: "node", x: cx + R * Math.cos(a) * 1.35, y: cy + R * Math.sin(a), title: n.id, tag: rep ? "replica" : "", st: !n.up ? "down" : rep ? "" : "dim", w: 0.85, body: rep ? `<span class="nq-v">${n.data["cart:7"] ? n.data["cart:7"].v : "–"}</span>` : "" });
    });
    const over = v.overlap ? `<div class="nq-overlap"><span>N = ${v.overlap.N}</span><span class="w">W = ${v.overlap.W}</span><span class="r">R = ${v.overlap.R}</span><b class="${v.overlap.R + v.overlap.W > v.overlap.N ? "ok" : "bad"}">${v.overlap.R + v.overlap.W > v.overlap.N ? "they overlap" : "they can miss each other"}</b></div>` : "";
    return nqStage(W, H, ms, v.nodes.filter((n) => v.reps.includes(n.id)).map((n) => ["coord", n.id, n.up ? "on" : "cut"])) + over;
  }
};

// src/js/41-nosql-5-cass.js
var CS_COL = ["c0", "c1", "c2", "c3", "c4", "c5"];
var csSp = rdSp;
var csIx = (nodes, n) => CS_COL[nodes.indexOf(n) % CS_COL.length];
var csNodeCol = (nodes, n, docs, o = {}) => ({ id: "node" + n, title: "node " + n, cls: [csIx(nodes, n), o.cls].filter(Boolean).join(" "), cap: o.cap, docs, empty: o.empty || "nothing here" });
var csChip = (k, parts, cls) => ({ d: {}, k, cls, text: parts.map(([t, key]) => csSp(t, key)).join("") });
var csFlow = (cols, o = {}) => ({ cols, cls: "dd-flow cs-flow" + (o.cls ? " " + o.cls : ""), legend: o.legend });
var csDraw = (v) => v.html || (v.top || "") + mgFlow(v.cols, v) + (v.legend ? `<p class="dd-legend">${v.legend}</p>` : "") + (v.bottom || "");
function csRing(ring, o = {}) {
  const C = 210, Y = 175, R = 118, nodes = ring.nodes;
  const pt = (f, r) => {
    const a = f * 2 * Math.PI - Math.PI / 2;
    return [C + r * Math.cos(a), Y + r * Math.sin(a)];
  };
  const arc = (f0, f1, r) => {
    let d = f1 - f0;
    if (d <= 0) d += 1;
    if (ring.toks.length === 1) d = 0.9999;
    const [x0, y0] = pt(f0, r), [x1, y1] = pt(f0 + d, r);
    return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${d > 0.5 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  };
  const T = ring.toks, show = o.upto == null ? nodes : nodes.slice(0, o.upto);
  const vis = T.filter((t) => show.includes(t.node));
  const arcs = vis.map((t, i) => {
    const prev = vis[(i - 1 + vis.length) % vis.length];
    return `<path class="cs-arc ${csIx(nodes, t.node)}${o.dim && o.dim !== t.node ? " dim" : ""}" d="${arc(prev.f, t.f, R)}"/>`;
  }).join("");
  const dots = vis.map((t) => {
    const [x, y] = pt(t.f, R);
    return `<circle class="cs-tok ${csIx(nodes, t.node)}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5"/>`;
  }).join("");
  const walk = o.walk ? `<path class="cs-walk" d="${arc(o.walk.from, o.walk.to, R - 16)}"/>` : "";
  const keys = (o.keys || []).map((k) => {
    const [x, y] = pt(k.f, R - 16), [lx, ly] = pt(k.f, R + 24);
    return `<g class="cs-key${k.cls ? " " + k.cls : ""}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5"/><line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${lx.toFixed(1)}" y2="${ly.toFixed(1)}"/><text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="${lx > C + 8 ? "start" : lx < C - 8 ? "end" : "middle"}">${nqEsc(k.k)}</text></g>`;
  }).join("");
  const sh = ring.shares(), sub = show.length < nodes.length ? nqRing(show, { vnodes: ring.vnodes }).shares() : sh;
  const leg = show.map((n) => `<li class="${csIx(nodes, n)}${o.hl === n ? " on" : ""}"><i></i><b>node ${nqEsc(n)}</b><span>${(100 * sub[n]).toFixed(1)}%</span>${o.count ? `<em>${o.count[n] || 0} key${o.count[n] === 1 ? "" : "s"}</em>` : ""}</li>`).join("");
  return `<div class="cs-ringw"><svg class="cs-ring" viewBox="0 0 420 350" role="img" aria-label="Token ring with ${show.length} nodes"><circle class="cs-track" cx="${C}" cy="${Y}" r="${R}"/>${arcs}${walk}${dots}${keys}<text class="cs-top" x="${C}" y="${Y - R + 34}" text-anchor="middle">▲ token 0</text></svg><ul class="cs-leg"><li class="h"><span>share of the ring</span></li>${leg}</ul></div>`;
}
var CS_MSGS = (() => {
  const r = nqRand(7), out = [];
  ["general", "random", "dev"].forEach((ch) => {
    for (let d = 1; d <= 3; d++) {
      const n = 2 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const h = 9 + Math.floor(r() * 9), m = Math.floor(r() * 60);
        out.push({ channel: ch, day: "dec-0" + d, sent: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`, id: "m" + (out.length + 1) });
      }
    }
  });
  return out;
})();
NQ_SIMS["cass-keys"] = {
  title: "Choosing the primary key",
  engine: "dist",
  controls: [{ k: "pk", type: "seg", label: "PRIMARY KEY", opts: [["channel", "((channel), day, sent)"], ["bucket", "((channel, day), sent)"], ["id", "((id))"]], def: "bucket" }],
  run(p) {
    const nodes = ["A", "B", "C", "D"], ring = nqRing(nodes, { vnodes: 4 }), steps = [];
    const pkOf = (m) => p.pk === "channel" ? m.channel : p.pk === "bucket" ? `${m.channel}:${m.day}` : m.id;
    const parts = {};
    CS_MSGS.forEach((m) => (parts[pkOf(m)] = parts[pkOf(m)] || []).push(m));
    Object.values(parts).forEach((a) => a.sort((x, y) => x.day + x.sent < y.day + y.sent ? -1 : 1));
    const home = {};
    Object.keys(parts).forEach((k) => home[k] = ring.owners(k, 1)[0]);
    const label = { channel: "PRIMARY KEY ((channel), day, sent)", bucket: "PRIMARY KEY ((channel, day), sent)", id: "PRIMARY KEY ((id))" }[p.pk];
    const rowsText = (k) => p.pk === "id" ? [[k, 1], [parts[k][0].channel], [parts[k][0].day + " " + parts[k][0].sent]] : [[k.replace(":", ", "), 1], [parts[k].length + " rows"], [parts[k].map((m) => (p.pk === "channel" ? m.day.slice(4) + " " : "") + m.sent).slice(0, 3).join(" ") + (parts[k].length > 3 ? " …" : "")]];
    const view = (shown, o = {}) => csFlow(nodes.map((n) => csNodeCol(nodes, n, Object.keys(parts).filter((k) => home[k] === n && shown.includes(k)).sort().map((k) => csChip("p|" + k, rowsText(k), (o.hit || []).includes(k) ? "fresh" : o.all ? "look" : "")), { cls: o.ask && o.ask.includes(n) ? "cur" : o.ask ? "dim" : "", cap: Object.keys(parts).filter((k) => home[k] === n && shown.includes(k)).length + " partitions" })), { cls: "cs-n4", legend: "one chip = one partition: its key · how many rows · the first rows in clustering order" });
    const keys = Object.keys(parts).sort();
    steps.push({ note: `A chat app stores ${CS_MSGS.length} messages in 3 channels over 3 days. The table's primary key decides two things: which node holds a row (the partition key) and the order of rows inside a partition (the clustering column).`, view: view([]), log: [[`CREATE TABLE messages (channel text, day text, sent text, id text, body text,
  ${label});`, ""]] });
    const byCh = ["general", "random", "dev"];
    byCh.forEach((ch) => {
      const ks = keys.filter((k) => parts[k][0].channel === ch);
      const shown = keys.filter((k) => byCh.indexOf(parts[k][0].channel) <= byCh.indexOf(ch));
      steps.push({
        note: p.pk === "id" ? `#${ch}'s ${ks.length} messages: each id hashes to its own token, so they scatter over ${new Set(ks.map((k) => home[k])).size} nodes, one tiny partition each.` : `#${ch}'s messages: the partition key ${p.pk === "channel" ? `(${ch})` : `(${ch}, day)`} hashes to a token, so ${p.pk === "channel" ? "the whole channel lands on one node" : `each day of it is its own partition, here on ${new Set(ks.map((k) => home[k])).size} node${new Set(ks.map((k) => home[k])).size > 1 ? "s" : ""}`}. Inside a partition rows are kept sorted by sent.`,
        view: view(shown, { hit: ks }),
        metrics: [["Partitions so far", shown.length], ["Rows in the biggest", Math.max(...shown.map((k) => parts[k].length))]]
      });
    });
    const q = `SELECT * FROM messages WHERE channel = 'general' AND day = 'dec-02' ORDER BY sent DESC;`;
    if (p.pk === "bucket") {
      const k = "general:dec-02";
      steps.push({ note: `The screen asks for #general on dec-02, newest first. Both partition key values are given, so one token, one node (${home[k]}), one partition, already in order: ${parts[k].length} rows read, ${parts[k].length} returned.`, view: view(keys, { hit: [k], ask: [home[k]] }), kind: "ok", log: [[q, parts[k].slice().reverse().map((m) => `general | dec-02 | ${m.sent}`).join("\n")]], metrics: [["Nodes asked", "1 of 4"], ["Rows read", parts[k].length], ["Biggest partition", Math.max(...keys.map((k2) => parts[k2].length)) + " rows"]] });
    } else if (p.pk === "channel") {
      const k = "general", hit = parts[k].filter((m) => m.day === "dec-02");
      steps.push({ note: `One node (${home[k]}) and one partition answer, and the rows are sorted by day then sent, so dec-02 is one contiguous slice. But this partition holds every message #general will ever get: it never stops growing.`, view: view(keys, { hit: [k], ask: [home[k]] }), kind: "stale", log: [[q.replace("ORDER BY sent DESC", "ORDER BY day DESC, sent DESC"), hit.slice().reverse().map((m) => `general | dec-02 | ${m.sent}`).join("\n")]], metrics: [["Nodes asked", "1 of 4"], ["Rows in #general's partition", parts[k].length, "bad"], ["After a year at this rate", Math.round(parts[k].length / 3 * 365) + " rows", "bad"]] });
    } else {
      const hit = CS_MSGS.filter((m) => m.channel === "general" && m.day === "dec-02");
      steps.push({ note: `channel is not part of the key, so Cassandra refuses the query unless you add ALLOW FILTERING. Then it asks every node and reads every row to keep ${hit.length}, and the rows come back unsorted.`, view: view(keys, { all: true, ask: nodes }), kind: "fail", log: [[q, "InvalidRequest: Cannot execute this query as it might involve data filtering and thus may have unpredictable performance. If you want to execute this query despite the performance unpredictability, use ALLOW FILTERING", "bad"]], metrics: [["Nodes asked", "4 of 4", "bad"], ["Rows read", CS_MSGS.length, "bad"], ["Rows returned", hit.length]] });
    }
    steps.push({
      note: "Rule of thumb: the partition key is what every query gives you exactly, bucketed (by day, week…) so no partition grows forever; the clustering columns are how you want the rows sorted.",
      view: view(keys),
      deep: "Placement here hashes the key text with Cassandra's Murmur3. For a composite partition key Cassandra hashes a packed form of both values, so real tokens differ from these, but the rule is the same."
    });
    return { steps };
  },
  draw: csDraw
};
NQ_SIMS["cass-ring"] = {
  title: "The token ring and virtual nodes",
  engine: "dist",
  controls: [{ k: "nodes", type: "range", label: "Nodes", min: 3, max: 6, def: 4 }, { k: "vnodes", type: "seg", label: "Tokens per node (num_tokens)", opts: [["1", "1"], ["4", "4"], ["16", "16"]], def: "1" }],
  run(p) {
    const ids = ["A", "B", "C", "D", "E", "F"].slice(0, +p.nodes), v = +p.vnodes, ring = nqRing(ids, { vnodes: v }), steps = [];
    const K = ["user:ana", "user:ben", "cart:7", "order:42", "page:home"];
    steps.push({ note: `Cassandra arranges every possible token on a ring. Each of the ${ids.length} nodes takes ${v} token${v > 1 ? "s" : ""} on it (num_tokens = ${v}), placed by hashing.`, view: { html: csRing(ring, { upto: 0 }) } });
    ids.forEach((n, i) => steps.push({ note: `Node ${n} joins and takes ${v > 1 ? `${v} tokens` : "its token"}. It now owns every arc that ends at one of its tokens (walking clockwise).`, view: { html: csRing(ring, { upto: i + 1, hl: n }) } }));
    const sh = ring.shares(), vals = Object.values(sh), hi = Math.max(...vals), lo = Math.min(...vals);
    const placed = [], count = {};
    K.forEach((k) => {
      const f = ring.find(k), o = ring.owners(k, 1)[0], t = ring.toks[f.i];
      placed.push({ k, f: f.f });
      count[o] = (count[o] || 0) + 1;
      steps.push({ note: `${k} hashes to token ${String(f.tok).slice(0, 7)}…. Walk clockwise from there to the next node token: it belongs to node ${o}.`, view: { html: csRing(ring, { keys: placed.map((x) => ({ ...x, cls: x.k === k ? "on" : "" })), walk: { from: f.f, to: t.f }, hl: o, count }) }, log: [[`SELECT token('${k}');`, String(f.tok)]], metrics: [["Owner", "node " + o]] });
    });
    steps.push({
      note: `Share of the ring: the biggest node owns ${(100 * hi).toFixed(1)}%, the smallest ${(100 * lo).toFixed(1)}% (a fair share would be ${(100 / ids.length).toFixed(1)}%). ${v === 1 ? "With one token each, random placement leaves big gaps. Try 16 tokens per node." : `With ${v} tokens each the arcs are smaller and more even.`}`,
      view: { html: csRing(ring, { keys: placed, count }) },
      kind: hi / lo > 2 ? "stale" : "ok",
      metrics: [["Biggest share", (100 * hi).toFixed(1) + "%", hi / lo > 2 ? "bad" : ""], ["Smallest share", (100 * lo).toFixed(1) + "%"], ["Biggest ÷ smallest", (hi / lo).toFixed(2) + "×", hi / lo > 2 ? "bad" : "ok"]],
      deep: `Token values are Cassandra's Murmur3 for each key. Node tokens here come from hashing "node#i"; real clusters pick them with an allocation algorithm that balances better. Cassandra 4 and later default to num_tokens = 16.`
    });
    return { steps };
  },
  draw: csDraw
};
NQ_SIMS["cass-rf"] = {
  title: "Replication factor and failures",
  engine: "dist",
  controls: [{ k: "rf", type: "range", label: "Replication factor (RF)", min: 1, max: 3, def: 3 }, { k: "down", type: "seg", label: "Nodes down", opts: [["0", "none"], ["1", "one"], ["2", "two"]], def: "1" }],
  run(p) {
    const nodes = ["A", "B", "C", "D", "E"], ring = nqRing(nodes, { vnodes: 4 }), RF = +p.rf, steps = [];
    const K = ["user:ana", "user:ben", "user:cy", "user:dee", "user:eli", "user:fay"];
    const reps = Object.fromEntries(K.map((k) => [k, ring.owners(k, RF)]));
    const down = ["C", "E"].slice(0, +p.down), Q = Math.floor(RF / 2) + 1;
    const view = (upto, o = {}) => csFlow(nodes.map((n) => csNodeCol(nodes, n, K.slice(0, upto).filter((k) => reps[k].includes(n)).map((k) => csChip(`r|${k}|${n}`, [[k, 1], [reps[k][0] === n ? "first" : "copy"]], o.k === k ? "fresh" : (o.bad || []).includes(k) ? "fail cur" : "")), { cls: down.includes(n) && o.down ? "dim" : "", cap: down.includes(n) && o.down ? "DOWN" : "" })), { cls: "cs-n5" });
    steps.push({ note: `Five nodes. With replication factor ${RF} every row is stored on ${RF} node${RF > 1 ? "s" : ""}: the owner of its token and the next ${RF - 1} different node${RF - 1 === 1 ? "" : "s"} clockwise round the ring.`, view: view(0), log: [[`CREATE KEYSPACE app WITH replication = {'class': 'SimpleStrategy', 'replication_factor': ${RF}};`, ""]] });
    K.forEach((k, i) => steps.push({ note: `${k} → ${reps[k].join(", ")}.`, view: view(i + 1, { k }) }));
    if (down.length) {
      const none = K.filter((k) => reps[k].every((n) => down.includes(n))), noQ = K.filter((k) => reps[k].filter((n) => !down.includes(n)).length < Q);
      steps.push({
        note: `Node${down.length > 1 ? "s" : ""} ${down.join(" and ")} go${down.length > 1 ? "" : "es"} down. ${none.length ? `${none.join(", ")} ${none.length > 1 ? "have" : "has"} no live copy at all: unreadable until a node returns.` : "Every row still has a live copy, so a read at consistency ONE works for all of them."} ${noQ.length ? `${noQ.length} row${noQ.length > 1 ? "s" : ""} can't reach QUORUM (${Q} of ${RF} replicas).` : `Every row still has ${Q} live replicas, so QUORUM works too.`}`,
        view: view(K.length, { down: true, bad: noQ }),
        kind: none.length ? "fail" : noQ.length ? "stale" : "ok",
        metrics: [["Rows with no live copy", none.length, none.length ? "bad" : "ok"], ["Rows that fail at QUORUM", noQ.length, noQ.length ? "bad" : "ok"], ["QUORUM", `${Q} of ${RF}`]]
      });
    }
    steps.push({
      note: `RF = 3 is the usual choice: with QUORUM reads and writes (2 of 3), any one node can be down and every query still works. More copies cost more disk and more write traffic.`,
      view: view(K.length, { down: true }),
      deep: "This uses SimpleStrategy for clarity. Production keyspaces use NetworkTopologyStrategy, which places replicas in different racks and data centres."
    });
    return { steps };
  },
  draw: csDraw
};
NQ_SIMS["cass-scale"] = {
  title: "Adding a node: who moves?",
  engine: "dist",
  controls: [{ k: "from", type: "range", label: "Nodes before", min: 3, max: 5, def: 3 }, { k: "scheme", type: "seg", label: "Placement", opts: [["ring", "Token ring (16 tokens each)"], ["mod", "hash mod N"]], def: "ring" }],
  run(p) {
    const all = ["A", "B", "C", "D", "E", "F"], before = all.slice(0, +p.from), after = all.slice(0, +p.from + 1), nw = after[after.length - 1], steps = [];
    const K = Array.from({ length: 18 }, (_, i) => "k" + String(i + 1).padStart(2, "0")), big = Array.from({ length: 1e3 }, (_, i) => "key" + i);
    const ring = p.scheme === "ring";
    const r0 = nqRing(before, { vnodes: 16 }), r1 = nqRing(after, { vnodes: 16 });
    const mod = (k, n) => after[Number(BigInt.asUintN(64, nqMurmur3(k)) % BigInt(n))];
    const own0 = (k) => ring ? r0.owners(k, 1)[0] : mod(k, before.length), own1 = (k) => ring ? r1.owners(k, 1)[0] : mod(k, after.length);
    const view = (own, o = {}) => csFlow(after.map((n) => csNodeCol(after, n, K.filter((k) => own(k) === n).map((k) => csChip("k|" + k, [[k, 1]], (o.moved || []).includes(k) ? "fresh" : "")), { cls: n === nw && !o.joined ? "dim" : n === nw ? "cur" : "", cap: n === nw && !o.joined ? "not yet" : K.filter((k) => own(k) === n).length + " keys", empty: n === nw && !o.joined ? "joins next" : "none" })), { cls: "cs-n" + after.length });
    steps.push({ note: `${before.length} nodes hold 18 keys (and 1,000 more off screen), placed by ${ring ? "a token ring with 16 tokens per node" : "hash(key) mod " + before.length}.`, view: view(own0) });
    const moved = K.filter((k) => own0(k) !== own1(k));
    const reb = nqRebalance(big, before, after, { vnodes: 16 });
    const bigMoved = ring ? reb.ringMoved.length : reb.modMoved.length;
    steps.push({
      note: `Node ${nw} joins. ${ring ? `It takes 16 new tokens, so it takes over small arcs from every other node. Only the keys on those arcs move, all to ${nw}.` : `Now it is hash mod ${after.length}, so almost every key's answer changes, and keys move between old nodes too.`}`,
      view: view(own1, { joined: true, moved }),
      kind: ring ? "ok" : "fail",
      metrics: [["Shown keys that moved", `${moved.length} of 18`, ring ? "" : "bad"], ["Of 1,000 keys, moved", `${bigMoved} (${(bigMoved / 10).toFixed(1)}%)`, ring ? "ok" : "bad"], ["Ideal", `${(100 / after.length).toFixed(1)}% (only what ${nw} should own)`]]
    });
    steps.push({
      note: ring ? `About 1 in ${after.length} keys move, the least possible: ${nw} streams just its new ranges from the others while the cluster keeps serving. Switch to "hash mod N" to see the alternative.` : `With mod N, ${(bigMoved / 10).toFixed(0)}% of all data has to be copied across the network just to add one machine. That is why Cassandra, DynamoDB and Riak use a ring.`,
      view: view(own1, { joined: true }),
      deep: `Counts are computed by placing all 1,000 keys both ways with Cassandra's Murmur3 hash. Ring: ${reb.ringMoved.length} moved; mod N: ${reb.modMoved.length} moved.`
    });
    return { steps };
  },
  draw: csDraw
};
var CS_ORDERS = (() => {
  const r = nqRand(11), out = [];
  ["c1", "c2", "c3", "c4", "c5", "c6"].forEach((c) => {
    const n = 2 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) out.push({ customer: c, placed: `dec-${String(1 + Math.floor(r() * 28)).padStart(2, "0")}`, status: r() < 0.3 ? "open" : "shipped", total: 10 + Math.floor(r() * 90) });
  });
  out.forEach((o) => o.k = o.customer + o.placed);
  return out;
})();
NQ_SIMS["cass-query"] = {
  title: "What a query may ask",
  engine: "dist",
  controls: [{ k: "q", type: "seg", label: "Query", opts: [["pk", "one customer"], ["range", "one customer, a date range"], ["nopk", "a date range, any customer"], ["index", "status = open (secondary index)"]], def: "pk" }],
  run(p) {
    const nodes = ["A", "B", "C", "D"], ring = nqRing(nodes, { vnodes: 4 }), steps = [];
    const parts = {};
    CS_ORDERS.forEach((o) => (parts[o.customer] = parts[o.customer] || []).push(o));
    Object.values(parts).forEach((a) => a.sort((x, y) => x.placed < y.placed ? -1 : 1));
    const home = Object.fromEntries(Object.keys(parts).map((c) => [c, ring.owners(c, 1)[0]]));
    const view = (o = {}) => csFlow(nodes.map((n) => csNodeCol(nodes, n, Object.keys(parts).filter((c) => home[c] === n).flatMap((c) => parts[c].map((x) => csChip("o|" + x.k, [[c, 1], [x.placed], [x.status]], (o.hit || []).includes(x.k) ? "fresh" : (o.read || []).includes(x.k) ? "look" : o.read ? "dim" : ""))), { cls: o.ask ? o.ask.includes(n) ? "cur" : "dim" : "" })), { cls: "cs-n4", legend: "customer (partition key) · placed (clustering column) · status" });
    steps.push({ note: `orders_by_customer: PRIMARY KEY ((customer), placed). ${CS_ORDERS.length} orders in ${Object.keys(parts).length} partitions on 4 nodes, each partition sorted by date.`, view: view(), log: [["CREATE TABLE orders_by_customer (customer text, placed text, status text, total int,\n  PRIMARY KEY ((customer), placed));", ""]] });
    const fmt = (a) => a.map((x) => `${x.customer} | ${x.placed} | ${x.status} | ${x.total}`).join("\n") || "(0 rows)";
    if (p.q === "pk" || p.q === "range") {
      const c = "c2", n = home[c], hit = p.q === "pk" ? parts[c] : parts[c].filter((x) => x.placed >= "dec-10" && x.placed <= "dec-20");
      const cql = p.q === "pk" ? `SELECT * FROM orders_by_customer WHERE customer = 'c2';` : `SELECT * FROM orders_by_customer WHERE customer = 'c2' AND placed >= 'dec-10' AND placed <= 'dec-20';`;
      steps.push({ note: `customer = 'c2' is the partition key, so the coordinator hashes it and goes straight to node ${n}${p.q === "range" ? ", then reads the date range as one sorted slice inside the partition" : ""}.`, view: view({ ask: [n], read: parts[c].map((x) => x.k), hit: hit.map((x) => x.k) }), kind: "ok", log: [[cql, fmt(hit)]], metrics: [["Nodes asked", "1 of 4", "ok"], ["Rows read", p.q === "range" ? hit.length : parts[c].length], ["Rows returned", hit.length]] });
      steps.push({ note: p.q === "range" ? "Ranges (&gt;, &lt;, &gt;=, &lt;=) work on clustering columns, in key order, once the partition is fixed. That is the second half of query-first design." : "Every query that gives the full partition key is a single-partition read. This is the fast path Cassandra is built for.", view: view({ ask: [n], hit: hit.map((x) => x.k) }) });
    } else if (p.q === "nopk") {
      const hit = CS_ORDERS.filter((x) => x.placed >= "dec-10" && x.placed <= "dec-20");
      steps.push({ note: "No customer given. placed is a clustering column, but without the partition key Cassandra doesn't know which partitions to read, so it refuses.", view: view(), kind: "fail", log: [["SELECT * FROM orders_by_customer WHERE placed >= 'dec-10' AND placed <= 'dec-20';", "InvalidRequest: Cannot execute this query as it might involve data filtering and thus may have unpredictable performance. If you want to execute this query despite the performance unpredictability, use ALLOW FILTERING", "bad"]] });
      steps.push({ note: `With ALLOW FILTERING it runs a scan: every node, every partition, all ${CS_ORDERS.length} rows read to return ${hit.length}. With millions of customers it would time out.`, view: view({ ask: nodes, read: CS_ORDERS.map((x) => x.k), hit: hit.map((x) => x.k) }), kind: "fail", log: [["… ALLOW FILTERING;", fmt(hit)]], metrics: [["Nodes asked", "4 of 4", "bad"], ["Rows read", CS_ORDERS.length, "bad"], ["Rows returned", hit.length]] });
      steps.push({ note: "The fix: a second table keyed for this question, for example orders_by_day with PRIMARY KEY ((day), customer), written alongside the first.", view: view() });
    } else {
      const hit = CS_ORDERS.filter((x) => x.status === "open");
      steps.push({ note: `CREATE INDEX on status. Each node indexes only its own rows, so the index can't say which node holds "open" orders.`, view: view(), log: [["CREATE INDEX ON orders_by_customer (status);", ""]] });
      steps.push({
        note: `So the coordinator asks every node's local index. It works, and returns ${hit.length} rows, but each query costs a round trip to all 4 nodes, and more as the cluster grows.`,
        view: view({ ask: nodes, hit: hit.map((x) => x.k), read: hit.map((x) => x.k) }),
        kind: "stale",
        log: [["SELECT * FROM orders_by_customer WHERE status = 'open';", fmt(hit)]],
        metrics: [["Nodes asked", "4 of 4", "bad"], ["Rows returned", hit.length]],
        deep: "Secondary indexes suit a query that also gives the partition key, or a rare admin query. For a hot query, build a table keyed for it."
      });
    }
    return { steps };
  },
  draw: csDraw
};
var CS_POSTS = [["ana", "general", "09:02"], ["ben", "general", "09:05"], ["ana", "dev", "09:07"], ["cy", "dev", "09:12"], ["ben", "random", "09:20"], ["ana", "general", "09:31"]];
NQ_SIMS["cass-denorm"] = {
  title: "One table per query",
  engine: "dist",
  controls: [{ k: "design", type: "seg", label: "Design", opts: [["one", "one table: by channel"], ["two", "two tables: by channel and by user"]], def: "two" }],
  run(p) {
    const two = p.design === "two", steps = [], posts = CS_POSTS.map(([u, ch, t], i) => ({ u, ch, t, id: "m" + (i + 1) }));
    const view = (n, o = {}) => {
      const shown = posts.slice(0, n);
      const byCh = ["general", "dev", "random"].map((ch) => ({ id: "ch", title: "messages_by_channel", cap: `partition ${ch}`, cls: o.read === "ch" && o.part === ch ? "cur" : o.read === "scan" ? "cur" : "", docs: shown.filter((x) => x.ch === ch).map((x) => csChip("c|" + x.id, [[x.ch, 1], [x.t], [x.u]], o.fresh === x.id ? "fresh" : (o.hit || []).includes(x.id) ? "look" : "")) }));
      const byU = ["ana", "ben", "cy"].map((u) => ({ id: "us", title: "messages_by_user", cap: `partition ${u}`, cls: o.read === "u" && o.part === u ? "cur" : "", docs: shown.filter((x) => x.u === u).map((x) => csChip("u|" + x.id, [[x.u, 1], [x.t], [x.ch]], o.fresh === x.id ? "fresh" : (o.hit || []).includes(x.id) ? "look" : "")) }));
      return { html: `<div class="cs-tables"><div class="cs-tab"><h4>messages_by_channel <small>((channel), sent)</small></h4>${mgFlow(byCh.map((c, i) => ({ ...c, id: "ch" + i, title: c.cap.replace("partition ", "#"), cap: c.docs.length + " rows" })), { cls: "dd-flow cs-n3" })}</div>${two ? `<div class="cs-tab"><h4>messages_by_user <small>((user), sent)</small></h4>${mgFlow(byU.map((c, i) => ({ ...c, id: "us" + i, title: c.cap.replace("partition ", ""), cap: c.docs.length + " rows" })), { cls: "dd-flow cs-n3" })}</div>` : ""}</div>` };
    };
    steps.push({ note: two ? 'Two questions: "show a channel" and "show everything one user wrote". Each gets its own table, keyed for that question.' : 'One table, keyed by channel. It answers "show a channel" well. The other screen wants everything one user wrote.', view: view(0) });
    posts.forEach((x, i) => steps.push({
      note: two ? `${x.u} posts in #${x.ch}: the app writes the message twice, into both tables, in one logged batch so either both writes happen or the batch is retried.` : `${x.u} posts in #${x.ch}: one write.`,
      view: view(i + 1, { fresh: x.id }),
      log: [[two ? `BEGIN BATCH
  INSERT INTO messages_by_channel (channel, sent, user) VALUES ('${x.ch}', '${x.t}', '${x.u}');
  INSERT INTO messages_by_user (user, sent, channel) VALUES ('${x.u}', '${x.t}', '${x.ch}');
APPLY BATCH;` : `INSERT INTO messages_by_channel (channel, sent, user) VALUES ('${x.ch}', '${x.t}', '${x.u}');`, ""]],
      metrics: [["Writes so far", (i + 1) * (two ? 2 : 1)], ["Rows stored", (i + 1) * (two ? 2 : 1)]]
    }));
    const mine = posts.filter((x) => x.u === "ana");
    steps.push({ note: "Screen 1: #general. One partition of messages_by_channel, in order.", view: view(posts.length, { read: "ch", part: "general", hit: posts.filter((x) => x.ch === "general").map((x) => x.id) }), kind: "ok", log: [["SELECT * FROM messages_by_channel WHERE channel = 'general';", `${posts.filter((x) => x.ch === "general").length} rows`]], metrics: [["Partitions read", 1]] });
    steps.push({
      note: two ? `Screen 2: ana's messages. One partition of messages_by_user: ${mine.length} rows, nothing else read.` : `Screen 2: ana's messages. user is not the partition key, so this needs ALLOW FILTERING: every partition of every channel is read to find ${mine.length} rows.`,
      view: view(posts.length, two ? { read: "u", part: "ana", hit: mine.map((x) => x.id) } : { read: "scan", hit: mine.map((x) => x.id) }),
      kind: two ? "ok" : "fail",
      log: [[two ? "SELECT * FROM messages_by_user WHERE user = 'ana';" : "SELECT * FROM messages_by_channel WHERE user = 'ana' ALLOW FILTERING;", `${mine.length} rows`]],
      metrics: [["Partitions read", two ? 1 : 3, two ? "ok" : "bad"], ["Rows read", two ? mine.length : posts.length, two ? "" : "bad"]]
    });
    steps.push({
      note: two ? "The trade: every message is stored twice and every post costs two writes. Cassandra writes are cheap and disk is cheap; a scan across the cluster is not." : "Switch the design to two tables to see the usual Cassandra answer: write more, so every read is one partition.",
      view: view(posts.length),
      deep: "Materialized views can maintain the second table for you, but they are marked experimental in Cassandra and many teams write both tables from the app instead."
    });
    return { steps };
  },
  draw: csDraw
};
function csQuorumView(f, key, reps, o = {}) {
  const W = 1e3, H = 440, cx = 590, cy = 225, R = 170, ids = f.nodes.map((n) => n.id);
  const ms = [{ id: "coord", kind: "coord", x: 120, y: 225, title: "Coordinator", tag: o.tag || "" }];
  f.nodes.forEach((n, i) => {
    const a = -Math.PI / 2 + 2 * Math.PI * i / ids.length, rep = reps.includes(n.id), d = n.data[key];
    ms.push({
      id: n.id,
      kind: "node",
      x: cx + R * Math.cos(a) * 1.3,
      y: cy + R * Math.sin(a),
      title: "node " + n.id,
      tag: !n.up ? "down" : rep ? "replica" : "",
      st: !n.up ? "down" : rep ? o.stale && o.stale.includes(n.id) ? "bad" : "" : "dim",
      w: 0.85,
      body: rep ? `<span class="nq-v">${d ? nqEsc(d.v) : "–"}</span>${n.hints ? `<span class="nq-chip t-warn">${n.hints} hint${n.hints > 1 ? "s" : ""} kept</span>` : ""}` : n.hints ? `<span class="nq-chip t-warn">${n.hints} hint${n.hints > 1 ? "s" : ""} kept</span>` : ""
    });
  });
  return nqStage(W, H, ms, f.nodes.filter((n) => reps.includes(n.id)).map((n) => ["coord", n.id, n.up ? "on" : "cut"]));
}
var csMsgs = (f) => f.msgs.map((m) => ({ ...m, from: m.from === "client" ? "coord" : m.from, to: m.to === "client" ? "coord" : m.to }));
var CS_CL = { ONE: 1, QUORUM: 2, ALL: 3 };
NQ_SIMS["cass-cl"] = {
  title: "Consistency levels: ONE, QUORUM, ALL",
  engine: "dist",
  controls: [{ k: "w", type: "seg", label: "Write at", opts: [["ONE", "ONE"], ["QUORUM", "QUORUM"], ["ALL", "ALL"]], def: "ONE" }, { k: "r", type: "seg", label: "Read at", opts: [["ONE", "ONE"], ["QUORUM", "QUORUM"], ["ALL", "ALL"]], def: "ONE" }, { k: "down", type: "seg", label: "Replica down", opts: [["no", "none"], ["yes", "one"]], def: "no" }],
  run(p) {
    const nodes = ["A", "B", "C", "D", "E"], key = "balance:ana", reps = nqRing(nodes, { vnodes: 4 }).owners(key, 3);
    const W = CS_CL[p.w], R = CS_CL[p.r], lat = { [reps[0]]: 4, [reps[1]]: 12, [reps[2]]: 30 };
    const rlat = { [reps[0]]: 30, [reps[1]]: 14, [reps[2]]: 3 };
    const script = [{ at: 0, op: "write", key, val: "100" }, { at: 200, op: "write", key, val: "80" }, { at: 201, afterAck: 1, op: "read", key, lat: rlat }];
    if (p.down === "yes") script.push({ at: 150, op: "down", node: reps[1] });
    const sim = nqQuorumSim({ nodes, vnodes: 4, N: 3, W, R, lat, jitter: 0, seed: 1, hinted: false, readRepair: false }, script);
    let stale = 0, fails = 0, reads = 0;
    for (let s = 1; s <= 200; s++) {
      const res = nqQuorumSim({ nodes, vnodes: 4, N: 3, W, R, lat, jitter: 20, seed: s, hinted: false, readRepair: false }, script).results;
      res.forEach((x) => {
        if (!x.ok) fails++;
        if (x.op === "read" && x.ok) {
          reads++;
          if (!x.fresh) stale++;
        }
      });
    }
    const steps = sim.frames.map((f) => ({ note: f.note, view: { html: csQuorumView(f, key, reps), msgs: csMsgs(f) }, kind: f.kind, metrics: [["Replicas", reps.join(", ")], ["Write / read", `${p.w} (${W}) / ${p.r} (${R})`]] }));
    steps[0].log = [[`CONSISTENCY ${p.w};
UPDATE accounts SET balance = 80 WHERE id = 'ana';
CONSISTENCY ${p.r};
SELECT balance FROM accounts WHERE id = 'ana';`, ""]];
    const last = sim.frames[sim.frames.length - 1], ok = R + W > 3;
    const ops = 200 * sim.results.length;
    steps.push({
      note: fails ? `${fails} of ${ops} operations failed over 200 runs: with a replica down, ${W === 3 ? "a write at ALL" : "a read at ALL"} can't get all 3 answers. ${R + W > 3 ? "The reads that ran were never stale." : `${stale} of ${reads} reads were stale.`} QUORUM keeps working with one replica down.` : ok ? `${W} + ${R} > 3 replicas: the read always meets at least one replica that took the write. Over 200 runs with random delays, 0 stale reads.` : `${W} + ${R} ≤ 3: the read can be answered only by replicas the write hasn't reached. Over 200 runs with random delays, ${stale} of ${reads} reads were stale.${fails ? ` ${fails} operations failed.` : ""}`,
      view: { html: csQuorumView(last, key, reps) },
      kind: fails ? "fail" : stale ? "stale" : "ok",
      metrics: [["W + R", `${W} + ${R} = ${W + R}`], ["Stale reads (200 runs)", `${stale} of ${reads}`, stale ? "bad" : "ok"], ["Failed operations", `${fails} of ${ops}`, fails ? "bad" : "ok"]],
      deep: `${p.down === "yes" ? "With one of 3 replicas down, ALL can't succeed; QUORUM (2) still can. " : ""}Delays are assumptions: the write reaches the replicas in 4, 12 and 30 ms; the read's fastest replica is the one the write reaches last. LOCAL_QUORUM, used with several data centres, counts only replicas in the local one.`
    });
    return { steps };
  },
  draw: csDraw
};
NQ_SIMS["cass-repair"] = {
  title: "Hinted handoff and read repair",
  engine: "dist",
  controls: [{ k: "hints", type: "seg", label: "Hinted handoff", opts: [["on", "on"], ["off", "off"]], def: "on" }, { k: "rr", type: "seg", label: "Read repair", opts: [["on", "on"], ["off", "off"]], def: "on" }],
  run(p) {
    const nodes = ["A", "B", "C", "D", "E"], key = "cart:7", reps = nqRing(nodes, { vnodes: 4 }).owners(key, 3), late = reps[2];
    const lat = { [reps[0]]: 6, [reps[1]]: 9, [late]: 3 };
    const script = [{ at: 0, op: "write", key, val: "1 item" }, { at: 100, op: "down", node: late }, { at: 200, op: "write", key, val: "2 items" }, { at: 400, op: "up", node: late }, { at: 500, op: "read", key, R: 1 }, { at: 600, op: "read", key, R: 2 }, { at: 700, op: "read", key, R: 1 }];
    const sim = nqQuorumSim({ nodes, vnodes: 4, N: 3, W: 2, R: 2, lat, jitter: 0, seed: 1, hinted: p.hints === "on", readRepair: p.rr === "on" }, script);
    const steps = sim.frames.map((f) => {
      const d = f.nodes.find((n) => n.id === late).data[key], newest = "2 items";
      return { note: f.note, view: { html: csQuorumView(f, key, reps, { stale: d && d.v !== newest && f.t >= 200 ? [late] : [] }), msgs: csMsgs(f) }, kind: f.kind, metrics: [[`node ${late} holds`, d ? d.v : "–", d && d.v !== newest && f.t >= 200 ? "bad" : ""]] };
    });
    const reads = sim.results.filter((x) => x.op === "read"), last = sim.frames[sim.frames.length - 1], fin = last.nodes.find((n) => n.id === late).data[key];
    steps.push({
      note: p.hints === "on" ? `Hinted handoff did the work: a neighbour kept the missed write and replayed it when ${late} came back, so even a read at ONE from ${late} was fresh.` : p.rr === "on" ? `Without hints, ${late} came back stale and a read at ONE returned the old cart. The QUORUM read noticed the difference and repaired ${late}, so the next ONE read was fresh.` : `With neither, ${late} stays stale until someone runs nodetool repair: every read at ONE that lands on it returns the old cart.`,
      view: { html: csQuorumView(last, key, reps, { stale: fin && fin.v !== "2 items" ? [late] : [] }) },
      kind: reads.some((x) => !x.fresh) ? "stale" : "ok",
      metrics: [["Stale reads", `${reads.filter((x) => !x.fresh).length} of ${reads.length}`, reads.some((x) => !x.fresh) ? "bad" : "ok"], [`node ${late} at the end`, fin ? fin.v : "–", fin && fin.v !== "2 items" ? "bad" : "ok"]],
      deep: `Writes are at QUORUM. Reads: ONE, then QUORUM, then ONE; ${late} answers fastest. In Cassandra hints are kept for max_hint_window (3 hours by default); a node down longer needs a full repair. Since Cassandra 4, read repair happens only on reads above ONE that see a mismatch, as here.`
    });
    return { steps };
  },
  draw: csDraw
};
function csLsmView(t, o = {}) {
  const row = (r, where) => csChip(`${r.k}|${r.ts}`, [[r.k, 1], [r.tomb ? "tombstone" : r.v], ["t" + r.ts]], [r.tomb ? "dead" : "", o.hit && o.hit.k === r.k && o.hit.where === where ? "fresh" : (o.fresh || []).includes(r.ts) ? "fresh" : "", (o.gone || []).includes(r.ts) ? "dim" : ""].filter(Boolean).join(" "));
  const st = (where) => o.path ? o.path.find((x) => x.where === where) || {} : {};
  const tag = (where) => {
    const s = st(where);
    return s.hit ? "found" : s.skip === "bloom" ? "skip: filter" : s.skip === "range" ? "skip: range" : s.falsePositive ? "false maybe" : s.where ? "checked" : "";
  };
  const cls = (where) => {
    const s = st(where);
    return s.hit ? "cur" : s.skip ? "dim" : s.falsePositive ? "cs-fp" : s.where ? "cur" : "";
  };
  const bloom = (tb) => o.bloom ? `<div class="cs-bits">${tb.bloom.bits.map((b, i) => `<i class="${b ? "on" : ""}${o.probe && o.probe.includes(i) ? " p" : ""}"></i>`).join("")}</div>` : "";
  const log = o.log ? `<section class="mg-col cs-log" data-home="log"><header><b>commit log</b><small>${t.log.length} entries</small></header><div class="mg-col-b">${t.log.slice(-6).map((r) => mgChip({}, { k: "log|" + r.ts, text: csSp(r.k, 1) + csSp(r.tomb ? "delete" : r.v), cls: (o.fresh || []).includes(r.ts) ? "fresh" : "" })).join("") || '<p class="mg-none">empty</p>'}</div></section>` : "";
  const cols = [
    { id: "mem", title: "memtable (RAM)", cap: tag("memtable") || `${t.mem.size} of ${t.limit}`, cls: "cs-mem " + cls("memtable"), docs: [...t.mem.values()].sort((a, b) => a.k < b.k ? -1 : 1).map((r) => row(r, "memtable")), empty: "empty" },
    ...t.tables.map((tb) => ({ id: tb.id, title: tb.id, cap: tag(tb.id) || `${tb.rows.length} rows`, cls: cls(tb.id), docs: tb.rows.map((r) => row(r, tb.id)) }))
  ];
  const fl = mgFlow(cols, { cls: "dd-flow cs-lsm" });
  const bl = o.bloom ? `<div class="cs-blooms">${t.tables.map((tb) => `<div class="cs-bl ${cls(tb.id)}"><span>${tb.id} filter</span>${bloom(tb)}</div>`).join("")}</div>` : "";
  return { html: `<div class="cs-lsmw">${log ? `<div class="cs-logw">${log}</div>` : ""}${fl}${bl}</div>` };
}
NQ_SIMS["cass-write"] = {
  title: "The write path: commit log, memtable, SSTable",
  engine: "dist",
  controls: [{ k: "mem", type: "range", label: "Memtable holds (rows)", min: 2, max: 5, def: 3 }],
  run(p) {
    const t = new NqLsm({ memtable: +p.mem, bloomBits: 24, bloomK: 3 }), steps = [];
    const W = [["ana", "3 items"], ["ben", "1 item"], ["cy", "5 items"], ["ana", "4 items"], ["dee", "2 items"], ["eli", "1 item"], ["ben", "0 items"]];
    steps.push({ note: "A node stores rows in an LSM tree. Every write does two cheap things: append to the commit log on disk (for crash safety) and update the memtable in memory (sorted by key). Nothing on disk is rewritten.", view: csLsmView(t, { log: true }) });
    W.forEach(([k, v], wi) => {
      const before = t.mem.size, ts = t.ts + 1, o = t.put(k, v);
      steps.push({
        note: o.flushed ? `Write ${k} = ${v}. The memtable is now full (${t.limit} rows), so it is flushed: written out once, in key order, as a new immutable file ${o.flushed.id}. The commit log is cleared.` : `Write ${k} = ${v}: appended to the commit log and put in the memtable${t.mem.get(k) && before === t.mem.size ? `, replacing the older value of ${k} in memory` : ""}. The client gets its acknowledgement.`,
        view: csLsmView(t, { log: true, fresh: [ts] }),
        kind: o.flushed ? "ok" : "",
        log: [[`UPDATE carts SET items = '${v}' WHERE user = '${k}';`, ""]],
        metrics: [["Memtable", `${t.mem.size} of ${t.limit}`], ["SSTables on disk", t.tables.length], ["Disk writes so far", `${wi + 1} log appends, ${t.n} flush${t.n === 1 ? "" : "es"}`]]
      });
    });
    const dup = t.tables.flatMap((tb) => tb.rows.map((r) => r.k)).concat([...t.mem.keys()]);
    const twice = [...new Set(dup.filter((k, i) => dup.indexOf(k) !== i))];
    steps.push({
      note: `Writes never look for the old value, which is why Cassandra writes are fast. The price: ${twice.length ? `${twice.join(" and ")} now exist${twice.length > 1 ? "" : "s"} in more than one place, and` : ""} a read may have to look in the memtable and several SSTables. The timestamps (t1, t2…) decide which version wins.`,
      view: csLsmView(t, { log: true }),
      deep: "Rows are drawn per key for clarity; real SSTables hold partitions with their rows, plus an index, a summary, a Bloom filter and statistics. The memtable flushes on size or when the commit log grows too big."
    });
    return { steps };
  },
  draw: csDraw
};
NQ_SIMS["cass-read"] = {
  title: "The read path and Bloom filters",
  engine: "dist",
  controls: [{ k: "key", type: "seg", label: "Read", opts: [["ana", "ana (old row)"], ["gus", "gus (newest table)"], ["eve", "eve (missing)"], ["jay", "jay (missing)"]], def: "ana" }, { k: "bits", type: "seg", label: "Bloom filter size", opts: [["32", "32 bits"], ["8", "8 bits"], ["1", "no filter"]], def: "32" }],
  run(p) {
    const t = new NqLsm({ memtable: 3, bloomBits: +p.bits, bloomK: p.bits === "1" ? 1 : 3 }), steps = [];
    [["ana", "v1"], ["cy", "v1"], ["fay", "v1"], ["ben", "v1"], ["dee", "v1"], ["gus", "v1"], ["eli", "v1"], ["ivy", "v1"], ["kim", "v1"], ["amy", "v1"], ["bob", "v1"], ["gus", "v2"], ["lee", "v1"]].forEach(([k, v]) => t.put(k, v));
    const bl = p.bits !== "1";
    steps.push({ note: `This node has a memtable and ${t.tables.length} SSTables. ${bl ? `Each SSTable has a Bloom filter of ${p.bits} bits: a few bits per key it holds are set.` : "No Bloom filters: the only shortcut left is each table's first and last key."}`, view: csLsmView(t, { bloom: bl }) });
    const r = t.get(p.key);
    const shown = [];
    r.path.forEach((s) => {
      shown.push(s);
      const tb = t.tables.find((x) => x.id === s.where);
      const note = s.where === "memtable" ? s.hit ? `Check the memtable first: ${p.key} is there.` : `Check the memtable (in memory): no ${p.key}.` : s.hit ? `${s.where}: ${bl ? 'its filter says "maybe", and' : "no filter to ask;"} the index finds ${p.key}. One disk read.` : s.skip === "range" ? `${s.where} holds keys ${tb.min} to ${tb.max}; ${p.key} is outside that range, so it is skipped without touching disk.` : s.skip === "bloom" ? `${s.where}: ${p.key}'s ${t.bloomK} bit positions (${tb.bloom.pos(p.key).join(", ")}) aren't all set, so the filter says "definitely not here". Skipped, no disk read.` : `${s.where}: ${bl ? `every one of ${p.key}'s bits is set by other keys, so the filter says "maybe". A false positive:` : "no filter, and the key is within the table's range, so"} the node reads from disk and finds nothing.`;
      steps.push({ note, view: csLsmView(t, { path: shown.slice(), bloom: bl, probe: tb && bl ? tb.bloom.pos(p.key) : [], hit: s.hit ? { k: p.key, where: s.where } : null }), kind: s.hit ? "ok" : s.falsePositive ? "stale" : "" });
    });
    const disk = r.path.filter((s) => s.hit && s.where !== "memtable" || s.falsePositive).length, skipped = r.path.filter((s) => s.skip).length;
    steps.push({
      note: `${r.found ? `Found ${p.key} = ${r.v}.` : `${p.key} isn't stored on this node.`} Disk reads: ${disk}; SSTables skipped for free: ${skipped} of ${t.tables.length}. ${bl ? p.bits === "8" ? "A small filter has more bits set, so more false positives. Try 32 bits." : "A bigger filter means fewer false positives for a little memory." : "Without filters every table whose key range covers the key costs a disk read."}`,
      view: csLsmView(t, { path: r.path, bloom: bl, hit: r.found ? { k: p.key, where: r.path[r.path.length - 1].where } : null }),
      kind: disk > 1 ? "stale" : "ok",
      log: [[`SELECT * FROM carts WHERE user = '${p.key}';`, r.found ? `${p.key} | ${r.v}` : "(0 rows)"]],
      metrics: [["Disk reads", disk, disk > 1 ? "bad" : "ok"], ["Tables skipped", `${skipped} of ${t.tables.length}`], ["False positives", r.path.filter((s) => s.falsePositive).length]],
      deep: `The filters are real Bloom filters over these keys (${p.bits} bits, ${t.bloomK} hash function${t.bloomK > 1 ? "s" : ""}, double hashing). Cassandra sizes them per table by bloom_filter_fp_chance (0.01 by default for most compaction strategies).`
    });
    return { steps };
  },
  draw: csDraw
};
NQ_SIMS["cass-tombstone"] = {
  title: "Deletes are writes: tombstones",
  engine: "dist",
  controls: [{ k: "grace", type: "seg", label: "At compaction time, gc_grace_seconds has", opts: [["passed", "passed"], ["not", "not passed yet"]], def: "not" }],
  run(p) {
    const t = new NqLsm({ memtable: 3, gcGrace: p.grace === "passed" ? 0 : 1e9 }), steps = [];
    [["ana", "3 items"], ["ben", "1 item"], ["cy", "5 items"]].forEach(([k, v]) => t.put(k, v));
    steps.push({ note: "Three carts were flushed to sst-1 on disk. SSTables are immutable: nothing in them can be changed or removed in place.", view: csLsmView(t) });
    t.put("dee", "2 items");
    const ts = t.ts + 1;
    t.del("ben");
    steps.push({ note: `DELETE ben's cart. Cassandra can't erase the row in sst-1, so it writes a new row: a tombstone, a marker that says "ben was deleted at t5".`, view: csLsmView(t, { fresh: [ts] }), log: [["DELETE FROM carts WHERE user = 'ben';", ""]] });
    const r = t.get("ben");
    steps.push({ note: 'Read ben: the memtable has the tombstone, which is newer than the row in sst-1, so the answer is "no row". The old data is still on disk, hidden.', view: csLsmView(t, { path: r.path, hit: { k: "ben", where: "memtable" } }), kind: "ok", log: [["SELECT * FROM carts WHERE user = 'ben';", "(0 rows)"]] });
    t.put("eli", "1 item");
    steps.push({ note: "The memtable fills and is flushed as sst-2, tombstone included. Now ben has two rows on disk: the old cart and the tombstone that hides it.", view: csLsmView(t), metrics: [["Rows on disk", t.tables.reduce((s, x) => s + x.rows.length, 0)], ["Live carts", 4]] });
    const c = t.compact();
    steps.push({
      note: p.grace === "passed" ? `Compaction merges sst-1 and sst-2. gc_grace_seconds has passed, so the tombstone and the row it hid are both dropped: ben's data is finally gone from disk.` : `Compaction merges sst-1 and sst-2. The old cart is dropped (the tombstone shadows it), but gc_grace_seconds (10 days by default) hasn't passed, so the tombstone itself is kept.`,
      view: csLsmView(t),
      kind: "ok",
      metrics: [["Rows read", c.read], ["Rows written", c.wrote], ["Dropped", c.dropped], ["Tombstones left", t.tables[0].rows.filter((x) => x.tomb).length]]
    });
    steps.push({
      note: p.grace === "passed" ? "Danger if a replica missed the delete (it was down) and no repair ran within gc_grace_seconds: that replica still has ben's cart, the others have nothing to hide it with, and repair copies the deleted cart back. Run repair more often than gc_grace_seconds." : "Why keep it? A replica that was down during the delete still has ben's cart. Until repair runs, the tombstone is what tells the cluster that cart is deleted; drop it too early and the cart comes back.",
      view: csLsmView(t),
      deep: "Many tombstones in one partition (for example a queue where you delete what you read) slow reads, since each read must skip them. Cassandra warns at 1,000 tombstones read by one query and aborts it at 100,000 by default."
    });
    return { steps };
  },
  draw: csDraw
};
NQ_SIMS["cass-compact"] = {
  title: "Compaction",
  engine: "dist",
  controls: [{ k: "rounds", type: "range", label: "Update rounds before compaction", min: 2, max: 5, def: 4 }],
  run(p) {
    const t = new NqLsm({ memtable: 3, bloomBits: 64 }), steps = [], users = ["ana", "ben", "cy", "dee", "eli", "fay"];
    steps.push({ note: "Six users update their carts all day, two at a time. Every flush adds another SSTable; old versions pile up on disk.", view: csLsmView(t) });
    for (let i = 0; i < +p.rounds; i++) {
      [users[2 * i % 6], users[(2 * i + 1) % 6]].forEach((u) => t.put(u, `${i + 1} items`));
      if (t.mem.size) t.flush();
      steps.push({ note: `Round ${i + 1}: two carts change, flushed as ${t.tables[0].id}.`, view: csLsmView(t, { fresh: t.tables[0].rows.map((r) => r.ts) }), metrics: [["SSTables", t.tables.length], ["Rows on disk", t.tables.reduce((s, x) => s + x.rows.length, 0)], ["Live rows", users.filter((u) => t.get(u).found).length]] });
    }
    const who = users.slice().sort((a, b) => t.get(b).path.length - t.get(a).path.length)[0], r1 = t.get(who), d1 = r1.path.filter((s) => s.hit || s.falsePositive).length;
    steps.push({ note: `Read ${who}: the newest version is in ${r1.path[r1.path.length - 1].where}, so the read checks ${r1.path.length - 1} SSTables, newest first, before it finds it. Every extra table is one more place to look.`, view: csLsmView(t, { path: r1.path, hit: { k: who, where: r1.path[r1.path.length - 1].where } }), metrics: [["Tables checked", r1.path.length - 1], ["Disk reads", d1]] });
    const disk0 = t.tables.reduce((s, x) => s + x.rows.length, 0), c = t.compact();
    steps.push({ note: `Compaction reads ${c.from.length === 2 ? "both" : "all " + c.from.length} SSTables, keeps only the newest version of each key, and writes one new table. The old files are deleted.`, view: csLsmView(t, { fresh: t.tables[0].rows.map((r) => r.ts) }), kind: "ok", metrics: [["Rows read", c.read], ["Rows written", c.wrote], ["Old versions dropped", c.dropped, "ok"], ["Rows on disk", `${disk0} → ${c.wrote}`]] });
    const r2 = t.get(who);
    steps.push({
      note: `Read ${who} again: one table, one lookup. Compaction trades background disk work now for cheaper reads and less space later.`,
      view: csLsmView(t, { path: r2.path, hit: { k: who, where: r2.path[r2.path.length - 1].where } }),
      kind: "ok",
      metrics: [["Tables checked", r2.path.length - 1, "ok"]],
      deep: "This merges every table at once, which is the idea behind size-tiered compaction (STCS). Leveled (LCS) keeps tables in levels with no overlap, so a read touches about one table per level; time-window (TWCS) suits time series. Cassandra 5 adds unified compaction (UCS)."
    });
    return { steps };
  },
  draw: csDraw
};
NQ_SIMS["cass-buckets"] = {
  title: "Keep partitions bounded: time buckets",
  engine: "calc",
  controls: [{ k: "bucket", type: "seg", label: "Partition key", opts: [["none", "(sensor)"], ["month", "(sensor, month)"], ["day", "(sensor, day)"]], def: "none" }, { k: "rate", type: "range", label: "Readings per minute", min: 1, max: 60, def: 10 }],
  run(p) {
    const rate = +p.rate, ROW = 60, MB = 1024 * 1024, LIM = 100 * MB, steps = [];
    const span = { none: Infinity, month: 30 * 1440, day: 1440 }[p.bucket];
    const at = [["1 day", 1440], ["1 week", 7 * 1440], ["1 month", 30 * 1440], ["1 year", 365 * 1440]];
    const bars = (mins) => {
      const per = Math.min(mins, span), n = Math.ceil(mins / span) || 1;
      const rows = per * rate, bytes = rows * ROW;
      return { rows, bytes, n, html: `<div class="cs-parts">${Array.from({ length: Math.min(n, 12) }, (_, i) => {
        const full = i < n - 1 || mins % span === 0 || span === Infinity ? rows : mins % span * rate;
        const w = Math.min(100, 100 * full * ROW / LIM);
        return `<div class="cs-pb" data-k="pb${i}"><span>${p.bucket === "none" ? "sensor s1" : `s1 · ${p.bucket} ${i + 1}`}</span><i class="dd-bar"><em class="${full * ROW > LIM ? "bad" : ""}" style="width:${w.toFixed(1)}%"></em></i><small>${nqFmt(full)} rows · ${(full * ROW / MB).toFixed(1)} MB</small></div>`;
      }).join("")}${n > 12 ? `<p class="mg-none">… ${n - 12} more partitions like these</p>` : ""}<p class="cs-lim">bar = partition size against the 100 MB guideline</p></div>` };
    };
    steps.push({ note: `A sensor sends ${rate} reading${rate > 1 ? "s" : ""} a minute into readings, PRIMARY KEY (${p.bucket === "none" ? "(sensor)" : `(sensor, ${p.bucket})`}, ts). Each row takes about ${ROW} bytes on disk (an assumption).`, view: bars(0) });
    at.forEach(([lab, m]) => {
      const b = bars(m), big = b.bytes > LIM;
      steps.push({
        note: `After ${lab}: ${b.n} partition${b.n > 1 ? "s" : ""} for this sensor; the ${p.bucket === "none" ? "only" : "largest"} one holds ${nqFmt(b.rows)} rows, about ${(b.bytes / MB).toFixed(1)} MB.${big ? " That is past the usual guideline: one node must hold it all, and repairs and compaction handle it as one huge unit." : ""}`,
        view: b,
        kind: big ? "fail" : "",
        metrics: [["Rows in largest partition", nqFmt(b.rows)], ["Size of largest partition", (b.bytes / MB).toFixed(1) + " MB", big ? "bad" : "ok"], ["Partitions for this sensor", b.n]]
      });
    });
    const end = bars(365 * 1440), over = end.bytes > LIM;
    steps.push({
      note: p.bucket === "none" ? "With the sensor alone as key, the partition grows forever. Add a time bucket to the partition key so each one closes and stays small." : over ? `Bounded, but too big: at ${rate} readings a minute each ${p.bucket} still reaches ${(end.bytes / MB).toFixed(1)} MB. Pick a smaller bucket${p.bucket === "month" ? ", such as a day" : ", such as an hour"}.` : `Each ${p.bucket}'s readings get a partition of their own, so size stays bounded however long the sensor runs. The price: a query spanning several ${p.bucket}s reads several partitions, one per bucket.`,
      view: end,
      kind: p.bucket === "none" || over ? "fail" : "ok",
      deep: `Assumptions: ${ROW} bytes a row after compression. Common guidance is to keep partitions under about 100 MB and well under 100,000 rows; pick the bucket from the write rate so a bucket fills to well below that.`
    });
    return { steps };
  },
  draw: csDraw
};

// src/js/41-nosql-6-vector.js
var VX_W = 600;
var VX_H = 360;
var vxX = (x) => 22 + x * 556;
var vxY = (y) => 338 - y * 316;
var vxF = (n) => n.toFixed(1);
function vxPlane(o = {}) {
  const pts = (o.pts || []).map((p) => `<circle class="vx-p${p.c != null ? " k" + p.c % 8 : ""}${p.cls ? " " + p.cls : ""}" cx="${vxF(vxX(p.v[0]))}" cy="${vxF(vxY(p.v[1]))}" r="${p.r || 3.2}"/>`).join("");
  const links = (o.links || []).map(([a, b, c]) => `<line class="vx-l${c ? " " + c : ""}" x1="${vxF(vxX(a[0]))}" y1="${vxF(vxY(a[1]))}" x2="${vxF(vxX(b[0]))}" y2="${vxF(vxY(b[1]))}"/>`).join("");
  const path = o.path && o.path.length > 1 ? `<polyline class="vx-path" points="${o.path.map((v) => vxF(vxX(v[0])) + "," + vxF(vxY(v[1]))).join(" ")}"/>` : "";
  const ring = (o.ring || []).map((v) => `<circle class="vx-ring" cx="${vxF(vxX(v[0]))}" cy="${vxF(vxY(v[1]))}" r="7"/>`).join("");
  const cent = (o.cent || []).map((c) => `<g class="vx-cent${c.cls ? " " + c.cls : ""}"><rect x="${vxF(vxX(c.v[0]) - 6)}" y="${vxF(vxY(c.v[1]) - 6)}" width="12" height="12" rx="2"/>${c.t ? `<text x="${vxF(vxX(c.v[0]) + 9)}" y="${vxF(vxY(c.v[1]) - 8)}">${nqEsc(c.t)}</text>` : ""}</g>`).join("");
  const labels = (o.labels || []).map((l) => `<text class="vx-t${l.cls ? " " + l.cls : ""}" x="${vxF(vxX(l.v[0]) + 7)}" y="${vxF(vxY(l.v[1]) + 4)}">${nqEsc(l.t)}</text>`).join("");
  const q = o.q ? `<g class="vx-q"><circle cx="${vxF(vxX(o.q[0]))}" cy="${vxF(vxY(o.q[1]))}" r="7"/><text x="${vxF(vxX(o.q[0]) + 10)}" y="${vxF(vxY(o.q[1]) - 9)}">query</text></g>` : "";
  return `<figure class="vx-fig${o.cls ? " " + o.cls : ""}">${o.title ? `<figcaption>${o.title}</figcaption>` : ""}<svg class="vx-pl" viewBox="0 0 ${VX_W} ${VX_H}" role="img" aria-label="${nqEsc(o.aria || "Points on a plane")}"><rect class="vx-bg" x="1" y="1" width="${VX_W - 2}" height="${VX_H - 2}" rx="10"/>${links}${path}${pts}${ring}${cent}${labels}${q}</svg></figure>`;
}
var vxDraw = (v) => v.html;
function vxCloud(n, seed, c) {
  const P = nqCloud(n, 2, seed, c), lo = [0, 1].map((d) => Math.min(...P.map((p) => p.v[d]))), hi = [0, 1].map((d) => Math.max(...P.map((p) => p.v[d])));
  P.forEach((p) => p.v = p.v.map((x, d) => 0.03 + 0.94 * (x - lo[d]) / (hi[d] - lo[d] || 1)));
  return P;
}
var vxPct = (x) => (100 * x).toFixed(0) + "%";
var VX_DOCS = { "match report (short)": [1.2, 0.15], "match report (long)": [3.6, 0.5], "recipe blog": [0.3, 3.1], "food-at-the-stadium piece": [2.1, 2], "quick tip: pasta": [0.15, 0.9], "cricket diary": [2.6, 0.1] };
var VX_Q = { sport: [1, 0.1], cooking: [0.1, 1], both: [1, 1] };
NQ_SIMS["vec-distance"] = {
  title: 'Three ways to measure "close"',
  engine: "vector",
  controls: [{ k: "q", type: "seg", label: "Query is about", opts: [["sport", "sport"], ["cooking", "cooking"], ["both", "sport and food"]], def: "sport" }, { k: "metric", type: "seg", label: "Rank by", opts: [["euclidean", "Euclidean"], ["cosine", "cosine"], ["dot", "dot product"]], def: "euclidean" }],
  run(p) {
    const q = VX_Q[p.q], docs = Object.entries(VX_DOCS).map(([n, v], i) => ({ i, n, v })), steps = [], M = 4;
    const sc = { euclidean: (d) => nqEuc(d.v, q), cosine: (d) => nqCos(d.v, q), dot: (d) => nqDot(d.v, q) };
    const order = (m) => docs.slice().sort((a, b) => m === "euclidean" ? sc[m](a) - sc[m](b) : sc[m](b) - sc[m](a));
    const draw = (o = {}) => {
      const S = (x) => 22 + x * (556 / M), T = (y) => 338 - y * (316 / M);
      const arrow = (v, cls, t) => `<g class="vx-arw ${cls}"><line x1="${S(0)}" y1="${T(0)}" x2="${vxF(S(v[0]))}" y2="${vxF(T(v[1]))}"/><circle cx="${vxF(S(v[0]))}" cy="${vxF(T(v[1]))}" r="4"/><text x="${vxF(S(v[0]) + (S(v[0]) > 430 ? -4 : 7))}" y="${vxF(T(v[1]) - (cls === "q" ? -16 : 7))}" text-anchor="${S(v[0]) > 430 ? "end" : "start"}">${nqEsc(t)}</text></g>`;
      const rank = o.rank ? `<ol class="vx-rank">${o.rank.map((d, i) => `<li class="${i === 0 ? "top" : ""}" data-k="r-${d.i}"><b>${i + 1}</b><span>${nqEsc(d.n)}</span><em>${sc[o.m](d).toFixed(2)}</em></li>`).join("")}</ol>` : "";
      return { html: `<div class="vx-split"><figure class="vx-fig"><svg class="vx-pl" viewBox="0 0 ${VX_W} ${VX_H}" role="img" aria-label="Text vectors as arrows"><rect class="vx-bg" x="1" y="1" width="${VX_W - 2}" height="${VX_H - 2}" rx="10"/><text class="vx-ax" x="${VX_W - 30}" y="${VX_H - 8}" text-anchor="end">sport →</text><text class="vx-ax" x="30" y="20">↑ cooking</text>${docs.map((d) => arrow(d.v, o.top && o.top === d.i ? "top" : "", d.n)).join("")}${arrow(q, "q", "query")}</svg></figure>${rank}</div>` };
    };
    steps.push({ note: "Six texts as vectors built by hand: how much each is about sport (right) and about cooking (up). Longer texts have longer arrows, because they say more of the same thing.", view: draw() });
    steps.push({ note: `The query is about ${p.q === "both" ? "sport and food equally" : p.q}: a short arrow pointing ${p.q === "sport" ? "right" : p.q === "cooking" ? "up" : "diagonally"}.`, view: draw(), metrics: [["Query vector", `[${q.join(", ")}]`]] });
    const names = { euclidean: "Euclidean distance (straight line, smaller is closer)", cosine: "cosine similarity (angle only, 1 = same direction)", dot: "dot product (direction × length, bigger is closer)" };
    const r = order(p.metric);
    steps.push({ note: `Rank every text by ${names[p.metric]}. Winner: ${r[0].n}.`, view: draw({ rank: r, m: p.metric, top: r[0].i }), metrics: r.slice(0, 3).map((d) => [d.n, sc[p.metric](d).toFixed(3)]) });
    const w = { euclidean: order("euclidean")[0].n, cosine: order("cosine")[0].n, dot: order("dot")[0].n };
    steps.push({
      note: `Same vectors, ranked three ways: Euclidean picks ${w.euclidean}, cosine picks ${w.cosine}, dot product picks ${w.dot}. Euclidean prefers texts of similar length, cosine ignores length, dot product favours long texts.`,
      view: draw({ rank: r, m: p.metric, top: r[0].i }),
      metrics: [["Euclidean", w.euclidean], ["Cosine", w.cosine], ["Dot product", w.dot]],
      deep: "Use the metric the embedding model was trained for. Many models output vectors of length 1; then cosine, dot product and Euclidean give the same ranking, and dot product is the cheapest to compute."
    });
    return { steps };
  },
  draw: vxDraw
};
NQ_SIMS["vec-knn"] = {
  title: "Exact search compares with every vector",
  engine: "vector",
  controls: [{ k: "n", type: "seg", label: "Vectors stored", opts: [["300", "300"], ["1000", "1,000"], ["3000", "3,000"]], def: "1000" }, { k: "k", type: "range", label: "k (results)", min: 1, max: 10, def: 5 }],
  run(p) {
    const n = +p.n, k = p.k, pts = vxCloud(n, 9, 6), q = [0.52, 0.47], steps = [];
    const dot = (best, upto, cls) => pts.map((x, i) => ({ v: x.v, c: x.c, cls: best.has(i) ? "top" : i < upto ? "seen" : "dim" }));
    steps.push({ note: `${n.toLocaleString("en-US")} stored vectors (a seeded 2-D cloud, so you can see them) and one query. Exact search measures the distance to every one and keeps the ${k} smallest.`, view: { html: vxPlane({ pts: dot(/* @__PURE__ */ new Set(), 0), q }) } });
    [0.25, 0.5, 0.75, 1].forEach((fr) => {
      const upto = Math.round(n * fr), r = nqKnn(pts.slice(0, upto), q, k);
      steps.push({
        note: fr < 1 ? `${upto.toLocaleString("en-US")} compared so far. The best ${k} so far are ringed; they can still be beaten by vectors not yet checked.` : `All ${n.toLocaleString("en-US")} compared. ${k === 1 ? "This one is" : `These ${k} are`} guaranteed to be the true nearest: recall is 100% by definition.`,
        view: { html: vxPlane({ pts: dot(new Set(r.hits.map((h) => h.i)), upto), q, ring: r.hits.map((h) => pts[h.i].v) }) },
        kind: fr === 1 ? "ok" : "",
        metrics: [["Distances computed", upto.toLocaleString("en-US")], ["Nearest distance", r.hits[0].d.toFixed(4)]]
      });
    });
    const dims = 768, N = 1e6;
    steps.push({
      note: `The cost grows with every vector stored. With 1 million vectors of ${dims} numbers, one query is ${(N * dims / 1e6).toLocaleString("en-US")} million multiply-adds. That is why vector databases build approximate indexes.`,
      view: steps[steps.length - 1].view,
      metrics: [["Here", `${n.toLocaleString("en-US")} distances of 2 numbers`], ["1M × 768 dims", `${(N * dims / 1e9).toFixed(2)} billion multiply-adds per query`, "bad"]],
      deep: "Exact (flat) search is still the right choice for small collections, for measuring recall, and inside one filtered partition. pgvector, FAISS and most vector databases offer it."
    });
    return { steps };
  },
  draw: vxDraw
};
NQ_SIMS["vec-hnsw-build"] = {
  title: "HNSW: a graph with express lanes",
  engine: "vector",
  controls: [{ k: "M", type: "seg", label: "M (links per point)", opts: [["2", "2"], ["4", "4"], ["8", "8"]], def: "4" }],
  run(p) {
    const M = +p.M, pts = vxCloud(60, 31, 4), H = new NqHnsw({ M, efC: 24, seed: 5 }), steps = [];
    const view = (upto, o = {}) => {
      const nodes = H.nodes.slice(0, upto), L = o.layer || 0, links = [];
      nodes.forEach((nd) => (nd.links[L] || []).forEach((j) => {
        if (j < upto && j > nd.id) links.push([nd.v, H.nodes[j].v, o.fresh === nd.id || o.fresh === j ? "new" : ""]);
      }));
      return vxPlane({ pts: nodes.map((nd) => ({ v: nd.v, c: nd.L, r: (o.layer != null ? 6 : 3) + nd.L * 1.6, cls: nd.L >= L ? o.fresh === nd.id ? "top" : "" : "dim" })), links: links.filter((l) => !o.layer || true), title: o.title, ring: o.fresh != null && o.fresh < upto ? [H.nodes[o.fresh].v] : [] });
    };
    const marks = [1, 2, 6, 15, 30, 60];
    let at = 0;
    marks.forEach((m) => {
      while (at < m) {
        H.add(pts[at].v);
        at++;
      }
      const nd = H.nodes[m - 1];
      steps.push({
        note: m === 1 ? `The first point is the entry. Each point draws a random top layer: most stay on layer 0, a few reach layer 1, fewer layer 2 (bigger dots are higher).` : `${m} points in. Point ${m - 1} (layer ${nd.L}) searches the graph for its nearest points and links to up to ${M} of them on each of its layers.`,
        view: { html: view(m, { fresh: m - 1 }) },
        metrics: [["Points", m], ["Top layer", H.top], ["Links of the new point (layer 0)", nd.links[0].length]]
      });
    });
    const per = (l) => H.nodes.filter((nd) => nd.L >= l).length;
    const layers = H.top > 2 ? [H.top, 1, 0] : Array.from({ length: H.top + 1 }, (_, l) => H.top - l);
    steps.push({
      note: `The finished index, layer by layer${H.top > 2 ? ` (the top layer, layer 1 and layer 0 of ${H.top + 1})` : ""}. Upper layers have few points and long links (express lanes); layer 0 has every point and short links to its true neighbours.`,
      view: { html: `<div class="vx-row">${layers.map((l) => view(60, { layer: l, title: `layer ${l}: ${per(l)} point${per(l) === 1 ? "" : "s"}` })).join("")}</div>` },
      metrics: layers.map((l) => [`Layer ${l}`, `${per(l)} points`]),
      deep: `Each point's top layer is floor(−ln(random) × mL) with mL = 1/ln(M) = ${(1 / Math.log(M)).toFixed(2)}, as in Malkov and Yashunin's paper. Layer 0 allows 2M = ${2 * M} links per point.`
    });
    const avg = (H.nodes.reduce((s, nd) => s + nd.links[0].length, 0) / H.nodes.length).toFixed(1);
    steps.push({ note: `M = ${M}: on average ${avg} links per point on layer 0. ${M === 2 ? "Too few links and the graph can split into islands a search can't cross." : M === 8 ? "More links mean better recall but more memory and slower inserts." : "A middle setting: real systems often use M = 16 for hundreds of dimensions."}`, view: { html: view(60) }, metrics: [["Average links (layer 0)", avg], ["Memory for links", `${H.nodes.reduce((s, nd) => s + nd.links.reduce((t, l) => t + l.length, 0), 0)} ids`]] });
    return { steps };
  },
  draw: vxDraw
};
NQ_SIMS["vec-hnsw-search"] = {
  title: "HNSW search: zoom in layer by layer",
  engine: "vector",
  controls: [{ k: "ef", type: "seg", label: "ef_search (candidates kept)", opts: [["10", "10"], ["40", "40"], ["120", "120"]], def: "40" }, { k: "q", type: "seg", label: "Query", opts: [["a", "in a cluster"], ["b", "between clusters"]], def: "a" }],
  run(p) {
    const pts = vxCloud(500, 9, 6), H = new NqHnsw({ M: 6, efC: 32, seed: 4 });
    pts.forEach((x) => H.add(x.v));
    const q = p.q === "a" ? pts[37].v.map((x) => x + 0.012) : [0.45, 0.6], k = 10, ef = +p.ef, steps = [];
    const r = H.search(q, k, ef), ex = nqKnn(pts, q, k), rec = nqRecall(ex.hits, r.hits);
    const byL = (l) => r.trace.filter((t) => t.layer === l).map((t) => t.at);
    const view = (l, o = {}) => {
      const vis = byL(l), seen = new Set(vis);
      const links = [];
      if (!o.res) vis.forEach((i) => (H.nodes[i].links[l] || []).forEach((j) => links.push([H.nodes[i].v, H.nodes[j].v, seen.has(j) ? "on" : ""])));
      return vxPlane({ pts: H.nodes.map((nd) => ({ v: nd.v, r: nd.L >= l ? 2.6 + l * 1.4 : 1.6, cls: o.res && o.res.has(nd.id) ? "top" : seen.has(nd.id) ? "seen" : nd.L >= l ? "" : "dim" })), links, q, path: o.path ? vis.map((i) => H.nodes[i].v) : null, ring: o.miss ? o.miss.map((i) => pts[i].v) : [], title: o.title });
    };
    steps.push({ note: `500 points in an HNSW index (M = 6, top layer ${H.top}). The search starts at the single entry point on the top layer.`, view: { html: view(H.top, { title: `layer ${H.top}` }) } });
    for (let l = H.top; l > 0; l--) {
      const v = byL(l);
      steps.push({ note: `Layer ${l}: from the entry, hop to whichever linked point is closer to the query, until no link gets closer. ${v.length} point${v.length === 1 ? "" : "s"} expanded; the last one is the way down.`, view: { html: view(l, { path: true, title: `layer ${l}` }) }, metrics: [["Points expanded here", v.length]] });
    }
    const v0 = byL(0);
    steps.push({ note: `Layer 0 has every point. Keeping the ${ef} best candidates, the search explores the neighbourhood: ${v0.length} points expanded, ${r.comps} distances computed in all.`, view: { html: view(0, { title: "layer 0" }) }, metrics: [["Distances computed", `${r.comps} of 500`], ["ef_search", ef]] });
    const miss = ex.hits.filter((h) => !r.hits.some((x) => x.i === h.i)).map((h) => h.i);
    steps.push({
      note: `Result: the ${k} best found (green). Exact search agrees on ${Math.round(rec * k)} of ${k}: recall ${vxPct(rec)}.${miss.length ? ` Ringed: the ${miss.length} true neighbour${miss.length > 1 ? "s" : ""} it missed. Raise ef_search to look wider.` : ""}`,
      view: { html: view(0, { res: new Set(r.hits.map((h) => h.i)), miss, title: "layer 0" }) },
      kind: rec === 1 ? "ok" : "stale",
      metrics: [["Recall@10", vxPct(rec), rec === 1 ? "ok" : "bad"], ["Distances computed", `${r.comps} (exact: 500)`], ["Work saved", vxPct(1 - r.comps / 500)]],
      deep: "This is a real HNSW (Malkov and Yashunin) on these points. Recall is checked against an exact scan of all 500. Products such as pgvector, Qdrant, Weaviate, Milvus and OpenSearch expose the same knobs: M, ef_construction and ef_search."
    });
    return { steps };
  },
  draw: vxDraw
};
NQ_SIMS["vec-ivf"] = {
  title: "IVF: search only the nearest clusters",
  engine: "vector",
  controls: [{ k: "nlist", type: "seg", label: "nlist (clusters)", opts: [["4", "4"], ["8", "8"], ["16", "16"]], def: "8" }, { k: "nprobe", type: "range", label: "nprobe (clusters searched)", min: 1, max: 4, def: 1 }],
  run(p) {
    const pts = vxCloud(400, 17, 6), nl = +p.nlist, np2 = Math.min(p.nprobe, nl), steps = [], q = [0.46, 0.42], k = 10;
    const km = nqKmeans(pts, nl, 5), ivf = nqIvf(pts, nl, 5);
    const pv = (assign, o = {}) => pts.map((x, i) => ({ v: x.v, c: assign[i] < 0 ? null : assign[i], cls: o.res && o.res.has(i) ? "top" : o.on && !o.on.has(assign[i]) ? "dim" : "" }));
    steps.push({ note: `400 vectors. IVF first groups them with k-means into nlist = ${nl} clusters, each with a centre (square).`, view: { html: vxPlane({ pts: pts.map((x) => ({ v: x.v })) }) } });
    const shown = km.steps.length <= 4 ? km.steps : [km.steps[0], km.steps[1], km.steps[Math.floor(km.steps.length / 2)], km.steps[km.steps.length - 1]];
    shown.forEach((s, i) => steps.push({
      note: i === 0 ? "k-means round 1: every vector joins its nearest centre, then each centre moves to the middle of its members." : `Round ${km.steps.indexOf(s) + 1}: ${s.moved} vector${s.moved === 1 ? "" : "s"} changed cluster.${s.moved === 0 ? " Nothing moved: the clusters are final." : ""}`,
      view: { html: vxPlane({ pts: pv(s.assign), cent: s.cent.map((c, j) => ({ v: c, cls: "k" + j % 8 })) }) },
      metrics: [["Round", km.steps.indexOf(s) + 1], ["Vectors that moved", s.moved]]
    }));
    const order = ivf.cent.map((c, j) => ({ j, d: nqEuc(q, c) })).sort((a, b) => a.d - b.d), probe = new Set(order.slice(0, np2).map((o) => o.j));
    steps.push({ note: `A query arrives. Step 1: compare it with the ${nl} centres only. The nearest ${np2} (nprobe) are chosen.`, view: { html: vxPlane({ pts: pv(km.assign, { on: probe }), q, cent: ivf.cent.map((c, j) => ({ v: c, cls: "k" + j % 8 + (probe.has(j) ? " on" : " off"), t: probe.has(j) ? `#${order.findIndex((o) => o.j === j) + 1}` : "" })) }) }, metrics: [["Distances so far", nl]] });
    const r = ivf.search(q, k, np2), ex = nqKnn(pts, q, k), rec = nqRecall(ex.hits, r.hits), miss = ex.hits.filter((h) => !r.hits.some((x) => x.i === h.i)).map((h) => pts[h.i].v);
    steps.push({
      note: `Step 2: scan only the vectors in ${np2 === 1 ? "that cluster" : `those ${np2} clusters`}: ${r.comps - nl} of 400. Recall ${vxPct(rec)}.${miss.length ? ` Ringed: true neighbours sitting just over a cluster border, in a list that wasn't searched. Raise nprobe.` : ""}`,
      view: { html: vxPlane({ pts: pv(km.assign, { on: probe, res: new Set(r.hits.map((h) => h.i)) }), q, ring: miss, cent: ivf.cent.map((c, j) => ({ v: c, cls: "k" + j % 8 + (probe.has(j) ? " on" : " off") })) }) },
      kind: rec === 1 ? "ok" : "stale",
      metrics: [["Recall@10", vxPct(rec), rec === 1 ? "ok" : "bad"], ["Distances computed", `${r.comps} of 400`], ["Lists searched", `${np2} of ${nl}`]],
      deep: "IVF is used by FAISS (IndexIVFFlat) and pgvector (ivfflat, where nprobe is ivfflat.probes). Its lists are built from the data at index time, so a big change in the data calls for a rebuild."
    });
    return { steps };
  },
  draw: vxDraw
};
NQ_SIMS["vec-tradeoff"] = {
  title: "Recall versus work",
  engine: "vector",
  controls: [{ k: "index", type: "seg", label: "Show", opts: [["both", "HNSW and IVF"], ["hnsw", "HNSW only"], ["ivf", "IVF only"]], def: "both" }],
  run(p) {
    const pts = nqCloud(1500, 2, 9, 6), qs = nqCloud(30, 2, 123, 6), k = 10, N = pts.length, steps = [];
    const H = new NqHnsw({ M: 8, efC: 40, seed: 4 });
    pts.forEach((x) => H.add(x.v));
    const ivf = nqIvf(pts, 24, 5), exact = qs.map((q) => nqKnn(pts, q.v, k).hits);
    const run = (fn) => {
      let r = 0, c = 0;
      qs.forEach((q, i) => {
        const o = fn(q.v);
        r += nqRecall(exact[i], o.hits);
        c += o.comps;
      });
      return { rec: r / qs.length, work: c / qs.length / N };
    };
    const series = [];
    if (p.index !== "ivf") series.push({ id: "hnsw", name: "HNSW", knob: "ef", pts: [10, 20, 40, 80, 160].map((ef) => ({ knob: ef, ...run((q) => H.search(q, k, ef)) })) });
    if (p.index !== "hnsw") series.push({ id: "ivf", name: "IVF (24 lists)", knob: "nprobe", pts: [1, 2, 4, 8].map((np2) => ({ knob: np2, ...run((q) => ivf.search(q, k, np2)) })) });
    const chart = (upto) => {
      const X = (w) => 60 + w * 520 / 0.6, Y = (r) => 320 - (r - 0.5) * 560;
      let done = 0;
      const body = series.map((s) => {
        const shown = s.pts.slice(0, Math.max(0, upto - done));
        done += s.pts.length;
        return `<polyline class="vx-curve ${s.id}" points="${shown.map((x) => vxF(X(Math.min(x.work, 0.6))) + "," + vxF(Y(Math.max(x.rec, 0.5)))).join(" ")}"/>${shown.map((x, xi) => `<g class="vx-dot ${s.id}"><circle cx="${vxF(X(Math.min(x.work, 0.6)))}" cy="${vxF(Y(Math.max(x.rec, 0.5)))}" r="5"/><text x="${vxF(X(Math.min(x.work, 0.6)) + 6)}" y="${vxF(Y(Math.max(x.rec, 0.5)) + (s.id === "ivf" ? -10 : xi % 2 ? -10 : 18))}">${x.knob}</text></g>`).join("")}`;
      }).join("");
      const grid = [0.5, 0.6, 0.7, 0.8, 0.9, 1].map((r) => `<line class="vx-grid" x1="60" x2="580" y1="${Y(r)}" y2="${Y(r)}"/><text class="vx-ax" x="52" y="${Y(r) + 4}" text-anchor="end">${r * 100}%</text>`).join("") + [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((w) => `<text class="vx-ax" x="${X(w)}" y="342" text-anchor="middle">${w * 100}%</text>`).join("");
      return { html: `<figure class="vx-fig"><svg class="vx-pl" viewBox="0 0 ${VX_W} ${VX_H}" role="img" aria-label="Recall against work"><rect class="vx-bg" x="1" y="1" width="${VX_W - 2}" height="${VX_H - 2}" rx="10"/>${grid}<text class="vx-ax" x="320" y="356" text-anchor="middle">share of the 1,500 vectors compared (exact search = 100%)</text><text class="vx-ax" x="14" y="20">recall@10</text>${body}</svg><figcaption class="vx-leg">${series.map((s) => `<span class="${s.id}"><i></i>${s.name} (labels: ${s.knob})</span>`).join("")}</figcaption></figure>` };
    };
    steps.push({ note: "1,500 vectors, 30 test queries. For each setting, average recall@10 (how many of the true 10 nearest were found) against how much of the collection was compared.", view: chart(0) });
    let n = 0;
    series.forEach((s) => s.pts.forEach((x) => {
      n++;
      steps.push({ note: `${s.name}, ${s.knob} = ${x.knob}: recall ${vxPct(x.rec)} after comparing ${(100 * x.work).toFixed(1)}% of the vectors.`, view: chart(n), metrics: [["Recall@10", vxPct(x.rec)], ["Work vs exact", (100 * x.work).toFixed(1) + "%"]] });
    }));
    const best = series.map((s) => s.pts.find((x) => x.rec >= 0.95)).filter(Boolean);
    const flat = series.filter((s) => s.pts.length > 2 && s.pts[s.pts.length - 1].rec - s.pts[s.pts.length - 3].rec < 5e-3).map((s) => s.name);
    steps.push({
      note: `Every index trades recall for work: turn the knob up and the work always rises, while recall climbs and then levels off${flat.length ? ` (${flat.join(" and ")} stops near ${vxPct(series.find((s) => s.name === flat[0]).pts.slice(-1)[0].rec)} here: a few true neighbours sit where the search never reaches)` : ""}. ${best.length ? `95% recall costs ${best.map((b, i) => `${series[i].name} ${(100 * b.work).toFixed(1)}%`).join(", ")} of an exact scan here.` : ""} Pick the point your product can live with, and measure it on your own data.`,
      view: chart(n),
      deep: "Measured on this seeded 2-D cloud with real HNSW and IVF indexes. In hundreds of dimensions the curves keep their shape but shift; the only way to know is to measure recall on a sample of your queries against exact search."
    });
    return { steps };
  },
  draw: vxDraw
};
NQ_SIMS["vec-filter"] = {
  title: "Filters: before or after the search?",
  engine: "vector",
  controls: [{ k: "mode", type: "seg", label: "Filter", opts: [["post", "after: top 5, then filter"], ["over", "after: top 40, then filter"], ["pre", "before: filter, then search"]], def: "post" }, { k: "cat", type: "seg", label: "Only category", opts: [["books", "books"], ["food", "food"]], def: "books" }],
  run(p) {
    const pts = vxCloud(300, 21, 6), q = [0.55, 0.5], k = 5, steps = [], keep = (x) => x.cat === p.cat;
    const share = pts.filter(keep).length;
    const view = (o = {}) => ({ html: vxPlane({ pts: pts.map((x, i) => ({ v: x.v, cls: o.res && o.res.has(i) ? "top" : o.cand && o.cand.has(i) ? keep(x) ? "seen" : "bad" : keep(x) ? "cat" : "dim" })), q, ring: o.ring || [] }) });
    steps.push({ note: `300 products as vectors; ${share} are ${p.cat} (highlighted). The user wants the ${k} nearest that are ${p.cat}.`, view: view() });
    const truth = nqKnn(pts, q, k, "euclidean", keep).hits;
    if (p.mode === "pre") {
      const r = nqKnn(pts, q, k, "euclidean", keep);
      steps.push({ note: `Filter first: only the ${share} matching vectors are compared. Always ${k} results, and exactly the right ones.`, view: view({ res: new Set(r.hits.map((h) => h.i)) }), kind: "ok", metrics: [["Results", `${r.hits.length} of ${k}`, "ok"], ["Distances computed", r.comps]] });
      steps.push({
        note: "The catch: with an index, filtering first breaks the graph or lists into the matching subset. Narrow filters work best as a scan of the subset; broad ones need the index to filter while it searches.",
        view: view({ res: new Set(r.hits.map((h) => h.i)) }),
        deep: "Databases handle this differently: pgvector applies WHERE after the index returns candidates (iterative scans help), Qdrant and Weaviate filter inside the HNSW search, and many pick a plan by how selective the filter is."
      });
    } else {
      const fetch = p.mode === "post" ? k : 40, top = nqKnn(pts, q, fetch).hits, kept = top.filter((h) => keep(pts[h.i])).slice(0, k);
      const missing = truth.filter((h) => !kept.some((x) => x.i === h.i));
      steps.push({ note: `Search first: the index returns the ${fetch} nearest of any category (ringed red if not ${p.cat}).`, view: view({ cand: new Set(top.map((h) => h.i)) }), metrics: [["Candidates", fetch], [`Of them ${p.cat}`, top.filter((h) => keep(pts[h.i])).length]] });
      steps.push({
        note: `Then drop the ones that aren't ${p.cat}: ${kept.length} of ${k} left.${kept.length < k ? ` The user asked for ${k} and gets ${kept.length}, although ${share} matching products exist.` : " Enough this time, because the search fetched extra."}`,
        view: view({ res: new Set(kept.map((h) => h.i)), ring: missing.map((h) => pts[h.i].v) }),
        kind: kept.length < k ? "fail" : "ok",
        metrics: [["Results", `${kept.length} of ${k}`, kept.length < k ? "bad" : "ok"], ["Right answers missed", missing.length, missing.length ? "bad" : "ok"]]
      });
      steps.push({ note: p.mode === "post" ? 'Post-filtering silently returns too few results whenever the filter is selective. Fetch more candidates (try "top 40"), or filter before.' : kept.length < k ? `Fetching 8 times as many helped, but ${kept.length} of ${k} is still short: only filtering before, or inside, the search guarantees ${k}.` : "Fetching extra fixes it here, at the cost of more work, and only if the filter isn't much narrower than the extra you fetch.", view: view({ res: new Set(kept.map((h) => h.i)) }) });
    }
    return { steps };
  },
  draw: vxDraw
};
var VX_SHOP = [
  { id: "d1", t: "TX-90 trail running shoe, light mesh", v: [0.8, 0.9, 0.1] },
  { id: "d2", t: "Waterproof hiking boot with sealed lining", v: [0.9, 0.9, 0.9] },
  { id: "d3", t: "Rain jacket, packable, taped seams", v: [0.8, 0, 0.95] },
  { id: "d4", t: "Leather office shoe, size 44", v: [0, 0.9, 0.1] },
  { id: "d5", t: "Wellington boots for gardening in the rain", v: [0.5, 0.8, 0.9] },
  { id: "d6", t: "Compact umbrella, wind resistant", v: [0.3, 0, 0.8] },
  { id: "d7", t: "Wool hiking socks, two pairs", v: [0.7, 0.5, 0.1] },
  { id: "d8", t: "Waterproof phone case", v: [0.3, 0, 0.7] }
];
var VX_HQ = { code: { t: "TX-90", v: [0.7, 0.8, 0.2] }, meaning: { t: "something to stay dry on a walk", v: [0.8, 0.3, 0.9] }, both: { t: "waterproof boots", v: [0.7, 0.85, 0.85] } };
NQ_SIMS["vec-hybrid"] = {
  title: "Hybrid search: keywords and meaning",
  engine: "vector",
  controls: [{ k: "q", type: "seg", label: "Search for", opts: [["code", '"TX-90"'], ["meaning", '"something to stay dry on a walk"'], ["both", '"waterproof boots"']], def: "meaning" }],
  run(p) {
    const Q = VX_HQ[p.q], docs = VX_SHOP, steps = [], K = 4;
    const bm = nqBm25(docs.map((d) => d.t), Q.t).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map((x) => ({ id: docs[x.i].id, s: x.s }));
    const vec = docs.map((d) => ({ id: d.id, s: nqCos(d.v, Q.v) })).sort((a, b) => b.s - a.s);
    const fused = nqRrf([bm.map((x) => x.id), vec.slice(0, 6).map((x) => x.id)]);
    const T = (id) => docs.find((d) => d.id === id).t;
    const col = (id, title, cap, list, fmt, o = {}) => ({ id, title, cap, docs: list.slice(0, K).map((x, i) => ({ d: {}, k: "h-" + x.id, cls: o.hl && o.hl.has(x.id) ? "fresh" : "", text: `${rdSp("#" + (i + 1), 1)}${rdSp(T(x.id))}${rdSp(fmt(x))}` })), empty: "no matches" });
    const cols = (stage) => [col("kw", "Keyword (BM25)", `${bm.length} match${bm.length === 1 ? "" : "es"}`, stage >= 1 ? bm : [], (x) => x.s.toFixed(2), {}), col("vec", "Vector (cosine)", "top 6", stage >= 2 ? vec : [], (x) => x.s.toFixed(3)), ...stage >= 3 ? [{ ...col("rrf", "Fused (RRF, k = 60)", "final", fused, (x) => x.s.toFixed(4), { hl: new Set(fused.slice(0, 1).map((x) => x.id)) }), gate: "fuse", cls: "dd-out" }] : []];
    const view = (s) => ({ cols: cols(s), cls: "dd-flow vx-hy", legend: "rank · product · score" });
    steps.push({ note: `The shopper types "${nqEsc(Q.t)}". Eight products; each has its text and a vector built by hand from three qualities (outdoors, footwear, keeps you dry).`, view: view(0) });
    steps.push({ note: bm.length ? `Keyword search (BM25) scores products by the query's words, weighting rare words higher: ${bm.length} product${bm.length > 1 ? "s share" : " shares"} a word with the query.` : "Keyword search (BM25) finds nothing: no product contains any of these words.", view: view(1), kind: bm.length ? "" : "stale", metrics: bm.slice(0, 3).map((x) => [T(x.id), x.s.toFixed(3)]) });
    steps.push({ note: `Vector search ranks every product by cosine similarity to the query's vector, so related products score well even with no shared words.`, view: view(2), metrics: vec.slice(0, 3).map((x) => [T(x.id), x.s.toFixed(3)]) });
    steps.push({ note: `Reciprocal rank fusion adds 1/(60 + rank) from each list. Items near the top of both lists rise; scores don't need to be comparable. Winner: ${T(fused[0].id)}.`, view: view(3), kind: "ok", metrics: fused.slice(0, 3).map((x) => [T(x.id), x.s.toFixed(4)]) });
    steps.push({
      note: p.q === "code" ? 'Exact codes, names and numbers are where keywords win: vectors blur "TX-90" into "some running shoe". Hybrid keeps the exact hit on top.' : p.q === "meaning" ? "Here meaning wins: no shared words, but the vectors know a rain jacket keeps you dry. Hybrid keeps that answer even when keywords are empty." : "When both agree, fusion makes the shared favourite a clear winner.",
      view: view(3),
      deep: "BM25 here uses k1 = 1.2 and b = 0.75 over these eight texts. Elasticsearch/OpenSearch, Weaviate, Qdrant, MongoDB Atlas and pgvector with full-text search all offer a way to combine the two lists; RRF with k = 60 is a common default."
    });
    return { steps };
  },
  draw: (v) => mgFlow(v.cols, v) + (v.legend ? `<p class="dd-legend">${v.legend}</p>` : "")
};
NQ_SIMS["vec-quant"] = {
  title: "Quantization: smaller vectors",
  engine: "vector",
  controls: [{ k: "bits", type: "seg", label: "Bits per number", opts: [["32", "32 (float)"], ["8", "8"], ["4", "4"], ["1", "1 (binary)"]], def: "8" }, { k: "rescore", type: "seg", label: "Rescore top 40 with full vectors", opts: [["no", "no"], ["yes", "yes"]], def: "no" }],
  run(p) {
    const D = 8, pts = nqCloud(1e3, D, 41, 8), qs = nqCloud(30, D, 77, 8), b = +p.bits, k = 10, steps = [];
    const lv = 2 ** Math.min(b, 16), qz = (v) => b >= 32 ? v.slice() : b === 1 ? v.map((x) => x >= 0.5 ? 1 : 0) : v.map((x) => Math.round(x * (lv - 1)) / (lv - 1));
    const Z = pts.map((x) => ({ v: qz(x.v) }));
    let rec = 0;
    qs.forEach((q) => {
      const ex = nqKnn(pts, q.v, k).hits;
      let got = nqKnn(Z, qz(q.v), p.rescore === "yes" ? 40 : k).hits;
      if (p.rescore === "yes") got = got.map((h) => ({ i: h.i, d: nqEuc(pts[h.i].v, q.v) })).sort((a, c) => a.d - c.d).slice(0, k);
      rec += nqRecall(ex, got);
    });
    rec /= qs.length;
    const one = pts[3].v, oneQ = qz(one), bytes = D * b / 8;
    const cells = (v, cls) => `<div class="vx-vec ${cls}">${v.map((x, i) => `<span data-k="${cls}${i}" style="--h:${(x * 100).toFixed(0)}%"><i></i><em>${b === 1 && cls === "z" ? x : x.toFixed(b >= 32 || cls === "f" ? 3 : b >= 8 ? 3 : 2)}</em></span>`).join("")}</div>`;
    const view = (o = {}) => ({ html: `<div class="vx-qz"><div class="vx-qrow"><b>original (32-bit floats)</b>${cells(one, "f")}</div>${o.z ? `<div class="vx-qrow"><b>${b >= 32 ? "stored as is" : `stored in ${b} bit${b > 1 ? "s" : ""} each`}</b>${cells(oneQ, "z")}</div>` : ""}${o.m ? `<div class="vx-meter"><span>memory per vector</span><i class="dd-bar"><em style="width:${(100 * bytes / 32).toFixed(1)}%"></em></i><small>${bytes} of 32 bytes</small></div><div class="vx-meter"><span>recall@10</span><i class="dd-bar"><em class="${rec < 0.9 ? "bad" : ""}" style="width:${(100 * rec).toFixed(1)}%"></em></i><small>${vxPct(rec)}</small></div>` : ""}</div>` });
    steps.push({ note: `One stored vector: ${D} numbers (seeded data; real models use hundreds), each a 32-bit float, ${D * 4} bytes.`, view: view() });
    steps.push({ note: b >= 32 ? "Kept at full precision: nothing is rounded." : b === 1 ? "Binary quantization keeps one bit per number: above the middle or not. Everything else is thrown away." : `Scalar quantization: each number is rounded to one of ${lv} levels, stored in ${b} bits.`, view: view({ z: true }), metrics: [["Bytes per vector", `${bytes} (was 32)`], ["Shrink", `${(32 / bytes).toFixed(0)}×`]] });
    steps.push({
      note: `Search 1,000 vectors with the ${b >= 32 ? "full" : "rounded"} numbers, for 30 test queries${p.rescore === "yes" ? ", take the top 40, and re-rank them with the full vectors" : ""}. Recall@10 against exact search: ${vxPct(rec)}.`,
      view: view({ z: true, m: true }),
      kind: rec >= 0.95 ? "ok" : rec >= 0.8 ? "stale" : "fail",
      metrics: [["Recall@10", vxPct(rec), rec >= 0.95 ? "ok" : "bad"], ["Memory for 1M × 768 dims", `${(768 * b / 8 * 1e6 / 2 ** 30).toFixed(2)} GiB (float: ${(768 * 4 * 1e6 / 2 ** 30).toFixed(2)} GiB)`]]
    });
    steps.push({
      note: p.rescore === "yes" ? rec >= 0.9 ? "Search small, then check the shortlist with the full vectors: most of the memory saving, most of the recall back. The full vectors can live on disk." : `Rescoring helps, but recall is still ${vxPct(rec)}: with only ${D} numbers, ${b} bit${b > 1 ? "s" : ""} each hold${b > 1 ? "" : "s"} too little to pick good candidates. Binary codes work with hundreds of dimensions, not ${D}.` : "Smaller vectors fit more in memory and compare faster, but rounding blurs near ties. Turn on rescoring to win most of it back.",
      view: view({ z: true, m: true }),
      deep: "Rounding here is uniform over 0 to 1, where this data lives; real systems learn the range per dimension. Product quantization (PQ) and binary quantization with rescoring are offered by FAISS, Qdrant, Weaviate, Milvus and pgvector (halfvec, bit)."
    });
    return { steps };
  },
  draw: vxDraw
};
var VX_POLICY = [
  "Welcome to the Learners Room store help page.",
  "Orders ship within two working days.",
  "Delivery inside the country is free over 30 euros.",
  "You can return most items within 30 days of delivery.",
  "Headphones and earbuds can be returned only if the seal is unopened.",
  "Opened headphones are exchanged for the same model when faulty.",
  "Refunds go back to the original card within five days.",
  "Gift cards cannot be returned or exchanged.",
  "Our support team answers chat messages from 9 to 17.",
  "Large items are collected from your home for free."
];
NQ_SIMS["vec-chunk"] = {
  title: "Chunking: what retrieval can find",
  engine: "vector",
  controls: [{ k: "size", type: "seg", label: "Sentences per chunk", opts: [["1", "1"], ["2", "2"], ["5", "5"]], def: "1" }, { k: "overlap", type: "seg", label: "Overlap", opts: [["0", "none"], ["1", "1 sentence"]], def: "0" }],
  run(p) {
    const size = +p.size, ov = Math.min(+p.overlap, size - 1), q = "can I return opened headphones", steps = [], top = 2;
    const chunks = [];
    for (let s = 0; s < VX_POLICY.length; s += size - ov) {
      chunks.push({ id: "c" + (chunks.length + 1), from: s, to: Math.min(s + size, VX_POLICY.length) - 1 });
      if (s + size >= VX_POLICY.length) break;
    }
    chunks.forEach((c) => c.text = VX_POLICY.slice(c.from, c.to + 1).join(" "));
    const sc = nqBm25(chunks.map((c) => c.text), q).map((x, i) => ({ ...chunks[i], s: x.s })).sort((a, b) => b.s - a.s || a.from - b.from), got = sc.slice(0, top);
    const need = [4, 5], has = need.filter((n) => got.some((c) => n >= c.from && n <= c.to));
    const words = got.reduce((s, c) => s + nqWords(c.text).length, 0);
    const view = (o = {}) => {
      const pick = new Set((o.got || []).map((c) => c.id));
      return { cols: [
        { id: "doc", title: "chunks", cap: `${chunks.length} chunks`, cls: "vx-chunks", docs: chunks.map((c) => ({ d: {}, k: "c-" + c.id, cls: pick.has(c.id) ? "fresh" : o.got ? "dim" : "", text: `${rdSp(c.id, 1)}${rdSp(c.from === c.to ? `s${c.from + 1}` : `s${c.from + 1}–${c.to + 1}`)}${o.s ? rdSp("score " + sc.find((x) => x.id === c.id).s.toFixed(2)) : ""}<span class="vx-ct">${nqEsc(c.text)}</span>` })) },
        ...o.got ? [{ id: "ctx", title: "sent to the model", cap: `${words} words`, gate: "top " + top, cls: "dd-out", docs: o.got.map((c) => ({ d: {}, k: "g-" + c.id, text: `${rdSp(c.id, 1)}<span class="vx-ct">${nqEsc(c.text)}</span>` })) }] : []
      ], cls: "dd-flow vx-ck" };
    };
    steps.push({ note: `A help page of ${VX_POLICY.length} sentences is split into chunks of ${size} sentence${size > 1 ? "s" : ""}${ov ? ", each overlapping the previous by one" : +p.overlap ? " (overlap needs chunks of 2 or more sentences)" : ""}. Each chunk is indexed separately; retrieval returns whole chunks.`, view: view() });
    steps.push({ note: `The question: "${q}". Each chunk is scored (BM25 on its words here; a vector index ranks the same chunks by meaning).`, view: view({ s: true }), metrics: sc.slice(0, 3).map((c) => [c.id, c.s.toFixed(3)]) });
    steps.push({
      note: `The top ${top} chunks go into the prompt. The full answer needs sentence 5 (only sealed headphones can be returned) and sentence 6 (opened ones are exchanged if faulty). ${has.length === 2 ? "Both are in the retrieved text." : `Retrieved: ${has.length ? "sentence " + has.map((n) => n + 1).join(" and ") : "neither"}. The model would answer from half the policy.`}`,
      view: view({ s: true, got }),
      kind: has.length === 2 ? "ok" : "fail",
      metrics: [["Answer sentences retrieved", `${has.length} of 2`, has.length === 2 ? "ok" : "bad"], ["Words sent", words, words > 60 ? "bad" : ""]]
    });
    steps.push({
      note: size === 1 ? "One sentence per chunk is precise but cuts related sentences apart. Try 2 sentences, or add overlap." : size === 5 ? `Big chunks keep context but carry noise: ${words} words, most unrelated, cost tokens and can distract the model.` : "Small chunks with neighbours together: the answer fits, with little noise.",
      view: view({ s: true, got }),
      deep: "Chunk size and overlap are tuned by measuring retrieval on real questions. Common practice splits on headings and paragraphs rather than a fixed count, and stores the source and position with each chunk so answers can cite it."
    });
    return { steps };
  },
  draw: (v) => mgFlow(v.cols, v)
};

// src/js/41-nosql-7-graph.js
var GR_F = (n) => n.toFixed(1);
function grScene(o) {
  const H = o.H || 470, pos = o.pos, cnt = {}, at = {};
  const key = (e) => e.a < e.b ? e.a + "|" + e.b : e.b + "|" + e.a;
  (o.edges || []).forEach((e) => cnt[key(e)] = (cnt[key(e)] || 0) + 1);
  const svg = (o.edges || []).map((e) => {
    const A = pos[e.a], B = pos[e.b], k = key(e), n = cnt[k], i = at[k] = (at[k] || 0) + 1;
    const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, px = -dy / L, py = dx / L, flip = e.a < e.b ? 1 : -1;
    const off = n > 1 ? (i - (n + 1) / 2) * 44 * flip : 0, C = [(A[0] + B[0]) / 2 + px * off, (A[1] + B[1]) / 2 + py * off];
    const P = (t) => [(1 - t) * (1 - t) * A[0] + 2 * (1 - t) * t * C[0] + t * t * B[0], (1 - t) * (1 - t) * A[1] + 2 * (1 - t) * t * C[1] + t * t * B[1]];
    const T = (t) => {
      const x = 2 * (1 - t) * (C[0] - A[0]) + 2 * t * (B[0] - C[0]), y = 2 * (1 - t) * (C[1] - A[1]) + 2 * t * (B[1] - C[1]), l = Math.hypot(x, y) || 1;
      return [x / l, y / l];
    };
    const m = P(0.55), d = T(0.55), q = P(0.5);
    const arrow = e.dir === false ? "" : `<polygon points="${GR_F(m[0] + d[0] * 11)},${GR_F(m[1] + d[1] * 11)} ${GR_F(m[0] - d[0] * 8 + d[1] * 8)},${GR_F(m[1] - d[1] * 8 - d[0] * 8)} ${GR_F(m[0] - d[0] * 8 - d[1] * 8)},${GR_F(m[1] - d[1] * 8 + d[0] * 8)}"/>`;
    const lab = e.t ? `<text x="${GR_F(q[0] + px * (e.lo || 0))}" y="${GR_F(q[1] + py * (e.lo || 0) + 5)}" text-anchor="middle">${nqEsc(e.t)}</text>` : "";
    return `<g class="gr-e${e.cls ? " " + e.cls : ""}"><path d="M${GR_F(A[0])},${GR_F(A[1])} Q${GR_F(C[0])},${GR_F(C[1])} ${GR_F(B[0])},${GR_F(B[1])}"/>${arrow}${lab}</g>`;
  }).join("");
  const nodes = (o.nodes || []).map((n) => {
    const p = pos[n.id];
    return `<span class="gr-n${n.cls ? " " + n.cls : ""}" data-k="gn-${nqEsc(n.id)}" style="left:${GR_F(p[0] / 10)}%;top:${GR_F(p[1] / H * 100)}%${n.s ? `;--s:${n.s.toFixed(3)}` : ""}">${nqEsc(n.t || n.id)}${n.badge != null ? `<em>${nqEsc(n.badge)}</em>` : ""}</span>`;
  }).join("");
  const leg = o.legend ? `<div class="gr-leg">${o.legend.map(([c, t]) => `<span class="${c}"><i></i>${t}</span>`).join("")}</div>` : "";
  return `<div class="gr-wrap${o.cls ? " " + o.cls : ""}"><div class="gr-g" style="aspect-ratio:1000/${H}"><svg viewBox="0 0 1000 ${H}" aria-hidden="true">${o.under || ""}${svg}${o.svg || ""}</svg>${nodes}</div>${leg}${o.below || ""}</div>`;
}
var grDraw = (v) => v.html;
var grList = (title, items) => `<div class="gr-rows"><b>${title}</b><ol>${items.map((x) => `<li${x.cls ? ` class="${x.cls}"` : ""}${x.k ? ` data-k="${nqEsc(x.k)}"` : ""}>${x.html}</li>`).join("")}</ol></div>`;
var grPl = (n, one, many) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many || one + "s"}`;
var GR_PEOPLE = { ines: "Ines", tomas: "Tomas", mei: "Mei", kofi: "Kofi", lara: "Lara", ravi: "Ravi" };
var GR_FILMS = { harbour: ["Night Harbour", 2019], moons: ["Paper Moons", 2021], field: ["The Long Field", 2022], signal: ["Salt and Signal", 2024] };
var GR_BORN = { ines: 1988, tomas: 1979, mei: 1992, kofi: 1985, lara: 1975, ravi: 1981 };
var GR_ACTED = [
  ["ines", "harbour", "Captain"],
  ["ines", "moons", "Juno"],
  ["tomas", "harbour", "Pilot"],
  ["tomas", "field", "Farmer"],
  ["mei", "moons", "Ada"],
  ["mei", "field", "Teacher"],
  ["mei", "signal", "Radio host"],
  ["kofi", "harbour", "Cook"],
  ["kofi", "signal", "Engineer"],
  ["lara", "field", "Neighbour"],
  ["ravi", "harbour", "Stranger"]
];
var GR_DIRECTED = [["ravi", "harbour"], ["lara", "moons"], ["lara", "field"], ["ravi", "signal"]];
var GR_FPOS = { ines: [90, 70], tomas: [250, 70], mei: [410, 70], kofi: [590, 70], lara: [750, 70], ravi: [910, 70], harbour: [170, 400], moons: [390, 400], field: [610, 400], signal: [830, 400] };
function grFilms() {
  const g = new NqGraph();
  Object.entries(GR_PEOPLE).forEach(([id, n]) => g.addNode(id, "Person", { name: n, born: GR_BORN[id] }));
  Object.entries(GR_FILMS).forEach(([id, [t, y]]) => g.addNode(id, "Movie", { title: t, year: y }));
  GR_ACTED.forEach(([p, m, r]) => g.addEdge(p, "ACTED_IN", m, { role: r }));
  GR_DIRECTED.forEach(([p, m]) => g.addEdge(p, "DIRECTED", m));
  return g;
}
var grFilmName = (id) => GR_PEOPLE[id] || GR_FILMS[id][0];
function grFilmView(g, st) {
  const show = st.show || "all", nodes = [], edges = [];
  Object.keys(GR_PEOPLE).forEach((id) => nodes.push({ id, t: GR_PEOPLE[id], cls: "k-person " + (st.node && st.node[id] || (st.dimRest ? "dim" : "")) }));
  if (show !== "people") Object.keys(GR_FILMS).forEach((id) => nodes.push({ id, t: GR_FILMS[id][0], cls: "k-movie " + (st.node && st.node[id] || (st.dimRest ? "dim" : "")) }));
  if (show === "acted" || show === "all") g.edges.forEach((e, i) => {
    if (show === "acted" && e.type !== "ACTED_IN") return;
    edges.push({ a: e.a, b: e.b, k: i, cls: "t-" + e.type + " " + (st.edge && st.edge[i] || (st.dimRest ? "dim" : "")), t: st.label && st.label[i] });
  });
  return grScene({ pos: GR_FPOS, nodes, edges, legend: [["l-person", "Person"], ["l-movie", "Movie"], ["l-acted", "ACTED_IN"], ["l-directed", "DIRECTED"]], below: st.below });
}
NQ_SIMS["gr-model"] = {
  title: "Nodes, relationships and properties",
  engine: "graph",
  controls: [{ k: "who", type: "select", label: "Ask about", opts: Object.entries(GR_PEOPLE).map(([id, n]) => [id, n]), def: "mei" }],
  run(p) {
    const g = grFilms(), who = p.who, name = GR_PEOPLE[who], steps = [];
    const v = (st) => ({ html: grFilmView(g, st) });
    steps.push({
      note: `Six people, stored as <b>nodes</b> with the label Person. Each node keeps its own properties, here a name and a birth year.`,
      view: v({ show: "people" }),
      log: [[`CREATE (:Person {name: 'Ines', born: 1988}), (:Person {name: 'Tomas', born: 1979}), …`, "6 nodes created", "ok"]],
      metrics: [["Nodes", 6]]
    });
    steps.push({
      note: `Four films join them, with the label Movie and their own properties (title, year). A node's label says what kind of thing it is.`,
      view: v({ show: "nodes" }),
      log: [[`CREATE (:Movie {title: 'Night Harbour', year: 2019}), …`, "4 nodes created", "ok"]],
      metrics: [["Nodes", 10]]
    });
    steps.push({
      note: `<b>Relationships</b> connect two nodes, always with a type and a direction: Person ACTED_IN Movie. A relationship can hold properties too: the role played.`,
      view: v({ show: "acted", label: Object.fromEntries(g.edges.map((e, i) => [i, e.props.role]).filter(([i]) => g.edges[i].type === "ACTED_IN" && g.edges[i].a === "ines")) }),
      log: [[`MATCH (p:Person {name: 'Ines'}), (m:Movie {title: 'Night Harbour'})
CREATE (p)-[:ACTED_IN {role: 'Captain'}]->(m)`, `${GR_ACTED.length} ACTED_IN relationships`, "ok"]],
      metrics: [["Relationships", GR_ACTED.length]]
    });
    steps.push({
      note: `A second type, DIRECTED (dashed). The same two nodes can be linked by several relationships of different types: Ravi acted in Night Harbour and directed it.`,
      view: v({}),
      metrics: [["Nodes", g.nodes.size], ["Relationships", g.edges.length]]
    });
    const mine = g.hop(who, null, "out"), films = [...new Set(mine.map((x) => x.to))];
    const lab = {}, ecls = {};
    mine.forEach(({ e }) => {
      const i = g.edges.indexOf(e);
      ecls[i] = "on";
      lab[i] = e.type === "ACTED_IN" ? e.props.role : "director";
    });
    const ncls = { [who]: "me" };
    films.forEach((f) => ncls[f] = "h1");
    steps.push({
      note: `Question: who has ${name} worked with? Start at the ${name} node and follow its own relationships: ${grPl(mine.length, "edge")} to ${films.map((f) => GR_FILMS[f][0]).join(", ")}. Nothing else in the graph is read.`,
      view: v({ node: ncls, edge: ecls, label: lab, dimRest: true }),
      log: [[`MATCH (me:Person {name: '${name}'})-[r]->(m:Movie)
RETURN type(r), r.role, m.title`, mine.map(({ e, to }) => `${e.type}  ${e.props.role || ""}  ${GR_FILMS[to][0]}`).join("\n")]],
      metrics: [["Edges read", mine.length]]
    });
    const back = [];
    films.forEach((f) => g.hop(f, null, "in").forEach((x) => {
      back.push(x);
    }));
    const co = [...new Set(back.map((x) => x.to).filter((x) => x !== who))];
    back.forEach(({ e }) => {
      const i = g.edges.indexOf(e);
      if (!ecls[i]) {
        ecls[i] = "path";
      }
    });
    co.forEach((c) => ncls[c] = "top");
    steps.push({
      note: `Then from each film, follow its relationships back to people: ${back.length} more edges. ${name} has worked with ${co.length ? co.map((c) => GR_PEOPLE[c]).join(", ") : "nobody yet"}. Two hops, and each hop read only the edges stored with the node it stood on.`,
      view: v({ node: ncls, edge: ecls, label: lab, dimRest: true }),
      kind: "ok",
      log: [[`MATCH (me:Person {name: '${name}'})-->(m:Movie)<--(other:Person)
WHERE other <> me
RETURN DISTINCT other.name`, co.map((c) => GR_PEOPLE[c]).join("\n")]],
      metrics: [["Edges read", mine.length + back.length], ["People found", co.length], ["Graph size", `${g.nodes.size} nodes, ${g.edges.length} relationships`]],
      deep: `In tables the same question joins people, acted_in, directed and movies, with a UNION for the two relationship types. On ten nodes both are instant. The graph's advantage is that relationships are stored data with a type, direction and properties, and the query has the same shape as the question.`
    });
    return { steps };
  },
  draw: grDraw
};
var GR_PATS = {
  acted: { cy: `MATCH (p:Person)-[:ACTED_IN]->(m:Movie)
RETURN p.name, m.title`, pat: { vars: { p: "Person", m: "Movie" }, edges: [["p", "ACTED_IN", "m"]] }, say: "every person who acted in a film", row: (r) => `${GR_PEOPLE[r.p]} → ${GR_FILMS[r.m][0]}` },
  costar: { cy: `MATCH (a:Person)-[:ACTED_IN]->(m:Movie)<-[:ACTED_IN]-(b:Person)
RETURN a.name, b.name, m.title`, pat: { vars: { a: "Person", m: "Movie", b: "Person" }, edges: [["a", "ACTED_IN", "m"], ["b", "ACTED_IN", "m"]] }, say: "two people who acted in the same film", row: (r) => `${GR_PEOPLE[r.a]} and ${GR_PEOPLE[r.b]} in ${GR_FILMS[r.m][0]}` },
  actdir: { cy: `MATCH (p:Person)-[:ACTED_IN]->(m:Movie)<-[:DIRECTED]-(p)
RETURN p.name, m.title`, pat: { vars: { p: "Person", m: "Movie" }, edges: [["p", "ACTED_IN", "m"], ["p", "DIRECTED", "m"]] }, say: "someone who acted in a film they directed", row: (r) => `${GR_PEOPLE[r.p]} in ${GR_FILMS[r.m][0]}` }
};
NQ_SIMS["gr-match"] = {
  title: "Draw the pattern, get the matches",
  engine: "graph",
  controls: [{ k: "pat", type: "seg", label: "Pattern", opts: [["acted", "acted in"], ["costar", "co-stars"], ["actdir", "acted and directed"]], def: "costar" }],
  run(p) {
    const g = grFilms(), P = GR_PATS[p.pat], res = g.match(P.pat), steps = [];
    steps.push({ note: `The pattern describes ${P.say}, drawn with arrows. The database finds every place in the graph where that shape fits.`, view: { html: grFilmView(g, {}) }, log: [[P.cy, ""]] });
    let rows = 0, read = 0;
    const found = [];
    res.starts.forEach((st) => {
      rows += st.rows.length;
      read += st.read;
      found.push(...st.rows);
      const ecls2 = {}, ncls = { [st.id]: "me" };
      st.rows.forEach((r) => r.$e.forEach((e) => {
        ecls2[g.edges.indexOf(e)] = "on";
        ncls[e.a] = ncls[e.a] || "h1";
        ncls[e.b] = ncls[e.b] || "h1";
      }));
      ncls[st.id] = "me";
      steps.push({
        note: `Start at ${GR_PEOPLE[st.id]}: follow ${grPl(st.read, "edge")}. ${st.rows.length ? `${grPl(st.rows.length, "match", "matches")}: ${st.rows.map(P.row).join("; ")}.` : "No match from here."}`,
        view: { html: grFilmView(g, { node: ncls, edge: ecls2, dimRest: true, below: grList("Matches so far", found.slice(-6).map((r) => ({ html: nqEsc(P.row(r)) }))) }) },
        kind: st.rows.length ? "ok" : "",
        metrics: [["Rows so far", rows], ["Edges read so far", read]]
      });
    });
    const ecls = {};
    res.rows.forEach((r) => r.$e.forEach((e) => ecls[g.edges.indexOf(e)] = "on"));
    const twice = p.pat === "costar";
    steps.push({
      note: `${grPl(res.rows.length, "row")} in all.${twice ? ` Each pair appears twice, once from each side (Ines and Tomas, Tomas and Ines): add WHERE a.name &lt; b.name to keep one of each, ${res.rows.length / 2} rows.` : ""} ${twice ? "The pattern never matched the same relationship twice in one row, which is why nobody is listed as their own co-star." : `Every start node was tried, and ${grPl(read, "edge")} were read to check them.`}`,
      view: { html: grFilmView(g, { edge: ecls, below: grList(`All ${res.rows.length} rows`, res.rows.map((r) => ({ html: nqEsc(P.row(r)) }))) }) },
      kind: "ok",
      log: [[P.cy, res.rows.map(P.row).join("\n")]],
      metrics: [["Rows", res.rows.length], ["Edges read", read], ["Start nodes tried", res.starts.length]],
      deep: "Cypher, and the ISO standard GQL based on it, use relationship uniqueness: within one match a relationship is used at most once, but a node may appear twice. That is why b is never the same person as a: reaching a again would need the same ACTED_IN relationship twice."
    });
    return { steps };
  },
  draw: grDraw
};
var GR_TPOS = { ana: [110, 230], ben: [290, 90], cy: [290, 370], dee: [490, 60], eli: [490, 230], fay: [490, 400], gus: [700, 110], hal: [700, 340], ivy: [890, 220], jo: [890, 410] };
var GR_TEDGES = [["ana", "ben"], ["ana", "cy"], ["ben", "dee"], ["ben", "eli"], ["cy", "eli"], ["cy", "fay"], ["dee", "eli"], ["eli", "fay"], ["dee", "gus"], ["eli", "gus"], ["eli", "hal"], ["fay", "hal"], ["gus", "hal"], ["gus", "ivy"], ["hal", "ivy"], ["hal", "jo"], ["ivy", "jo"]];
NQ_SIMS["gr-trails"] = {
  title: "Paths multiply, people run out",
  engine: "graph",
  controls: [{ k: "start", type: "select", label: "Start from", opts: Object.keys(GR_TPOS).map((x) => [x, x]), def: "ana" }, { k: "hops", type: "range", label: "Up to hops", min: 1, max: 6, def: 5 }],
  run(p) {
    const g = new NqGraph();
    Object.keys(GR_TPOS).forEach((x) => g.addNode(x, "Person"));
    GR_TEDGES.forEach(([a, b]) => g.addEdge(a, "FRIEND", b));
    const t = g.trails(p.start, "FRIEND", p.hops, "both"), steps = [], total = Object.keys(GR_TPOS).length - 1;
    const view = (h, ex) => {
      const reached = /* @__PURE__ */ new Set();
      t.per.slice(0, h).forEach((x) => x.ends.forEach((n) => reached.add(n)));
      const fresh = h ? new Set(t.per[h - 1].ends.filter((n) => !t.per.slice(0, h - 1).some((x) => x.ends.includes(n)))) : /* @__PURE__ */ new Set();
      const on = /* @__PURE__ */ new Set();
      if (ex) for (let i = 1; i < ex.length; i++) on.add([ex[i - 1], ex[i]].sort().join("|"));
      return { html: grScene({
        pos: GR_TPOS,
        nodes: Object.keys(GR_TPOS).map((id) => ({ id, cls: id === p.start ? "me" : fresh.has(id) ? "h1" : reached.has(id) ? "h2" : "" })),
        edges: GR_TEDGES.map(([a, b]) => ({ a, b, dir: false, cls: on.has([a, b].sort().join("|")) ? "path" : "" })),
        legend: [["l-me", "start"], ["l-h1", "new this hop"], ["l-h2", "reached before"], ["l-path", "one of the paths"]]
      }) };
    };
    steps.push({
      note: `${total + 1} people, ${GR_TEDGES.length} friendships. Ask for everyone within ${p.hops} hops of ${p.start}: <code>-[:FRIEND*1..${p.hops}]-</code>. The query returns <b>paths</b>, and that matters.`,
      view: view(0),
      log: [[`MATCH path = (me {name: '${p.start}'})-[:FRIEND*1..${p.hops}]-(other)
RETURN count(path), count(DISTINCT other)`, ""]]
    });
    let paths = 0;
    const seen = /* @__PURE__ */ new Set();
    t.per.forEach((h, i) => {
      paths += h.paths;
      h.ends.forEach((n) => seen.add(n));
      steps.push({
        note: `Hop ${i + 1}: ${grPl(h.paths, "path")} of length ${i + 1}, ending at ${grPl(h.ends.length, "person", "people")}. Distinct people reached so far: ${seen.size} of ${total}.${i > 0 && h.paths > t.per[i - 1].paths * 1.5 ? " Every path forks again at each friend, so the count multiplies." : ""}`,
        view: view(i + 1, h.first),
        kind: h.paths > 4 * total ? "stale" : "",
        metrics: [["Paths so far", paths.toLocaleString("en-US"), paths > 4 * total ? "bad" : ""], ["Distinct people", `${seen.size} of ${total}`]]
      });
    });
    steps.push({
      note: `${paths.toLocaleString("en-US")} paths, but only ${seen.size} distinct people. The database walked every path (no relationship twice in one path), so the work follows the path count. Return DISTINCT people, or ask for shortestPath, when you want people rather than routes.`,
      view: view(p.hops),
      kind: paths > 4 * total ? "stale" : "ok",
      log: [[`MATCH path = (me {name: '${p.start}'})-[:FRIEND*1..${p.hops}]-(other)
RETURN count(path), count(DISTINCT other)`, `${paths}, ${seen.size}`]],
      metrics: [["Paths", paths.toLocaleString("en-US"), paths > 4 * total ? "bad" : ""], ["Distinct people", seen.size], ["Edges read", t.read.toLocaleString("en-US")]],
      deep: "A path may visit a person twice as long as it uses different friendships (relationship uniqueness), so cycles in the graph produce many routes to the same people. Unbounded patterns such as -[:FRIEND*]- can run for a very long time on a real social graph: always set an upper bound."
    });
    return { steps };
  },
  draw: grDraw
};
var GR_TOWN = { home: [80, 235], bakery: [260, 90], park: [260, 380], school: [470, 60], bridge: [470, 235], market: [470, 410], library: [690, 110], station: [690, 330], clinic: [910, 210], harbour: [910, 420] };
var GR_ROADS = [
  ["home", "bakery", 4],
  ["home", "park", 3],
  ["home", "bridge", 15],
  ["bakery", "school", 5],
  ["bakery", "bridge", 6],
  ["park", "bridge", 5],
  ["park", "market", 4],
  ["school", "library", 6],
  ["bridge", "library", 9],
  ["bridge", "station", 12],
  ["market", "station", 3],
  ["library", "clinic", 5],
  ["station", "clinic", 4],
  ["station", "harbour", 4],
  ["market", "harbour", 14]
];
function grTown() {
  const g = new NqGraph();
  Object.keys(GR_TOWN).forEach((x) => g.addNode(x, "Place"));
  GR_ROADS.forEach(([a, b, m]) => g.addEdge(a, "ROAD", b, { minutes: m }));
  return g;
}
var grMins = (p) => p.slice(1).reduce((s, x, i) => s + GR_ROADS.find(([a, b]) => a === p[i] && b === x || b === p[i] && a === x)[2], 0);
NQ_SIMS["gr-path"] = {
  title: "Shortest path: fewest hops or fewest minutes",
  engine: "graph",
  controls: [{ k: "to", type: "seg", label: "From home to", opts: [["clinic", "clinic"], ["harbour", "harbour"], ["library", "library"]], def: "clinic" }, { k: "by", type: "seg", label: "Shortest by", opts: [["hops", "fewest roads"], ["minutes", "fewest minutes"]], def: "hops" }],
  run(p) {
    const g = grTown(), steps = [], to = p.to;
    const view = (o = {}) => {
      const on = /* @__PURE__ */ new Set();
      if (o.path) for (let i = 1; i < o.path.length; i++) on.add([o.path[i - 1], o.path[i]].sort().join("|"));
      return { html: grScene({
        pos: GR_TOWN,
        nodes: Object.keys(GR_TOWN).map((id) => ({ id, cls: "k-place " + (id === "home" ? "me" : id === to ? "goal " : "") + (o.node && o.node[id] || ""), badge: o.badge && o.badge[id] != null ? o.badge[id] : null })),
        edges: GR_ROADS.map(([a, b, m]) => ({ a, b, dir: false, t: m + " min", cls: on.has([a, b].sort().join("|")) ? "path" : o.edge && o.edge[[a, b].sort().join("|")] || "" })),
        legend: [["l-me", "home"], ["l-h1", "reached"], ["l-front", "just reached"], ["l-path", "route found"]]
      }) };
    };
    steps.push({ note: `Ten places and ${GR_ROADS.length} roads, each with the minutes it takes. Find the shortest way from home to the ${to}. "Shortest" can mean fewest roads or fewest minutes.`, view: view() });
    let route;
    if (p.by === "hops") {
      const r = g.bfs("home", "ROAD", 9, "both"), node = {}, badge = { home: 0 };
      for (let h = 1; h < r.layers.length; h++) {
        r.layers[h - 1].forEach((x) => node[x] = "h1");
        r.layers[h].forEach((x) => {
          node[x] = "front";
          badge[x] = h;
        });
        const edge = {};
        r.layers[h].forEach((x) => edge[[x, r.parent.get(x)].sort().join("|")] = "on");
        const hit = r.layers[h].includes(to);
        steps.push({ note: `Breadth-first, ring ${h}: every place one more road away. New: ${r.layers[h].join(", ")}.${hit ? ` The ${to} is in this ring, so ${h} roads is the fewest possible.` : ""}`, view: view({ node: Object.assign({}, node), badge: Object.assign({}, badge), edge }), metrics: [["Ring", h], ["Places reached", Object.keys(badge).length]] });
        if (hit) break;
      }
      route = g.path("home", to, "ROAD", "both");
    } else {
      const r = g.dijkstra("home", "minutes", "ROAD"), node = {}, badge = {};
      for (const s of r.order) {
        node[s.n] = "h1";
        s.relaxed.forEach((x) => {
          if (node[x] !== "h1") node[x] = "front";
        });
        [...r.order.slice(0, r.order.indexOf(s) + 1)].forEach((x) => badge[x.n] = x.d);
        const edge = {};
        if (s.n !== "home") edge[[s.n, r.parent.get(s.n)].sort().join("|")] = "on";
        steps.push({
          note: s.n === "home" ? "Dijkstra: home is 0 minutes away. Look at its roads and note how long each neighbour takes to reach." : `The closest place not yet settled is the ${s.n}, ${s.d} minutes away: nothing can beat that now. Check its roads for quicker ways to its neighbours.${s.n === to ? " That is the goal." : ""}`,
          view: view({ node: Object.assign({}, node), badge: Object.assign({}, badge), edge }),
          metrics: [["Settled", `${r.order.indexOf(s) + 1} of 10`], ["Minutes to here", s.d]]
        });
        if (s.n === to) break;
      }
      route = r.path(to);
    }
    const bh = g.path("home", to, "ROAD", "both"), bm = g.dijkstra("home", "minutes", "ROAD").path(to);
    steps.push({
      note: `Route: ${route.join(" → ")}: ${grPl(route.length - 1, "road")}, ${grMins(route)} minutes. ${p.by === "hops" ? grMins(bm) < grMins(route) ? `Fewest roads is not fastest: ${bm.join(" → ")} takes ${grMins(bm)} minutes over ${bm.length - 1} roads.` : "Here the fewest roads is also the fastest." : bh.length < route.length ? `It uses more roads than the ${bh.length - 1}-road route (${bh.join(" → ")}, ${grMins(bh)} minutes), but it is quicker.` : "Here the fastest route also has the fewest roads."}`,
      view: view({ path: route }),
      kind: "ok",
      log: [[p.by === "hops" ? `MATCH p = shortestPath((:Place {name: 'home'})-[:ROAD*]-(:Place {name: '${to}'}))
RETURN [n IN nodes(p) | n.name], length(p)` : `// weighted: a library procedure, for example Neo4j GDS
CALL gds.shortestPath.dijkstra.stream('town', {sourceNode: home, targetNode: ${to}, relationshipWeightProperty: 'minutes'})`, route.join(" → ")]],
      metrics: [["Fewest roads", `${bh.length - 1} roads, ${grMins(bh)} min`], ["Fewest minutes", `${bm.length - 1} roads, ${grMins(bm)} min`, "ok"]],
      deep: "Cypher's shortestPath counts relationships only. Weighted shortest paths (minutes, cost, distance) need Dijkstra or A*, which graph databases provide as library procedures rather than in the core pattern language."
    });
    return { steps };
  },
  draw: grDraw
};
var GR_BUY = { ana: ["tent", "stove", "bottle"], ben: ["tent", "stove", "lamp", "bottle"], cy: ["tent", "boots", "bottle"], dee: ["stove", "lamp", "mug", "bottle"], eli: ["boots", "map", "bottle"], fay: ["tent", "map", "mug", "bottle"], gus: ["boots", "map", "bottle"] };
var GR_PROD = ["tent", "stove", "lamp", "boots", "map", "mug", "bottle"];
var GR_SPOS = Object.assign({}, ...Object.keys(GR_BUY).map((c, i) => ({ [c]: [90 + i * 137, 70] })), ...GR_PROD.map((x, i) => ({ [x]: [90 + i * 137, 400] })));
NQ_SIMS["gr-recommend"] = {
  title: '"People who bought this also bought"',
  engine: "graph",
  controls: [{ k: "who", type: "select", label: "Recommend for", opts: Object.keys(GR_BUY).map((x) => [x, x]), def: "ana" }, { k: "rank", type: "seg", label: "Score each path", opts: [["count", "count every path"], ["weight", "÷ buyers of the shared item"]], def: "count" }],
  run(p) {
    const g = new NqGraph();
    Object.keys(GR_BUY).forEach((c) => g.addNode(c, "Customer"));
    GR_PROD.forEach((x) => g.addNode(x, "Product"));
    Object.entries(GR_BUY).forEach(([c, xs]) => xs.forEach((x) => g.addEdge(c, "BOUGHT", x)));
    const me = p.who, mine = g.nbrs(me, "BOUGHT", "out"), steps = [], buyers = (x) => g.nbrs(x, "BOUGHT", "in").length;
    const E = (o = {}) => g.edges.map((e) => ({ a: e.a, b: e.b, cls: o[e.a + ">" + e.b] || "" }));
    const draw = (n, e, below) => ({ html: grScene({ pos: GR_SPOS, nodes: [...Object.keys(GR_BUY).map((id) => ({ id, cls: "k-person " + (n[id] || "dim") })), ...GR_PROD.map((id) => ({ id, cls: "k-prod " + (n[id] || "dim"), badge: id === "bottle" ? `${buyers(id)} buyers` : null }))], edges: E(e), below }) });
    steps.push({ note: `${Object.keys(GR_BUY).length} customers and the products they BOUGHT. Recommend something for ${me}.`, view: draw(Object.fromEntries([...Object.keys(GR_BUY), ...GR_PROD].map((x) => [x, x === me ? "me" : ""])), {}) });
    const n1 = { [me]: "me" }, e1 = {};
    mine.forEach((x) => {
      n1[x] = "h1";
      e1[me + ">" + x] = "on";
    });
    steps.push({ note: `Hop 1: what ${me} bought: ${mine.join(", ")}.`, view: draw(n1, e1), metrics: [["Edges read", mine.length]] });
    const paths = [];
    mine.forEach((x) => g.nbrs(x, "BOUGHT", "in").filter((c) => c !== me).forEach((c) => paths.push({ x, c })));
    const others = [...new Set(paths.map((q) => q.c))], n2 = Object.assign({}, n1), e2 = Object.assign({}, e1);
    paths.forEach((q) => {
      n2[q.c] = "h2";
      e2[q.c + ">" + q.x] = "on";
    });
    steps.push({ note: `Hop 2: everyone else who bought one of those: ${others.join(", ")}. ${me} shares the bottle with ${paths.filter((q) => q.x === "bottle").length} of them, because nearly everybody buys a bottle.`, view: draw(n2, e2), metrics: [["Edges read", mine.length + paths.length]] });
    const sc = /* @__PURE__ */ new Map(), via = /* @__PURE__ */ new Map();
    let read = mine.length + paths.length;
    paths.forEach((q) => g.nbrs(q.c, "BOUGHT", "out").forEach((y) => {
      read++;
      if (mine.includes(y)) return;
      const w = p.rank === "count" ? 1 : 1 / buyers(q.x);
      sc.set(y, (sc.get(y) || 0) + w);
      via.set(y, (via.get(y) || 0) + 1);
    }));
    const rank = [...sc.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    const n3 = Object.assign({}, n2), e3 = Object.assign({}, e2);
    rank.forEach(([y], i) => n3[y] = i === 0 ? "top" : "h3");
    paths.forEach((q) => g.nbrs(q.c, "BOUGHT", "out").forEach((y) => {
      if (!mine.includes(y)) e3[q.c + ">" + y] = rank[0] && y === rank[0][0] ? "path" : "on";
    }));
    const fmt = (v) => p.rank === "count" ? String(v) : v.toFixed(2);
    steps.push({
      note: `Hop 3: what those customers bought that ${me} hasn't. Each path customer → product → customer → product is one vote${p.rank === "weight" ? ", worth 1 ÷ (buyers of the product in the middle), so a path through the bottle counts for little" : ""}. Top pick: <b>${rank[0][0]}</b>${rank[1] && Math.abs(rank[1][1] - rank[0][1]) < 1e-9 ? `, tied with ${rank[1][0]} (ties go alphabetically)` : ""}.`,
      view: draw(n3, e3, grList("Recommendations", rank.map(([y, s], i) => ({ cls: i === 0 ? "top" : "", k: "rec-" + y, html: `<b>${y}</b><em>${fmt(s)}</em><small>${grPl(via.get(y), "path")}</small>` })))),
      kind: "ok",
      log: [[`MATCH (me:Customer {name: '${me}'})-[:BOUGHT]->(x)<-[:BOUGHT]-(other)-[:BOUGHT]->(rec)
WHERE NOT (me)-[:BOUGHT]->(rec)
${p.rank === "count" ? "RETURN rec.name, count(*) AS score" : "WITH rec, x, COUNT { (x)<-[:BOUGHT]-() } AS buyers\nRETURN rec.name, sum(1.0 / buyers) AS score"}
ORDER BY score DESC`, rank.map(([y, s]) => `${y}  ${fmt(s)}`).join("\n")]],
      metrics: [["Top pick", rank[0][0], "ok"], ["Paths counted", paths.reduce((s, q) => s + g.nbrs(q.c, "BOUGHT", "out").filter((y) => !mine.includes(y)).length, 0)], ["Edges read", read]],
      deep: "Counting raw paths lets popular items (here the bottle) connect everyone to everything. Dividing by how popular the shared item is, as in resource allocation or inverse-frequency weighting, makes rarer shared tastes count for more."
    });
    return { steps };
  },
  draw: grDraw
};
var GR_ACCTS = ["101", "102", "103", "104", "105", "106", "107", "108", "109", "110"];
var GR_IDS = { "device D1": ["device", ["101", "102", "103"]], "card C1": ["card", ["103", "104"]], "phone P1": ["phone", ["106", "107"]], "address A1": ["address", ["107", "108"]], "device D2": ["device", ["108", "109"]], "card C2": ["card", ["105", "110"]] };
var GR_APOS = Object.assign(
  {},
  ...["101", "102", "103", "104", "106", "107", "108", "109", "105", "110"].map((a, i) => ({ [a]: [60 + i * 98, 70] })),
  { "device D1": [158, 400], "card C1": [305, 300], "phone P1": [452, 300], "address A1": [550, 410], "device D2": [648, 300], "card C2": [893, 360] }
);
NQ_SIMS["gr-fraud"] = {
  title: "Fraud rings hide in shared details",
  engine: "graph",
  controls: [{ k: "link", type: "seg", label: "Link accounts by", opts: [["device", "device"], ["device_card", "device or card"], ["all", "device, card, phone or address"]], def: "all" }, { k: "min", type: "range", label: "Flag groups of at least", min: 2, max: 4, def: 3 }],
  run(p) {
    const types = { device: ["device"], device_card: ["device", "card"], all: ["device", "card", "phone", "address"] }[p.link];
    const g = new NqGraph();
    GR_ACCTS.forEach((a) => g.addNode(a, "Account"));
    const ids = Object.entries(GR_IDS).filter(([, [t]]) => types.includes(t));
    ids.forEach(([id, [t, as]]) => {
      g.addNode(id, t);
      as.forEach((a) => g.addEdge(a, "USES", id));
    });
    const comps = g.components().map((c) => ({ all: c, accts: c.filter((x) => GR_ACCTS.includes(x)).sort() })).filter((c) => c.accts.length).sort((a, b) => b.accts.length - a.accts.length || (a.accts[0] < b.accts[0] ? -1 : 1));
    const steps = [], groupOf = {};
    const draw = (o = {}) => ({ html: grScene({
      pos: GR_APOS,
      nodes: [...GR_ACCTS.map((id) => ({ id, t: id, cls: "k-acct " + (o.n && o.n[id] || "") })), ...ids.map(([id]) => ({ id, cls: "k-id " + (o.n && o.n[id] || "") }))],
      edges: g.edges.map((e2) => ({ a: e2.a, b: e2.b, cls: o.e && o.e[e2.b] || "" })),
      legend: [["l-acct", "account"], ["l-id", "shared detail"], ["l-flag", "possible ring"]],
      below: o.below
    }) });
    steps.push({ note: `Ten new accounts. On their own each looks fine. Link each account to the ${types.length > 1 ? types.slice(0, -1).join(", ") + " and " + types[types.length - 1] : types[0]} details it used (details used by only one account link nobody, so they aren't drawn).`, view: draw(), metrics: [["Accounts", 10], ["Shared details", ids.length]] });
    const n = {}, e = {};
    let flagged = 0;
    comps.filter((c) => c.accts.length > 1).forEach((c, i) => {
      const gi = "g" + i % 4, ring = c.accts.length >= p.min;
      if (ring) flagged++;
      c.all.forEach((x) => {
        n[x] = gi + (ring ? " flag" : "");
        e[x] = gi;
        groupOf[x] = i;
      });
      steps.push({
        note: `Start at account ${c.accts[0]} and follow every shared detail, then every account using it, until nothing new turns up: ${c.accts.map((a) => "acct " + a).join(", ")} through ${c.all.filter((x) => !GR_ACCTS.includes(x)).join(", ")}. ${ring ? `${c.accts.length} accounts: flag as a possible ring.` : `${c.accts.length} accounts: below the threshold of ${p.min}, maybe a family.`}`,
        view: draw({ n: Object.assign({}, n), e: Object.assign({}, e) }),
        kind: ring ? "fail" : "",
        metrics: [["Group size", c.accts.length], ["Rings flagged", flagged, flagged ? "bad" : ""]]
      });
    });
    const single = comps.filter((c) => c.accts.length === 1).map((c) => c.accts[0]);
    steps.push({
      note: `${grPl(flagged, "ring")} flagged. ${single.length ? `${grPl(single.length, "account")} share${single.length === 1 ? "s" : ""} nothing with anyone (${single.join(", ")}). ` : "Every account shares something with another. "}${p.link !== "all" ? "Link by more kinds of detail and separate pieces can join into one ring." : "Linking by every detail joined pieces that no single detail connects: 106 and 109 share nothing directly."}`,
      view: draw({ n, e, below: grList("Groups", comps.filter((c) => c.accts.length > 1).map((c) => ({ cls: c.accts.length >= p.min ? "bad" : "", html: `${c.accts.map((a) => "acct " + a).join(", ")}<small>${c.accts.length >= p.min ? "ring" : "ok"}</small>` }))) }),
      kind: flagged ? "fail" : "ok",
      log: [[`MATCH (a:Account)-[:USES]->(d)<-[:USES]-(b:Account)
// then group connected accounts, for example with GDS weakly connected components
CALL gds.wcc.stream('accounts') YIELD nodeId, componentId`, `${comps.filter((c) => c.accts.length > 1).length} groups of 2+, ${flagged} of ${p.min}+`]],
      metrics: [["Rings flagged", flagged, flagged ? "bad" : "ok"], ["Largest group", comps[0].accts.length], ["Accounts alone", single.length]],
      deep: "This is connected components: a breadth-first walk that ignores direction. Banks run it over millions of accounts; the hard part is choosing which shared details count, since a shared office address or a public Wi-Fi device can link innocent people."
    });
    return { steps };
  },
  draw: grDraw
};
var GR_FANS = 1e4;
var GR_SN_POS = { you: [110, 235], ana: [270, 80], ben: [310, 185], cy: [270, 390], dee: [160, 420], eli: [160, 60], fay: [450, 50], gus: [470, 150], hal: [470, 320], ivy: [450, 420], jo: [330, 440], kai: [330, 30], star: [700, 260] };
var GR_SN_FRIEND = [["you", "ana"], ["you", "ben"], ["you", "cy"], ["you", "dee"], ["you", "eli"], ["ana", "fay"], ["ana", "kai"], ["ben", "gus"], ["ben", "hal"], ["cy", "ivy"], ["cy", "jo"], ["dee", "jo"], ["eli", "kai"]];
NQ_SIMS["gr-supernode"] = {
  title: "One celebrity can swamp a query",
  engine: "graph",
  controls: [{ k: "rule", type: "seg", label: "Traverse", opts: [["any", "every relationship"], ["friend", "FRIEND only"], ["cap", "skip nodes over 1,000 links"]], def: "any" }],
  run(p) {
    const g = new NqGraph();
    Object.keys(GR_SN_POS).forEach((x) => g.addNode(x, x === "star" ? "Celebrity" : "Person"));
    GR_SN_FRIEND.forEach(([a, b]) => g.addEdge(a, "FRIEND", b));
    for (let i = 0; i < GR_FANS; i++) {
      g.addNode("fan" + i, "Person");
      g.addEdge("fan" + i, "FOLLOWS", "star");
    }
    g.addEdge("you", "FOLLOWS", "star");
    g.addEdge("ben", "FOLLOWS", "star");
    const type = p.rule === "friend" ? "FRIEND" : null, steps = [];
    const dist = /* @__PURE__ */ new Map([["you", 0]]), layers = [["you"]];
    let read = 0;
    const skipped = [], reads = [];
    for (let h = 0; h < 2; h++) {
      const next = [];
      let r = 0;
      for (const n of layers[h]) {
        if (p.rule === "cap" && g.degree(n) > 1e3) {
          skipped.push(n);
          continue;
        }
        for (const { to } of g.hop(n, type, "both")) {
          r++;
          if (!dist.has(to)) {
            dist.set(to, h + 1);
            next.push(to);
          }
        }
      }
      read += r;
      reads.push(r);
      layers.push(next);
    }
    const fans = [...dist.keys()].filter((x) => x.startsWith("fan")).length;
    const fan = (lit) => {
      let s = "";
      for (let i = 0; i < 60; i++) {
        const a = -1.1 + i * 2.2 / 59, r = 190 + i % 3 * 20;
        const x = GR_F(700 + Math.cos(a) * r), y = GR_F(260 + Math.sin(a) * r);
        s = `<line class="gr-fanl${lit ? " on" : ""}" x1="${x}" y1="${y}" x2="700" y2="260"/>` + s + `<circle class="gr-fan${lit ? " on" : ""}" cx="${x}" cy="${y}" r="5"/>`;
      }
      return s + `<text class="gr-cap" x="990" y="22" text-anchor="end">60 of ${GR_FANS.toLocaleString("en-US")} followers drawn</text>`;
    };
    const draw = (h, o = {}) => {
      const lay = /* @__PURE__ */ new Map();
      layers.slice(0, h + 1).forEach((L, i) => L.forEach((x) => lay.set(x, i)));
      const cls = (id) => id === "you" ? "me" : lay.has(id) ? "h" + lay.get(id) : "";
      return { html: grScene({
        pos: GR_SN_POS,
        nodes: Object.keys(GR_SN_POS).map((id) => ({ id, cls: (id === "star" ? "k-star " : "") + cls(id) + (id === "star" && skipped.includes("star") && h === 2 ? " capped" : ""), badge: id === "star" ? `${g.degree("star").toLocaleString("en-US")} links` : null })),
        edges: [...GR_SN_FRIEND.map(([a, b]) => ({ a, b, dir: false, cls: lay.has(a) && lay.has(b) && Math.abs(lay.get(a) - lay.get(b)) === 1 ? "on" : "" })), { a: "you", b: "star", cls: "t-FOLLOWS" + (lay.get("star") === 1 ? " on" : "") }, { a: "ben", b: "star", cls: "t-FOLLOWS" }],
        svg: fan(o.fans),
        legend: [["l-me", "you"], ["l-h1", "1 hop"], ["l-h2", "2 hops"], ["l-follows", "FOLLOWS"]]
      }) };
    };
    steps.push({ note: `You, your friends, their friends, and one celebrity you follow. The celebrity has ${GR_FANS.toLocaleString("en-US")} followers: a <b>supernode</b>. Query: everyone within 2 hops, for "people you may know".`, view: draw(0), log: [[p.rule === "friend" ? `MATCH (you:Person {name: 'you'})-[:FRIEND*1..2]-(p)
RETURN count(DISTINCT p)` : `MATCH (you:Person {name: 'you'})-[*1..2]-(p)
${p.rule === "cap" ? "// skip any node with more than 1,000 relationships\n" : ""}RETURN count(DISTINCT p)`, ""]] });
    steps.push({ note: `Hop 1 reads your ${reads[0]} relationships: ${layers[1].filter((x) => x !== "star").join(", ")}${layers[1].includes("star") ? " and the celebrity" : ""}.`, view: draw(1), metrics: [["Edges read", reads[0]], ["Reached", layers[1].length]] });
    const blew = layers[1].includes("star") && !skipped.includes("star");
    steps.push({
      note: blew ? `Hop 2 expands every node reached, the celebrity included: ${reads[1].toLocaleString("en-US")} edges read, reaching ${fans.toLocaleString("en-US")} strangers who merely follow the same person.` : skipped.includes("star") ? `Hop 2 expands your friends but skips the celebrity, whose ${g.degree("star").toLocaleString("en-US")} links are over the cap: ${reads[1]} edges read.` : `Hop 2 follows only FRIEND relationships, so the celebrity is never reached: ${reads[1]} edges read.`,
      view: draw(2, { fans: blew }),
      kind: blew ? "fail" : "ok",
      metrics: [["Edges read (hop 2)", reads[1].toLocaleString("en-US"), blew ? "bad" : "ok"], ["People reached", (dist.size - 1).toLocaleString("en-US")]]
    });
    const fr = g.bfs("you", "FRIEND", 2, "both");
    const frRead = fr.layers.slice(0, 2).reduce((s, L) => s + L.reduce((t, x) => t + g.nbrs(x, "FRIEND", "both").length, 0), 0);
    const real = [...dist.keys()].filter((x) => x !== "you" && x !== "star" && !x.startsWith("fan")).length;
    steps.push({
      note: `${blew ? `${(dist.size - 1).toLocaleString("en-US")} "people you may know", of whom ${real} are your actual friends and their friends. The same question over FRIEND relationships reads ${frRead} edges; one supernode made it ${read.toLocaleString("en-US")}.` : `${real} people found, all real friends or friends of friends${dist.has("star") ? ", plus the celebrity (reached, but not expanded)" : ""}, with ${read} edges read in total.`}`,
      view: draw(2, { fans: blew }),
      kind: blew ? "fail" : "ok",
      metrics: [["Edges read", read.toLocaleString("en-US"), blew ? "bad" : "ok"], ["People found", (dist.size - 1).toLocaleString("en-US")], ["Friends and friends of friends", real]],
      deep: "Fixes in real systems: give relationships specific types and traverse only the type you mean; check a node's degree before expanding it; or model fans differently (for example a counter on the celebrity plus FOLLOWS edges read only when needed)."
    });
    return { steps };
  },
  draw: grDraw
};
var GR_WEB = { home: [110, 220], about: [110, 420], blog: [340, 90], post1: [560, 40], post2: [560, 200], shop: [340, 330], help: [560, 400] };
var GR_WEB_LINKS = [["home", "about"], ["home", "blog"], ["home", "shop"], ["about", "home"], ["blog", "post1"], ["blog", "post2"], ["blog", "home"], ["post1", "post2"], ["post1", "shop"], ["post2", "blog"], ["shop", "help"], ["shop", "home"], ["help", "home"]];
var GR_FARM = { promo: [800, 230], s1: [920, 70], s2: [960, 180], s3: [960, 290], s4: [920, 400], s5: [740, 420] };
NQ_SIMS["gr-pagerank"] = {
  title: "PageRank: important pages get links from important pages",
  engine: "graph",
  controls: [{ k: "d", type: "seg", label: "Damping", opts: [["0.85", "0.85"], ["0.5", "0.5"]], def: "0.85" }, { k: "farm", type: "seg", label: "Link farm", opts: [["off", "off"], ["on", "on"]], def: "off" }],
  run(p) {
    const d = +p.d, g = new NqGraph(), pos = p.farm === "on" ? Object.assign({}, GR_WEB, GR_FARM) : Object.fromEntries(Object.entries(GR_WEB).map(([k, [x, y]]) => [k, [x + 170, y]]));
    Object.keys(pos).forEach((x) => g.addNode(x, "Page"));
    GR_WEB_LINKS.forEach(([a, b]) => g.addEdge(a, "LINKS", b));
    if (p.farm === "on") ["s1", "s2", "s3", "s4", "s5"].forEach((s) => {
      g.addEdge(s, "LINKS", "promo");
      g.addEdge("promo", "LINKS", s);
    });
    const hist = g.pagerank(d, 40, "LINKS"), N = g.nodes.size, steps = [];
    const view = (it, o = {}) => {
      const r = hist[it], best = [...r.entries()].sort((a, b) => b[1] - a[1])[0][0];
      return { html: grScene({
        pos,
        nodes: Object.keys(pos).map((id) => ({ id, cls: "k-page" + (id === best ? " top" : "") + (GR_FARM[id] ? " farm" : ""), s: Math.sqrt(r.get(id) * N), badge: (100 * r.get(id)).toFixed(1) + "%" })),
        edges: g.edges.map((e) => ({ a: e.a, b: e.b, cls: GR_FARM[e.a] || GR_FARM[e.b] ? "farm" : "" })),
        below: o.below
      }) };
    };
    const top = (it) => [...hist[it].entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    steps.push({ note: `${N} pages and their links. Start by giving every page the same share of importance: 1/${N} = ${(100 / N).toFixed(1)}% each.`, view: view(0), metrics: [["Pages", N], ["Links", g.edges.length]] });
    const delta = (it) => Math.max(...[...hist[it].keys()].map((k) => Math.abs(hist[it].get(k) - hist[it - 1].get(k))));
    [1, 2, 3, 5, 10, 40].forEach((it) => steps.push({
      note: it === 1 ? `Round 1: each page hands ${Math.round(d * 100)}% of its share out equally along its links; the other ${Math.round((1 - d) * 100)}% is spread over all pages (a reader who jumps to a random page). Pages with many incoming links grow.` : it === 40 ? `After 40 rounds the shares have stopped moving. Most important: <b>${top(it)[0][0]}</b>, then ${top(it)[1][0]} and ${top(it)[2][0]}.` : delta(it) < 5e-5 ? `Round ${it}: the shares have almost stopped moving (the biggest change is under 0.01 points).` : `Round ${it}: shares keep flowing along links. The biggest change this round was ${(100 * delta(it)).toFixed(2)} points.`,
      view: view(it, it === 40 ? { below: grList("Ranking", top(it).slice(0, 5).map(([k, v], i) => ({ cls: i === 0 ? "top" : "", k: "pr-" + k, html: `<b>${k}</b><em>${(100 * v).toFixed(1)}%</em>` }))) } : {}),
      kind: it === 40 ? "ok" : "",
      metrics: [["Round", it], ["Leader", `${top(it)[0][0]} ${(100 * top(it)[0][1]).toFixed(1)}%`], ["Biggest change", (100 * delta(it)).toFixed(3) + " pts"]]
    }));
    const pr = hist[40];
    steps.push({
      note: p.farm === "on" ? `The link farm: five junk pages link to promo and promo links back, so importance circles inside the farm. promo ends at ${(100 * pr.get("promo")).toFixed(1)}% with no link from a real page${pr.get("promo") > pr.get("shop") ? ", ahead of the shop" : ""}. Search engines add defences on top of PageRank for this.` : `Damping ${d}: ${d === 0.5 ? "half of every share is spread evenly, so the ranking flattens: the gap between first and last is smaller." : "the usual setting. Shares follow links strongly, so well-linked pages stand out."} Gap between first and last: ${(100 * (top(40)[0][1] - top(40)[N - 1][1])).toFixed(1)} points.`,
      view: view(40),
      kind: p.farm === "on" && pr.get("promo") > pr.get("shop") ? "fail" : "ok",
      log: [[`CALL gds.pageRank.stream('web', {dampingFactor: ${d}, maxIterations: 40})
YIELD nodeId, score`, top(40).slice(0, 4).map(([k, v]) => `${k}  ${v.toFixed(4)}`).join("\n")]],
      metrics: [["Leader", top(40)[0][0], "ok"], ["Sum of all shares", [...pr.values()].reduce((s, x) => s + x, 0).toFixed(4)], ...p.farm === "on" ? [["promo", (100 * pr.get("promo")).toFixed(1) + "%", "bad"]] : []],
      deep: "This is the power iteration from the original PageRank paper by Brin and Page, checked against NetworkX's pagerank. Graph analytics libraries (Neo4j GDS, Spark GraphFrames, NetworkX) run it over millions of nodes; it is batch analytics, not a per-request query."
    });
    return { steps };
  },
  draw: grDraw
};
var GR_CITY = { north: ["ana", "ben", "cy", "dee", "eli", "fay", "gus", "hal"], south: ["ivy", "jo", "kai", "lea", "max", "ned", "ola", "pia"] };
var GR_SHPOS = { ana: [70, 90], ben: [220, 50], cy: [370, 100], dee: [120, 240], eli: [290, 220], fay: [420, 280], gus: [90, 400], hal: [260, 410], ivy: [600, 70], jo: [760, 50], kai: [920, 110], lea: [580, 230], max: [740, 210], ned: [900, 280], ola: [620, 410], pia: [800, 400] };
var GR_SHE = [
  ["ana", "ben"],
  ["ana", "dee"],
  ["ben", "cy"],
  ["ben", "eli"],
  ["cy", "eli"],
  ["cy", "fay"],
  ["dee", "eli"],
  ["dee", "gus"],
  ["eli", "hal"],
  ["fay", "hal"],
  ["gus", "hal"],
  ["ivy", "jo"],
  ["ivy", "lea"],
  ["jo", "kai"],
  ["jo", "max"],
  ["kai", "ned"],
  ["lea", "max"],
  ["lea", "ola"],
  ["max", "ned"],
  ["max", "pia"],
  ["ned", "pia"],
  ["ola", "pia"],
  ["cy", "ivy"],
  ["fay", "lea"],
  ["hal", "ola"]
];
NQ_SIMS["gr-shard"] = {
  title: "Splitting a graph over two machines",
  engine: "graph",
  controls: [{ k: "split", type: "seg", label: "Place people by", opts: [["hash", "hash of the name"], ["city", "city"]], def: "hash" }, { k: "who", type: "select", label: "Friends of friends of", opts: Object.keys(GR_SHPOS).map((x) => [x, x]), def: "eli" }],
  run(p) {
    const g = new NqGraph();
    Object.keys(GR_SHPOS).forEach((x) => g.addNode(x, "Person"));
    GR_SHE.forEach(([a, b]) => g.addEdge(a, "FRIEND", b));
    const mach = {};
    Object.keys(GR_SHPOS).forEach((x) => mach[x] = p.split === "city" ? GR_CITY.north.includes(x) ? 0 : 1 : nqMurmur3(x) < 0n ? 0 : 1);
    const cut = GR_SHE.filter(([a, b]) => mach[a] !== mach[b]), steps = [];
    const under = `<rect class="gr-m0" x="4" y="4" width="492" height="462" rx="12"/><rect class="gr-m1" x="504" y="4" width="492" height="462" rx="12"/><text class="gr-cap" x="16" y="458">north</text><text class="gr-cap" x="984" y="458" text-anchor="end">south</text>`;
    const draw = (o = {}) => ({ html: grScene({
      pos: GR_SHPOS,
      under,
      nodes: Object.keys(GR_SHPOS).map((id) => ({ id, cls: (o.m ? "m" + mach[id] + " " : "") + (o.n && o.n[id] || "") })),
      edges: GR_SHE.map(([a, b]) => ({ a, b, dir: false, cls: (o.cut && mach[a] !== mach[b] ? "cut " : "") + (o.e && o.e[[a, b].sort().join("|")] || "") })),
      legend: o.m ? [["l-m0", "machine 1"], ["l-m1", "machine 2"], ["l-cut", "friendship across machines"]] : null
    }) });
    steps.push({ note: `${Object.keys(GR_SHPOS).length} people in two cities. Most friendships stay inside a city; ${GR_SHE.filter(([a, b]) => GR_CITY.north.includes(a) !== GR_CITY.north.includes(b)).length} cross between them. The graph is too big for one machine (pretend), so split it over two.`, view: draw() });
    steps.push({
      note: p.split === "hash" ? `Place each person by the Murmur3 token of their name, as a two-node Cassandra ring would: negative tokens on machine 1, the rest on machine 2. That gives ${Object.values(mach).filter((x) => x === 0).length} and ${Object.values(mach).filter((x) => x === 1).length} people, and neighbours land wherever their hash says.` : "Place each person by city: the north on machine 1, the south on machine 2. Friends mostly end up together.",
      view: draw({ m: true }),
      metrics: [["Machine 1", `${Object.values(mach).filter((x) => x === 0).length} people`], ["Machine 2", `${Object.values(mach).filter((x) => x === 1).length} people`]]
    });
    steps.push({ note: `${cut.length} of ${GR_SHE.length} friendships now join people on different machines (red). Every time a query walks one, it waits for a network round trip.`, view: draw({ m: true, cut: true }), kind: cut.length > 6 ? "stale" : "ok", metrics: [["Cut friendships", `${cut.length} of ${GR_SHE.length}`, cut.length > 6 ? "bad" : "ok"]] });
    const r = g.bfs(p.who, "FRIEND", 2, "both");
    let cross = 0, hops = 0;
    const e = {}, n = { [p.who]: "me" };
    r.layers.slice(0, 2).forEach((L) => L.forEach((x) => g.nbrs(x, "FRIEND", "both").forEach((y) => {
      hops++;
      const k = [x, y].sort().join("|");
      if (mach[x] !== mach[y]) {
        cross++;
        e[k] = "cut on";
      } else if (!e[k]) e[k] = "on";
    })));
    r.layers[1].forEach((x) => n[x] = n[x] || "h1");
    (r.layers[2] || []).forEach((x) => n[x] = "h2");
    let all = 0, allX = 0;
    Object.keys(GR_SHPOS).forEach((s) => {
      const b = g.bfs(s, "FRIEND", 2, "both");
      b.layers.slice(0, 2).forEach((L) => L.forEach((x) => g.nbrs(x, "FRIEND", "both").forEach((y) => {
        all++;
        if (mach[x] !== mach[y]) allX++;
      })));
    });
    steps.push({
      note: `Friends of friends of ${p.who}: ${grPl(hops, "edge")} walked, ${cross} of them across machines. Over every person's friends-of-friends query, ${allX} of ${all} edge walks (${Math.round(100 * allX / all)}%) cross the network.`,
      view: draw({ m: true, cut: true, e, n }),
      kind: allX / all > 0.2 ? "stale" : "ok",
      metrics: [["Cross-machine hops here", `${cross} of ${hops}`, cross ? "bad" : "ok"], ["All such queries", `${Math.round(100 * allX / all)}% cross`, allX / all > 0.2 ? "bad" : "ok"], ["Cut friendships", cut.length]],
      deep: 'Hashing spreads load evenly but ignores who is connected to whom. Splitting by community (a city, a tenant, a region) keeps most edges local; finding good splits in general is the hard "graph partitioning" problem. Many graph databases scale reads with full copies on each replica instead of splitting one graph.'
    });
    return { steps };
  },
  draw: grDraw
};
export {
  CS_CL,
  CS_COL,
  CS_MSGS,
  CS_ORDERS,
  CS_POSTS,
  DD_F,
  DD_KC,
  DD_ORDERS,
  GR_ACCTS,
  GR_ACTED,
  GR_APOS,
  GR_BORN,
  GR_BUY,
  GR_CITY,
  GR_DIRECTED,
  GR_F,
  GR_FANS,
  GR_FARM,
  GR_FILMS,
  GR_FPOS,
  GR_IDS,
  GR_PATS,
  GR_PEOPLE,
  GR_PROD,
  GR_ROADS,
  GR_SHE,
  GR_SHPOS,
  GR_SN_FRIEND,
  GR_SN_POS,
  GR_SPOS,
  GR_TEDGES,
  GR_TOWN,
  GR_TPOS,
  GR_WEB,
  GR_WEB_LINKS,
  MG_16MB,
  MG_ARRAY_Q,
  MG_COMMENT,
  MG_ESR,
  MG_ORDERS,
  MG_PRODUCTS,
  MG_SCHEMA,
  NOSQL_DATA,
  NP_DDB_TWEAK,
  NP_ENG,
  NP_EX,
  NP_FRESH,
  NP_HELP,
  NP_MAX_SHOW,
  NP_ORDERS,
  NP_REDIS_SEED,
  NP_REDIS_TWEAK,
  NP_RUN,
  NP_START,
  NP_VIEW,
  NQ,
  NQI_ENG,
  NQI_LV,
  NQP_ENG,
  NQP_LV,
  NQP_TWEAK,
  NQ_BLOG,
  NQ_BSONTYPE,
  NQ_BSON_TYPE,
  NQ_CAP,
  NQ_CHAPTER,
  NQ_CRC16,
  NQ_DDB_RESERVED,
  NQ_ENGINES,
  NQ_FOODS,
  NQ_FRIENDS,
  NQ_GLYPH,
  NQ_GUIDE,
  NQ_LES,
  NQ_METRIC,
  NQ_OK,
  NQ_ORDER,
  NQ_PEOPLE,
  NQ_R_CMDS,
  NQ_R_OVERHEAD,
  NQ_SIMS,
  NQ_TABS,
  NQ_THUMB,
  NQ_TYPE_NAMES,
  NQ_TYPE_ORDER,
  NqCollection,
  NqDdbError,
  NqError,
  NqGraph,
  NqHnsw,
  NqLsm,
  NqRedis,
  NqRedisError,
  NqTable,
  RD_LABEL,
  VX_DOCS,
  VX_H,
  VX_HQ,
  VX_POLICY,
  VX_Q,
  VX_SHOP,
  VX_W,
  csChip,
  csDraw,
  csFlow,
  csIx,
  csLsmView,
  csMsgs,
  csNodeCol,
  csQuorumView,
  csRing,
  csSp,
  ddBigOrders,
  ddDraw,
  ddJ,
  ddK,
  ddOrders,
  ddParts,
  ddShort,
  ddText,
  ddTry,
  ddU,
  grDraw,
  grFilmName,
  grFilmView,
  grFilms,
  grList,
  grMins,
  grPl,
  grScene,
  grTown,
  mgCatalogue,
  mgChanged,
  mgChip,
  mgDoc,
  mgFlow,
  mgFlowDraw,
  mgIndexDraw,
  mgIndexView,
  mgKey,
  mgOne,
  mgParse,
  mgPostSize,
  mgShop,
  mgWhy,
  np,
  npArgs,
  npChain,
  npDb,
  npDdb,
  npDdbRun,
  npDdbView,
  npDrawOut,
  npDrawState,
  npExec,
  npIds,
  npMongo,
  npMongoRun,
  npMongoView,
  npOutHtml,
  npParen,
  npPlain,
  npRedis,
  npRedisRun,
  npRedisView,
  npRun,
  npShowDocs,
  npSplit,
  nq,
  nqAcc,
  nqAggregate,
  nqApplyUpdate,
  nqBars,
  nqBlogDocs,
  nqBloom,
  nqBound,
  nqBson,
  nqBucket,
  nqBytes,
  nqCandidates,
  nqCanon,
  nqCentre,
  nqChip,
  nqClone,
  nqCloud,
  nqCmp,
  nqComparable,
  nqCos,
  nqCounts,
  nqCrc16,
  nqDdbApplyUpdate,
  nqDdbClone,
  nqDdbCmp,
  nqDdbCond,
  nqDdbEq,
  nqDdbEval,
  nqDdbGetPath,
  nqDdbLex,
  nqDdbNumSize,
  nqDdbParser,
  nqDdbProject,
  nqDdbReserved,
  nqDdbSize,
  nqDdbType,
  nqDdbVal,
  nqDdbValSize,
  nqDeltaOfDelta,
  nqDocCard,
  nqDone,
  nqDot,
  nqDrop,
  nqDwell,
  nqEq,
  nqEsc,
  nqEuc,
  nqExpandPath,
  nqExpr,
  nqFieldMatch,
  nqFmt,
  nqFnv,
  nqFocus,
  nqGet,
  nqGlob,
  nqGo,
  nqGuide,
  nqHotLoad,
  nqHotTrack,
  nqInB,
  nqIndex,
  nqInterviewRender,
  nqIvf,
  nqKeySlot,
  nqKmeans,
  nqKnn,
  nqLeaderSim,
  nqMachine,
  nqMatch,
  nqMurmur3,
  nqNext,
  nqNorm,
  nqOid,
  nqOpMatch,
  nqOpen,
  nqOpenProblem,
  nqOpenQuestion,
  nqOrders,
  nqP,
  nqPackets,
  nqPara,
  nqParse,
  nqPathTree,
  nqPct,
  nqPick,
  nqPlayRender,
  nqPlayer,
  nqPracticeRender,
  nqPreds,
  nqProject,
  nqQueueMs,
  nqQuorumSim,
  nqRFloat,
  nqRInt,
  nqRPop,
  nqRScore,
  nqRSetExp,
  nqRShow,
  nqRSplit,
  nqRand,
  nqRange,
  nqRebalance,
  nqRecall,
  nqRenderLesson,
  nqRenderProblem,
  nqRing,
  nqRows,
  nqSave,
  nqSeries,
  nqSet,
  nqShow,
  nqSort,
  nqSortKey,
  nqStage,
  nqStop,
  nqTabReady,
  nqTable,
  nqThumbs,
  nqTokenFrac,
  nqTrackOf,
  nqTruthy,
  nqTry,
  nqTryCode,
  nqType,
  nqUnset,
  nqUtf8,
  nqValidate,
  nqWireIndex,
  nqWires,
  nqZBound,
  nqZsorted,
  nqi,
  nqiCard,
  nqiSave,
  nqiSee,
  nqiState,
  nqp,
  nqpById,
  nqpCanon,
  nqpDraw,
  nqpDump,
  nqpEdKey,
  nqpJudge,
  nqpLastRead,
  nqpRule,
  nqpRun,
  nqpRunIt,
  nqpSame,
  nqpSave,
  nqpState,
  nqpSubmit,
  rdDraw,
  rdKeys,
  rdQ,
  rdRun,
  rdSay,
  rdScript,
  rdSp,
  renderNosql,
  vxCloud,
  vxDraw,
  vxF,
  vxPct,
  vxPlane,
  vxX,
  vxY
};
