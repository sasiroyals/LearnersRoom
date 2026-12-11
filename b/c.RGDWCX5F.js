import {
  LR_TONY_IDX
} from "./c.YPEVFT47.js";
import {
  tkExpand,
  tkStem,
  tkTokens
} from "./c.FVECSCLZ.js";
import {
  SD_GLOSSARY
} from "./c.DFV54LCO.js";

// src/js/33-tony-kb.js
import { LR_BUNDLES } from "lr-shell";
import { lrHas, lrMaybe, lrMod, lrNeed, lrWith } from "lr-shell";
import { setMode } from "lr-shell";
import { iqOpen } from "lr-shell";
import { CATALOG, lrOpenTrack } from "lr-shell";
import { lrCanSee, lrTierOf } from "lr-shell";
import { cxRef } from "lr-shell";
var TK = { docs: null, idx: null, ver: "", extra: 0 };
function tkHash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}
var tkJoin = (...a) => a.flat(Infinity).filter((x) => x != null && x !== "").map((x) => typeof x === "string" ? x : typeof x === "number" ? String(x) : "").filter(Boolean).join("\n");
var tkStrip = (s) => String(s || "").replace(/<[^>]+>/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/[ \t]+/g, " ").trim();
function tkAdd(out, d) {
  const text = tkStrip(d.text);
  if (!text) return;
  const kind = d.kind, id = d.id;
  const tier = d.tier || lrTierOf(kind, id);
  out.push({
    key: `${kind}/${id}#${d.sec}`,
    ref: `${kind}/${id}`,
    kind,
    id,
    sec: d.sec,
    title: d.title,
    area: d.area,
    module: d.module || "",
    level: d.level || "",
    tier,
    spoiler: !!d.spoiler,
    text,
    code: d.code || "",
    ver: tkHash(d.title + "|" + text + "|" + (d.code || ""))
  });
}
function tkCollect() {
  const out = [];
  ["py", "java"].forEach((lg) => lrMod("course").coAll(lg).forEach(({ l, c }) => {
    const t = l.name || l.title, area = "programming", module = (lg === "py" ? "Python" : "Java") + " · " + c.title;
    tkAdd(out, { kind: "lesson", id: l.id, sec: "idea", title: t, area, module, level: c.level, text: tkJoin(l.title, l.idea, l.analogy ? "Analogy: " + l.analogy : "", l.recap), code: l.code });
    if (l.check && l.check.q) tkAdd(out, { kind: "lesson", id: l.id, sec: "check", title: t, area, module, level: c.level, text: tkJoin("Check yourself: " + l.check.q, l.check.why), code: l.check.code || "" });
  }));
  lrMod("course").ALL_PROBLEMS.forEach((p) => {
    tkAdd(out, { kind: "problem", id: p.id, sec: "problem", title: p.title, area: "programming", module: "Python practice", level: p.level, text: tkJoin(p.story, p.keywords) });
    tkAdd(out, { kind: "problem", id: p.id, sec: "approach", title: p.title, area: "programming", module: "Python practice", level: p.level, text: tkJoin("Approach: " + p.approach, p.hints), code: p.solution, spoiler: true });
  });
  lrMod("dsa").DSA_LESSONS.forEach((L) => {
    const m = (lrMod("dsa").dsModOf(L.id) || {}).title || "DSA", base = { kind: "dsa", id: L.id, title: L.title, area: "dsa", module: "DSA · " + m, level: L.level };
    tkAdd(out, Object.assign({ sec: "idea", text: tkJoin(L.what, L.need, L.analogy ? "Analogy: " + L.analogy : "", L.idea) }, base));
    tkAdd(out, Object.assign({ sec: "how", text: tkJoin("How it works:", L.how, L.problem ? "Problem it solves: " + L.problem : "", L.natural ? "The first idea: " + L.natural : "", L.limit ? "Where that breaks: " + L.limit : "") }, base));
    if (L.cost || L.cheat) tkAdd(out, Object.assign({ sec: "cost", text: tkJoin(L.cheat && L.cheat.time ? "Time: " + L.cheat.time : "", L.cheat && L.cheat.space ? "Space: " + L.cheat.space : "", L.cost && L.cost.derive, L.cost && L.cost.space) }, base));
    if (L.cheat) tkAdd(out, Object.assign({ sec: "use", text: tkJoin(L.cheat.use ? "Use it when: " + L.cheat.use : "", L.cheat.spot ? "How to spot it: " + L.cheat.spot : "", L.cheat.mistakes ? ["Common mistakes:", L.cheat.mistakes] : "") }, base));
  });
  lrMod("i150").I150.forEach((p) => {
    const base = { kind: "i150", id: p.id, title: p.title, area: "dsa", module: "Important 150 · " + lrMod("i150").IV_TOPIC[p.topic].title, level: p.level };
    tkAdd(out, Object.assign({ sec: "problem", text: tkJoin(p.story, "Pattern: " + p.pattern, "Rules: " + p.rules.join("; "), "Signature: " + p.sig) }, base));
    tkAdd(out, Object.assign({ sec: "approach", spoiler: true, text: tkJoin(p.natural ? "First idea: " + p.natural : "", "Approach: " + p.idea, p.steps, `Time ${p.time}, space ${p.space}.`, p.help && p.help.time_why, p.help && p.help.space_why), code: p.py }, base));
    if (p.mistakes && p.mistakes.length) tkAdd(out, Object.assign({ sec: "mistakes", text: tkJoin("Common mistakes:", p.mistakes) }, base));
  });
  Object.values(lrMod("sd").SD_CONCEPTS).forEach((C) => {
    const base = { kind: "sd", id: C.id, title: C.title, area: "system-design", module: "System Design · concept", level: "" }, L = C.learn || {};
    tkAdd(out, Object.assign({ sec: "idea", text: tkJoin(C.focus, C.summary, C.analogy ? "Analogy: " + C.analogy : "", L.idea) }, base));
    if (L.how || L.key) tkAdd(out, Object.assign({ sec: "how", text: tkJoin(L.how_intro, L.how, L.key, L.numbers) }, base));
    if (L.choose || L.tradeoffs) tkAdd(out, Object.assign({ sec: "tradeoffs", text: tkJoin(L.choose, L.tradeoffs) }, base));
    if (L.interview) tkAdd(out, Object.assign({ sec: "interview", text: tkJoin("In an interview:", L.interview) }, base));
  });
  if (typeof lrMaybe("sd").EVO_STAGES !== "undefined") lrMod("sd").EVO_STAGES.forEach((S, i) => tkAdd(out, {
    kind: "sd",
    id: "evolution",
    sec: "stage-" + S.id,
    title: `From one server to millions of users, step ${i + 1}: ${S.title}`,
    area: "system-design",
    module: "System Design · evolution track",
    level: "",
    text: tkJoin(`What changed: ${S.change}`, `Why: ${S.why}`, `What it buys: ${S.buys}.`, `What breaks next: ${S.next}`)
  }));
  Object.values(lrMod("sd").SD_PROBLEMS).forEach((P) => {
    const base = { kind: "sd", id: P.id, title: P.title, area: "system-design", module: "System Design · problem", level: P.level }, W = P.walk || {}, A = P.arch || {};
    tkAdd(out, Object.assign({ sec: "idea", text: tkJoin(P.focus, P.summary, P.analogy ? "Analogy: " + P.analogy : "", W.req) }, base));
    if (W.hld || W.store || W.api) tkAdd(out, Object.assign({ sec: "design", spoiler: true, text: tkJoin(W.entities, W.api, W.store, W.hld) }, base));
    if (W.deep || W.tradeoffs) tkAdd(out, Object.assign({ sec: "deep", spoiler: true, text: tkJoin(W.deep, W.tradeoffs, A.takeaways, A.risk) }, base));
  });
  lrMod("build").CH_DATA.forEach((C) => {
    const base = { kind: "build", id: C.id, title: C.title, area: "system-design", module: "Architecture Playground", level: C.level };
    tkAdd(out, Object.assign({ sec: "brief", text: tkJoin(C.brief, "Must do: " + C.functional.join(" "), "Must hold: " + C.nonfunctional.join(" "), "Concepts: " + (C.concepts || []).join(", ")) }, base));
    tkAdd(out, Object.assign({ sec: "reference", spoiler: true, text: tkJoin("Reference design: " + C.reference.summary, C.reference.decisions, "Trade-offs:", C.reference.tradeoffs) }, base));
  });
  lrMod("interview").IQ_DATA.forEach((T) => T.q.forEach((Q) => {
    const base = { kind: "iq", id: Q.id, title: Q.q.replace(/`/g, ""), area: { py: "programming", java: "programming", dsa: "dsa", sd: "system-design", sql: "databases", nosql: "databases", ml: "ml", aisd: "system-design" }[T.key] || "interview", module: "Interview · " + T.title, level: Q.level };
    tkAdd(out, Object.assign({ sec: "answer", spoiler: true, text: tkJoin(Q.answer, "Key points: " + Q.points.join("; "), Q.trap ? "Common trap: " + Q.trap : "", Q.follow ? "Likely follow-up: " + Q.follow : ""), code: Q.code || "" }, base));
  }));
  SD_GLOSSARY.forEach((g) => tkAdd(out, { kind: "term", id: "sd:" + g.term.toLowerCase(), sec: "term", title: g.term, area: "system-design", module: "System Design glossary", text: g.term + ": " + g.means, tier: "free" }));
  lrMod("course").COURSE_WORDS.forEach((g) => tkAdd(out, { kind: "term", id: "co:" + g.term.toLowerCase(), sec: "term", title: g.term, area: "programming", module: "Course glossary", text: g.term + ": " + g.means, tier: "free" }));
  let extra = 0;
  CATALOG.forEach((t) => {
    if (typeof t.kb !== "function") return;
    let items = [];
    try {
      items = t.kb() || [];
    } catch (e) {
      console.warn("Tony could not index " + t.id + ": " + e.message);
      return;
    }
    items.forEach((x) => {
      const n = out.length;
      tkAdd(out, { kind: "track", id: t.id + ":" + x.id, sec: x.sec || "idea", title: x.title, area: t.area, module: t.title, level: x.level || "", text: x.text, code: x.code, spoiler: x.spoiler, tier: x.tier || t.tier || "premium" });
      if (out.length > n) {
        out[n].open = x.open || null;
        extra++;
      }
    });
  });
  TK.extra = extra;
  return out;
}
function tkIndex(docs) {
  const df = /* @__PURE__ */ new Map(), lens = [];
  const tf = docs.map((d) => {
    const m = /* @__PURE__ */ new Map();
    d.tt = [...new Set(tkTokens(d.title))];
    const bump = (w, n) => m.set(w, (m.get(w) || 0) + n);
    tkTokens(d.title).forEach((w) => bump(w, 3));
    tkTokens(d.text).forEach((w) => bump(w, 1));
    tkTokens(d.module).forEach((w) => bump(w, 0.5));
    if (d.code) tkTokens(d.code).slice(0, 80).forEach((w) => bump(w, 0.3));
    let len = 0;
    m.forEach((v) => len += v);
    lens.push(len);
    m.forEach((v, w) => df.set(w, (df.get(w) || 0) + 1));
    return m;
  });
  const avg = lens.reduce((a, b) => a + b, 0) / Math.max(1, lens.length);
  return { tf, df, lens, avg, N: docs.length };
}
function tkBuild() {
  const docs = tkCollect();
  TK.docs = docs;
  TK.idx = tkIndex(docs);
  TK.ver = tkHash(docs.map((d) => d.ver).join(""));
  TK.cat = CATALOG.length;
}
function tkExport() {
  const docs = tkCollect(), I = tkIndex(docs);
  const terms = [...I.df.keys()].sort((a, b) => I.df.get(b) - I.df.get(a) || (a < b ? -1 : 1)), at = new Map(terms.map((w, i) => [w, i]));
  const tf = I.tf.map((m) => {
    let last = 0;
    return [...m].map(([w, v]) => [at.get(w), Math.round(v * 10)]).sort((a, b) => a[0] - b[0]).map(([t, v]) => {
      const s = (t - last).toString(36) + (v === 10 ? "" : "*" + v.toString(36));
      last = t;
      return s;
    }).join(" ");
  });
  const out = { terms, docs: docs.map((d) => [d.kind, d.id, d.sec, d.title, d.area, d.module, d.level, d.tier, d.spoiler ? 1 : 0, d.open ? 1 : 0]), tf, text: docs.map((d) => d.code ? [d.text, d.code] : [d.text]), extra: TK.extra };
  out.ver = tkHash(JSON.stringify(out));
  return out;
}
var TK_TEXT = [];
function lrTonyText(start, rows) {
  rows.forEach((r, j) => {
    TK_TEXT[start + j] = r;
    const d = TK.docs && TK.docs[start + j];
    if (d && TK.fromIdx) {
      d.text = r[0];
      d.code = r[1] || "";
    }
  });
}
function tkFromIdx(X) {
  const docs = X.docs.map(([kind, id, sec, title, area, module, level, tier, spoiler, open], i) => {
    const d = { key: `${kind}/${id}#${sec}`, ref: `${kind}/${id}`, kind, id, sec, title, area, module, level, tier, spoiler: !!spoiler, open: open ? true : null, n: i };
    if (TK_TEXT[i]) {
      d.text = TK_TEXT[i][0];
      d.code = TK_TEXT[i][1] || "";
    }
    return d;
  });
  const df = /* @__PURE__ */ new Map(), lens = [];
  const tf = X.tf.map((row, i) => {
    const m = /* @__PURE__ */ new Map();
    let t = 0, len = 0;
    if (row) row.split(" ").forEach((x) => {
      const [a, b] = x.split("*");
      t += parseInt(a, 36);
      const v = (b ? parseInt(b, 36) : 10) / 10;
      m.set(X.terms[t], v);
      len += v;
    });
    m.forEach((v, w) => df.set(w, (df.get(w) || 0) + 1));
    docs[i].tt = [...new Set(tkTokens(docs[i].title))];
    lens.push(len);
    return m;
  });
  TK.docs = docs;
  TK.idx = { tf, df, lens, avg: lens.reduce((a, b) => a + b, 0) / Math.max(1, lens.length), N: docs.length };
  TK.ver = X.ver;
  TK.extra = X.extra;
  TK.fromIdx = true;
  TK.cat = -1;
}
var tkShardOf = (n) => {
  const S = LR_TONY_IDX.shards;
  let k = 0;
  while (k + 1 < S.length && S[k + 1] <= n) k++;
  return "tony-t" + k;
};
function tkText(d) {
  if (d.text === void 0) {
    (TK.want = TK.want || /* @__PURE__ */ new Set()).add(tkShardOf(d.n));
    return "";
  }
  return d.text;
}
function tkCode(d) {
  return d.text === void 0 ? (tkText(d), "") : d.code || "";
}
function tkNeedB(b) {
  if (lrHas(b)) return true;
  (TK.want = TK.want || /* @__PURE__ */ new Set()).add(b);
  return false;
}
async function tkWithText(fn, onWait) {
  for (let i = 0; i < 3; i++) {
    TK.want = /* @__PURE__ */ new Set();
    const r = fn();
    if (!TK.want.size) return r;
    if (onWait) onWait();
    await Promise.all([...TK.want].map(lrNeed));
  }
  TK.want = /* @__PURE__ */ new Set();
  return fn();
}
function tkReady() {
  if (typeof LR_TONY_IDX !== "undefined" && LR_TONY_IDX) {
    if (!TK.docs) tkFromIdx(LR_TONY_IDX);
    return TK;
  }
  if (!TK.docs || TK.cat !== CATALOG.length) tkBuild();
  return TK;
}
function tkSearch(q, opts = {}) {
  tkReady();
  const { k = 6, kinds, areas, spoilers = true, perRef = 1, near, secBoost } = opts;
  q = tkFrame(q);
  const words = tkTokens(q), extra = tkTokens(tkExpand(q).join(" ")), split = /* @__PURE__ */ new Map();
  words.slice().forEach((w) => {
    if (TK.idx.df.has(w) || w.length < 7) return;
    for (let i = 3; i <= w.length - 3; i++) {
      const a = w.slice(0, i), b2 = tkStem(w.slice(i));
      if (TK.idx.df.has(a) && TK.idx.df.has(b2)) {
        split.set(w, [a, b2]);
        break;
      }
    }
  });
  if (!words.length && !extra.length) return [];
  const I = TK.idx, k1 = 1.2, b = 0.75, W = /* @__PURE__ */ new Map();
  words.forEach((w) => W.set(w, (W.get(w) || 0) + 1));
  split.forEach(([a, b2]) => [a, b2].forEach((x) => W.set(x, (W.get(x) || 0) + 0.6)));
  const QF = tkFlat(q);
  const QW = [...new Set(tkTokens(q))].map((w) => {
    const n = I.df.get(w) || 0;
    return [w, Math.log(1 + (I.N - n + 0.5) / (n + 0.5)), split.get(w)];
  }), QT = QW.reduce((a, x) => a + x[1], 0);
  const QU = QT ? QW.reduce((a, x) => a + (I.df.has(x[0]) ? 0 : x[2] ? x[1] / 2 : x[1]), 0) / QT : 0;
  extra.forEach((w) => {
    if (!W.has(w)) W.set(w, 0.45);
  });
  const scored = [];
  TK.docs.forEach((d, i) => {
    if (kinds && !kinds.includes(d.kind)) return;
    if (areas && !areas.includes(d.area)) return;
    if (!spoilers && d.spoiler) return;
    if (!lrCanSee(d.kind, d.id, d.tier)) return;
    const tf = I.tf[i];
    let s = 0;
    W.forEach((qw, w) => {
      const f = tf.get(w);
      if (!f) return;
      const n = I.df.get(w), idf = Math.log(1 + (I.N - n + 0.5) / (n + 0.5));
      s += qw * idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * I.lens[i] / I.avg));
    });
    if (!s) return;
    const tl = d.title.toLowerCase(), ql = String(q).toLowerCase(), tn = tkFlat(tl);
    if (tn.length > 3 && (" " + QF + " ").includes(" " + tn + " ")) s *= 1.6;
    if (d.tt.length) {
      let m = 0;
      d.tt.forEach((w) => {
        m += W.has(w) ? W.get(w) >= 1 ? 1 : 0.5 : 0;
      });
      s *= 1 + 0.9 * m / d.tt.length;
    }
    s *= TK_KIND_PRIOR[d.kind] || 1;
    if (near && d.ref === near) s *= 1.5;
    if (d.kind === "term" && !tkTermAsked(ql, tl)) s *= 0.55;
    if (secBoost && secBoost[d.sec]) s *= secBoost[d.sec];
    let have = 0;
    QW.forEach(([w, idf, parts]) => {
      if (tf.has(w)) have += idf;
      else if (parts && tf.has(parts[0]) && tf.has(parts[1])) have += d.tt.join(" ").includes(parts.join(" ")) ? idf : idf / 2;
    });
    const cover = QT ? have / QT : 0;
    s *= 0.4 + 0.6 * cover;
    scored.push({ doc: d, score: s, cover, unknown: QU });
  });
  scored.sort((a, c) => c.score - a.score);
  const seen = /* @__PURE__ */ new Map(), out = [];
  for (const r of scored) {
    const n = seen.get(r.doc.ref) || 0;
    if (n >= perRef) continue;
    seen.set(r.doc.ref, n + 1);
    out.push(r);
    if (out.length >= k) break;
  }
  return out;
}
var tkFrame = (q) => String(q).replace(/\bwhat does (.{1,60}?) mean\b/i, "$1").replace(/\b(explain|describe|tell me (more )?about|can you|could you|please|i want to know|help me understand)\b/gi, " ");
var tkFlat = (s) => String(s).toLowerCase().replace(/[^a-z0-9+#]+/g, " ").trim();
var TK_FLOOR = { score: 11, cover: 0.5, strong: 16, strongCover: 0.35, unknown: 0.25 };
function tkCovered(h) {
  if (!h || h.unknown >= TK_FLOOR.unknown) return false;
  return h.score >= TK_FLOOR.score && h.cover >= TK_FLOOR.cover || h.score >= TK_FLOOR.strong && h.cover >= TK_FLOOR.strongCover;
}
var TK_MAYBE = { score: 11, cover: 0.4 };
var tkMaybe = (h) => !!h && h.unknown < TK_FLOOR.unknown && h.score >= TK_MAYBE.score && h.cover >= TK_MAYBE.cover;
var TK_NOT_STUDY = [
  /^\s*(please\s+)?(book|order|buy|call|text|remind|get)\s+(me|us|my)\b|^\s*(please\s+)?book\s+(an?\s+)?(flight|hotel|room|ticket|taxi|cab|appointment|seat|table for)\b/i,
  /^\s*(please\s+)?translate\s+(this|that|it|the following)\b|^\s*(please\s+)?translate\b.*\binto\s+(english|spanish|french|german|hindi|telugu|tamil|chinese|japanese|italian|portuguese|arabic|russian|korean)\b/i,
  /^\s*(please\s+)?send\s+(an?\s+|my\s+)?(email|message|text|sms)\s+to\b/i,
  /^\s*(please\s+)?(write|draft|compose|make|create|plan)\s+(me\s+)?(an?\s+|my\s+)?(poem|story|song|essay|joke|letter|cover letter|resume|cv|email|speech|workout|meal|diet|recipe|tweet)\b/i,
  /^\s*(please\s+)?summari[sz]e\s+(this|that|my|the attached)\s+(pdf|article|email|document|paragraph|text|news|book|video|page|file)\b/i,
  /\btell me a joke\b|\b(can|will|would) you be my\b|\bare you (an? )?(human|real|alive|robot|person|better than)\b|\bwhat'?s my name\b|\bdo you (like|love|enjoy)\b|\bwhat is your (favourite|favorite)\b/i,
  /\bi\s*('m|\s+am|\s+feel|\s+am feeling|'m feeling)\s+(so\s+|really\s+|very\s+)?(bored|tired|sleepy|hungry|nervous|stressed)\b/i
];
var tkNotStudy = (q) => TK_NOT_STUDY.some((re) => re.test(String(q)));
function tkTermAsked(ql, tl) {
  const core = ql.replace(/^\s*(what('s| is| are)|define|meaning of|explain)\s+(an?\s+|the\s+)?/, "").replace(/[?.!]+\s*$/, "").trim();
  return core === tl || core === tl + "s" || core + "s" === tl;
}
function tkOf(ref) {
  tkReady();
  return TK.docs.filter((d) => d.ref === ref && lrCanSee(d.kind, d.id, d.tier));
}
function tkOpen(ref) {
  const [kind, ...rest] = ref.split("/"), id = rest.join("/");
  if (kind === "iq") {
    if (typeof lrMaybe("interview").IQ_BY !== "undefined" && lrMod("interview").IQ_BY[id]) return { t: lrMod("interview").IQ_BY[id].q.replace(/`/g, ""), go: () => {
      lrMod("interview").iq.topic = lrMod("interview").IQ_BY[id].topic;
      setMode("interview");
      iqOpen(id);
    } };
    const d = TK.docs && TK.docs.find((x) => x.ref === ref);
    return d ? { t: d.title, go: () => lrWith("interview", () => {
      if (lrMod("interview").IQ_BY[id]) {
        lrMod("interview").iq.topic = lrMod("interview").IQ_BY[id].topic;
        setMode("interview");
        iqOpen(id);
      }
    }) } : null;
  }
  if (kind === "term") return null;
  if (kind === "track") {
    const tid = id.split(":")[0], d = TK.docs && TK.docs.find((x) => x.ref === ref), t = CATALOG.find((x) => x.id === tid);
    if (!t) return null;
    return { t: d ? d.title : t.title, go: () => {
      if (d && typeof d.open === "function") return d.open();
      if (d && d.open) return tkOpenTrackItem(t, id);
      lrOpenTrack(tid);
    } };
  }
  return cxRef(kind, id);
}
function tkOpenTrackItem(t, id) {
  const go = () => {
    if (typeof t.kbOpen === "function" && t.kbOpen(id.slice(t.id.length + 1))) return;
    let items = [];
    try {
      items = t.kb() || [];
    } catch (e) {
    }
    const x = items.find((x2) => t.id + ":" + x2.id === id);
    if (x && typeof x.open === "function") x.open();
    else lrOpenTrack(t.id);
  };
  const b = LR_BUNDLES && t.bundle;
  return b ? lrWith(b, go) : typeof t.kb === "function" ? go() : lrOpenTrack(t.id);
}
var TK_KIND_PRIOR = { iq: 0.8, problem: 0.8, i150: 0.85, build: 0.95 };
var TK_KIND_NAME = { lesson: "Lesson", problem: "Practice problem", dsa: "DSA lesson with simulation", i150: "Important 150", sd: "System Design", build: "Playground challenge", iq: "Interview question", term: "Glossary", track: "Lesson" };
window.LR_TONY_KB = { export: tkExport, withText: tkWithText, search: tkSearch, covered: tkCovered, maybe: tkMaybe, notStudy: tkNotStudy, floor: TK_FLOOR, ready: tkReady, of: tkOf, open: tkOpen, tokens: tkTokens, get version() {
  return tkReady().ver;
}, get size() {
  return tkReady().docs.length;
} };

export {
  TK,
  tkHash,
  tkJoin,
  tkStrip,
  tkAdd,
  tkCollect,
  tkIndex,
  tkBuild,
  tkExport,
  TK_TEXT,
  lrTonyText,
  tkFromIdx,
  tkShardOf,
  tkText,
  tkCode,
  tkNeedB,
  tkWithText,
  tkReady,
  tkSearch,
  tkFrame,
  tkFlat,
  TK_FLOOR,
  tkCovered,
  TK_MAYBE,
  tkMaybe,
  TK_NOT_STUDY,
  tkNotStudy,
  tkTermAsked,
  tkOf,
  tkOpen,
  tkOpenTrackItem,
  TK_KIND_PRIOR,
  TK_KIND_NAME
};
