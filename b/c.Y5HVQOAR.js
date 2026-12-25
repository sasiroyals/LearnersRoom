import {
  nqBm25,
  nqRrf
} from "./c.RWPEW3MO.js";

// src/js/13u-live-find.js
var AI_DOC = "Travel policy for employees. Book trains and flights through the travel desk at least two weeks ahead, unless a manager approves a late booking in writing. Economy class is the standard for every flight under six hours; longer flights may be booked in premium economy. Taxis are allowed when public transport is not running or when you carry equipment for work. Keep every receipt and upload it within thirty days of the trip. For hotels, choose a property within walking distance of the office you are visiting where possible. Hotel stays in London are reimbursed up to £180 a night, including breakfast and local taxes. In other cities the limit is £130 a night. Meals on travel days are covered up to £40 a day, and alcohol is never reimbursed. If your plans change, cancel unused bookings as early as you can, because late cancellation fees are charged to your team's budget.";
var AI_DOC_ANS = "Hotel stays in London are reimbursed up to £180 a night, including breakfast and local taxes.";
var aiTok = (s) => Math.ceil(s.length / 4);
function aiChunk(text, size, ov) {
  const w = text.split(" "), out = [];
  let i = 0;
  while (i < w.length) {
    let j = i + 1;
    while (j < w.length && aiTok(w.slice(i, j + 1).join(" ")) <= size) j++;
    out.push(w.slice(i, j).join(" "));
    if (j >= w.length) break;
    let b = j;
    while (b - 1 > i && aiTok(w.slice(b - 1, j).join(" ")) <= ov) b--;
    i = b;
  }
  return out;
}
var AI_THEMES = ["hot drinks", "tea", "travel", "charging", "outdoor", "clothing", "kitchen"];
var AI_PRODUCTS = [
  ["Steel travel mug, vacuum insulated: keeps drinks hot for 6 hours on the commute", [0.9, 0.1, 0.9, 0, 0.1, 0, 0.2]],
  ["Thermos flask, 1 litre, double wall for hot or cold drinks", [0.9, 0.2, 0.6, 0, 0.3, 0, 0.2]],
  ["Burr coffee grinder with 15 grind settings", [0.5, 0, 0, 0.2, 0, 0, 0.9]],
  ["Hot water bottle with knitted cover", [0.3, 0, 0.1, 0, 0, 0.2, 0.1]],
  ["Glass teapot with loose leaf infuser, 900 ml", [0.6, 0.9, 0, 0, 0, 0, 0.5]],
  ["Stainless tea infuser ball for loose tea", [0.4, 0.9, 0.1, 0, 0, 0, 0.4]],
  ["Cotton tea towels, pack of three", [0, 0.2, 0, 0, 0, 0.3, 0.6]],
  ["TX-4471 USB-C charger, 65 W, for laptops and phones", [0, 0, 0, 0.7, 0, 0, 0.35]],
  ["Fast phone charger, 30 W, USB-C", [0, 0, 0.2, 1, 0, 0, 0]],
  ["Wireless charging pad for phones, 15 W", [0, 0, 0, 1, 0, 0, 0.05]],
  ["Car charger with two USB ports", [0, 0, 0.4, 0.95, 0, 0, 0]],
  ["Portable power bank, 20,000 mAh, charges phones on the go", [0, 0, 0.5, 0.9, 0.1, 0, 0]],
  ["Lightweight rain shell jacket, waterproof and breathable, for hiking", [0, 0, 0.3, 0, 0.9, 0.8, 0]],
  ["Leather hiking boots, waterproof membrane", [0, 0, 0.3, 0, 0.8, 0.5, 0]]
];
var AI_QUERIES = [
  { q: "keep my coffee hot on the commute", v: [0.9, 0, 0.8, 0, 0, 0, 0.1], rel: [0, 1] },
  { q: "TX-4471 charger", v: [0, 0, 0.2, 1, 0, 0, 0], rel: [7] },
  { q: "waterproof jacket for hiking", v: [0, 0, 0.3, 0, 0.9, 0.8, 0], rel: [12] },
  { q: "tea lover gift", v: [0.5, 0.9, 0, 0, 0, 0, 0.4], rel: [4, 5] }
];
var aiCos = (a, b) => {
  let d = 0, x = 0, y = 0;
  a.forEach((v, i) => {
    d += v * b[i];
    x += v * v;
    y += b[i] * b[i];
  });
  return d / Math.sqrt(x * y);
};
function aiHybrid(qi) {
  const Q = AI_QUERIES[qi], docs = AI_PRODUCTS.map((p) => p[0]);
  const kw = nqBm25(docs, Q.q).filter((r) => r.s > 0).sort((a, b) => b.s - a.s || a.i - b.i).map((r) => ({ i: r.i, s: r.s }));
  const vec = AI_PRODUCTS.map((p, i) => ({ i, s: aiCos(p[1], Q.v) })).sort((a, b) => b.s - a.s || a.i - b.i);
  const fused = nqRrf([kw.slice(0, 5).map((r) => r.i), vec.slice(0, 5).map((r) => r.i)]).map((r) => ({ i: r.id, s: r.s }));
  const r3 = (L) => Q.rel.filter((x) => L.slice(0, 3).some((r) => r.i === x)).length / Q.rel.length;
  return { Q, kw, vec, fused, recall: { keyword: r3(kw), vector: r3(vec), hybrid: r3(fused) } };
}
var aiHybridAll = (m) => AI_QUERIES.reduce((s, _, i) => s + aiHybrid(i).recall[m], 0) / AI_QUERIES.length;
var AI_SC_DIMS = ["refund", "return", "abroad", "canada", "mexico", "delivery time", "password", "broken", "cancel", "subscription", "order"];
var aiScV = (o) => AI_SC_DIMS.map((d) => o[d] || 0);
var AI_SC_Q = [
  { q: "What is your refund policy?", it: "refund", v: aiScV({ refund: 1, return: 0.3 }) },
  { q: "Do you ship to Canada?", it: "ship-ca", ent: "Canada", v: aiScV({ abroad: 1, canada: 0.2 }) },
  { q: "How do I reset my password?", it: "pw", v: aiScV({ password: 1 }) },
  { q: "How long does delivery take?", it: "dtime", v: aiScV({ "delivery time": 1, abroad: 0.15 }) },
  { q: "Can I return an item for a refund?", it: "refund", v: aiScV({ refund: 0.8, return: 0.8, order: 0.1 }) },
  { q: "Do you ship to Mexico?", it: "ship-mx", ent: "Mexico", v: aiScV({ abroad: 1, mexico: 0.2 }) },
  { q: "How can I cancel my subscription?", it: "cancel-sub", v: aiScV({ cancel: 1, subscription: 0.45 }) },
  { q: "I forgot my password", it: "pw", v: aiScV({ password: 1, broken: 0.15 }) },
  { q: "How many days until my parcel arrives?", it: "dtime", v: aiScV({ "delivery time": 1, order: 0.3 }) },
  { q: "How do I cancel an order?", it: "cancel-order", v: aiScV({ cancel: 1, order: 0.45 }) },
  { q: "Can you deliver to Canada?", it: "ship-ca", ent: "Canada", v: aiScV({ abroad: 0.9, canada: 0.2, "delivery time": 0.25 }) },
  { q: "What's the refund policy?", it: "refund", v: aiScV({ refund: 1, return: 0.3 }) },
  { q: "Is shipping to Mexico available?", it: "ship-mx", ent: "Mexico", v: aiScV({ abroad: 1, mexico: 0.2 }) },
  { q: "Stop my subscription", it: "cancel-sub", v: aiScV({ cancel: 0.75, subscription: 0.75 }) },
  { q: "The password reset link isn't working", it: "pw-broken", v: aiScV({ password: 1, broken: 0.45 }) },
  { q: "How long is delivery?", it: "dtime", v: aiScV({ "delivery time": 1, abroad: 0.15 }) },
  { q: "Do you ship to Canada?", it: "ship-ca", ent: "Canada", v: aiScV({ abroad: 1, canada: 0.2 }) }
];
var aiNorm = (q) => q.toLowerCase().replace(/[^a-z ]/g, "").trim();
function aiSemCache(mode, th, ent) {
  const store = [], rows = AI_SC_Q.map((Q) => {
    let best = null, sim = 0;
    store.forEach((C) => {
      if (ent && (C.ent || "") !== (Q.ent || "")) return;
      const s = mode === "exact" ? aiNorm(C.q) === aiNorm(Q.q) ? 1 : 0 : aiCos(Q.v, C.v);
      if (s > sim) {
        sim = s;
        best = C;
      }
    });
    const hit = best && (mode === "exact" ? sim === 1 : sim >= th);
    if (!hit) store.push(Q);
    return { Q, best, sim, hit, wrong: hit && best.it !== Q.it };
  });
  const hits = rows.filter((r) => r.hit).length, wrong = rows.filter((r) => r.wrong).length;
  return { rows, hits, wrong, right: hits - wrong, miss: rows.length - hits, n: rows.length };
}
var AI_DAY = [0.3, 0.2, 0.15, 0.15, 0.2, 0.35, 0.6, 0.85, 1, 1, 0.95, 0.95, 0.9, 0.95, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.5, 0.4];

export {
  AI_DOC,
  AI_DOC_ANS,
  aiTok,
  aiChunk,
  AI_THEMES,
  AI_PRODUCTS,
  AI_QUERIES,
  aiCos,
  aiHybrid,
  aiHybridAll,
  AI_SC_DIMS,
  aiScV,
  AI_SC_Q,
  aiNorm,
  aiSemCache,
  AI_DAY
};
