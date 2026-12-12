// src/js/20k-scenes.js
import { esc as esc2 } from "lr-shell";

// src/js/20k-kit.js
import { esc, lrEmit, store } from "lr-shell";
import { lrFitStage } from "lr-shell";
import { Auth } from "lr-shell";
function dsAfter(L) {
  const a = L && L.after || [];
  return a.length ? ` · after ${a.map((x) => `<a class="ds-after" href="${esc(x.h)}">${esc(x.t)}</a>`).join(", ")}` : "";
}
function dsNarrow() {
  return typeof matchMedia === "function" && matchMedia("(max-width:980px)").matches;
}
var DS_ICON = {
  back: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  prev: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  next: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  first: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14M18 6l-8 6 8 6z"/></svg>',
  last: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 5v14M6 6l8 6-8 6z"/></svg>',
  close: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  play: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14l11-7z"/></svg>',
  pause: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>',
  full: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  side: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M9 4.5v15"/></svg>',
  dice: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r=".8" fill="currentColor"/><circle cx="15" cy="15" r=".8" fill="currentColor"/><circle cx="15" cy="9" r=".8" fill="currentColor"/><circle cx="9" cy="15" r=".8" fill="currentColor"/></svg>',
  edit: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>',
  check: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  search: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>',
  learn: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="14" y="13.5" width="6.5" height="6.5" rx="1.5"/><path d="M10 7.2h4.5a2.5 2.5 0 0 1 2.5 2.5v3.8"/></svg>',
  code: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/></svg>',
  restart: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4"/></svg>',
  focus: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.5"/><path d="M3.5 8V3.5H8M16 3.5h4.5V8M3.5 16v4.5H8M16 20.5h4.5V16"/></svg>',
  flask: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 3.5h5M10 3.5v6L4.8 18.2A1.5 1.5 0 0 0 6.1 20.5h11.8a1.5 1.5 0 0 0 1.3-2.3L14 9.5v-6M7.5 14.5h9"/></svg>'
};
var dsReduce = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
var DS_EASE = "cubic-bezier(.22,1,.36,1)";
function dsMorph(el, html, ms) {
  const r = dsMorphNow(el, html, ms);
  lrEmit("morph", el);
  return r;
}
function dsMorphNow(el, html, ms) {
  ms = ms || 620;
  if (dsReduce()) {
    el.innerHTML = html;
    scWatch(el);
    return;
  }
  const old = {}, ptr = {}, val = [], first = !el.firstElementChild;
  el.querySelectorAll("[data-k]").forEach((n) => {
    old[n.dataset.k] = n.getBoundingClientRect();
  });
  el.querySelectorAll(".al-p i").forEach((n) => {
    const k = n.textContent;
    if (!ptr[k]) ptr[k] = n.getBoundingClientRect();
  });
  el.querySelectorAll(".al-cells").forEach((row, r) => {
    val[r] = [...row.querySelectorAll(".al-v")].map((v) => v.textContent);
  });
  el.innerHTML = html;
  scWatch(el);
  if (first) return;
  const glide = (n, r0, ms2, hop) => {
    const r1 = n.getBoundingClientRect(), dx = r0.left - r1.left, dy = r0.top - r1.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return false;
    const h = hop && Math.abs(dx) > r1.width * 0.6 && Math.abs(dy) < r1.height * 0.5 ? Math.min(46, r1.height * 0.7) * (dx < 0 ? -1 : 1) : 0;
    n.animate(h ? [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: `translate(${dx / 2}px, ${dy / 2 + h}px)`, offset: 0.5 }, { transform: "none" }] : [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: ms2, easing: h ? "cubic-bezier(.45,0,.25,1)" : DS_EASE });
    return true;
  };
  el.querySelectorAll("[data-k]").forEach((n) => {
    const r0 = old[n.dataset.k];
    if (r0) glide(n, r0, ms, true);
    else n.animate([{ opacity: 0, transform: "translateY(10px) scale(.92)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: DS_EASE });
  });
  const seen = {};
  el.querySelectorAll(".al-p i").forEach((n) => {
    const k = n.textContent;
    if (seen[k]) return;
    seen[k] = 1;
    if (ptr[k]) glide(n, ptr[k], 320);
    else n.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: DS_EASE });
  });
  scFlyAll(el, old);
  el.querySelectorAll(".al-cells").forEach((row, r) => {
    const was = val[r];
    if (!was) return;
    row.querySelectorAll(".al-v").forEach((v, i) => {
      if (was[i] !== void 0 && was[i] !== v.textContent) v.animate([{ transform: "scale(1.35)", color: "var(--ref)" }, { transform: "none" }], { duration: 420, easing: DS_EASE });
    });
  });
}
var dsCodeHidden = () => store.get("lr.dsa.code") === "hide";
function dsTabKeys(box) {
  const tabs = [...box.querySelectorAll(".ds-tab")];
  tabs.forEach((t, i) => {
    t.tabIndex = t.getAttribute("aria-selected") === "true" ? 0 : -1;
    t.onkeydown = (e) => {
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const n = tabs[(i + d + tabs.length) % tabs.length];
      n.focus();
      n.click();
    };
  });
}
var IQ_RATES = [["good", "I had it"], ["part", "Partly"], ["miss", "Missed it"]];
var IQ_RATE = "lr.iq.rate";
var IQ_ANS = "lr.iq.ans";
var iqJ = (k) => {
  try {
    return JSON.parse(store.get(k) || "{}") || {};
  } catch (e) {
    return {};
  }
};
function iqSet(k, id, fn) {
  const all = iqJ(k), cur = all[id] || {};
  all[id] = fn(cur) || cur;
  store.set(k, JSON.stringify(all));
  if (typeof Auth !== "undefined" && Auth.save) Auth.save();
}
var nqWords = (s) => String(s).toLowerCase().match(/[a-z0-9]+/g) || [];
function nqBm25(docs, query, k1, b) {
  k1 = k1 ?? 1.2;
  b = b ?? 0.75;
  const toks = docs.map((d) => nqWords(d)), avg = toks.reduce((s, t) => s + t.length, 0) / Math.max(1, toks.length), N = docs.length;
  const q = [...new Set(nqWords(query))];
  const df = (w) => toks.filter((t) => t.includes(w)).length;
  return toks.map((t, i) => {
    let s = 0;
    const parts = {};
    q.forEach((w) => {
      const f = t.filter((x) => x === w).length;
      if (!f) return;
      const n = df(w), idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      const v = idf * f * (k1 + 1) / (f + k1 * (1 - b + b * t.length / avg));
      parts[w] = v;
      s += v;
    });
    return { i, s, parts };
  });
}
function nqRrf(lists, k) {
  k = k || 60;
  const sc = /* @__PURE__ */ new Map();
  lists.forEach((L) => L.forEach((id, r) => sc.set(id, (sc.get(id) || 0) + 1 / (k + r + 1))));
  return [...sc.entries()].map(([id, s]) => ({ id, s })).sort((a, b) => b.s - a.s || (a.id < b.id ? -1 : 1));
}
var KIT_GUESS = "lr.dsa.guess.off";
var kitGuessOn = () => store.get(KIT_GUESS) !== "1";
var kitFmt = (s) => esc(String(s || "")).replace(/`([^`]+)`/g, "<code>$1</code>");
function kitQuizGuess(Q, at) {
  const x = (Q || [])[0];
  if (!x || !x.opts) return null;
  return { j: at, q: x.q, why: x.why, kick: "Check yourself before you go on", opts: x.opts.map((o, i) => ({ label: o, ok: i === x.a })) };
}
function kitGuessGate(P, host, pick) {
  const go = P.go;
  let G = null, run = null, done = false;
  const say = () => host.querySelector(".ds-say");
  const fit = () => {
    const b = host.querySelector(".lr-steps");
    if (b) lrFitStage(b);
  };
  const clear = () => {
    const c = host.querySelector(".lr-guess");
    if (c) {
      c.remove();
      fit();
    }
  };
  const ask = () => {
    clear();
    const box = say();
    if (!box) return false;
    const el = document.createElement("div");
    el.className = "lr-guess";
    el.setAttribute("role", "group");
    el.setAttribute("aria-label", "Guess before you look");
    el.innerHTML = `<p class="lr-guess-k"><span>${esc(G.kick || "Guess before you look")}</span><span class="lr-guess-x"><button type="button" class="link-btn inline" data-gx="skip">Skip this one</button> · <button type="button" class="link-btn inline" data-gx="off">Turn off guesses</button></span></p><p class="lr-guess-q">${kitFmt(G.q)}</p>
      <div class="lr-guess-o">${G.opts.map((x, i) => `<button type="button" class="btn sm" data-g="${i}">${kitFmt(x.label)}</button>`).join("")}</div>
      <p class="lr-guess-r" hidden></p>`;
    box.prepend(el);
    box.scrollTop = 0;
    fit();
    const on = () => {
      clear();
      done = true;
      go(P.i + 1);
    };
    el.querySelectorAll("[data-g]").forEach((b) => b.onclick = () => {
      const x = G.opts[+b.dataset.g];
      el.querySelectorAll("[data-g]").forEach((y) => {
        y.disabled = true;
        if (G.opts[+y.dataset.g].ok) y.classList.add("ok");
      });
      if (!x.ok) b.classList.add("no");
      const r = el.querySelector(".lr-guess-r");
      r.hidden = false;
      r.innerHTML = `<span class="${x.ok ? "good" : "bad"}">${x.ok ? "Right." : "Not quite."}</span> ${kitFmt(G.why)} <button type="button" class="btn-ink sm" data-gx="go">See it happen</button>`;
      r.querySelector('[data-gx="go"]').onclick = on;
      r.querySelector('[data-gx="go"]').focus();
      el.querySelector(".lr-guess-x").hidden = true;
    });
    el.querySelector('[data-gx="skip"]').onclick = on;
    el.querySelector('[data-gx="off"]').onclick = () => {
      store.set(KIT_GUESS, "1");
      if (Auth && Auth.save) Auth.save();
      on();
    };
    return true;
  };
  P.go = (i, ...rest) => {
    if (!done && P.run && i === P.i + 1 && kitGuessOn()) {
      if (run !== P.run) {
        run = P.run;
        G = pick(P) || null;
      }
      if (G && P.i === G.j && P.i < P.run.steps.length - 1) {
        if (P.stop) P.stop();
        if (P.sync) P.sync();
        if (ask()) return;
      }
    }
    if (i !== P.i + 1 || done) clear();
    return go(i, ...rest);
  };
  P.guess = () => G;
  P.goRaw = go;
  return P;
}

// src/js/20k-scenes.js
function scArcs(arcs) {
  return arcs && arcs.length ? `<svg class="sc-arcs" aria-hidden="true" data-arcs="${esc2(JSON.stringify(arcs))}"></svg>` : "";
}
function scWrap(html, arcs) {
  return `<div class="sc-wrap">${html}${scArcs(arcs)}</div>`;
}
function scLayout(root) {
  if (!root) return;
  root.querySelectorAll(".sc-arcs").forEach((svg) => {
    const wrap = svg.parentElement, box = wrap.getBoundingClientRect();
    if (!box.width) return;
    let arcs;
    try {
      arcs = JSON.parse(svg.dataset.arcs);
    } catch (e) {
      return;
    }
    svg.setAttribute("viewBox", `0 0 ${box.width.toFixed(1)} ${box.height.toFixed(1)}`);
    svg.setAttribute("width", box.width.toFixed(1));
    svg.setAttribute("height", box.height.toFixed(1));
    svg.innerHTML = arcs.map((a) => {
      const A = wrap.querySelector(`[data-k="${CSS.escape(a.from)}"]`), B = wrap.querySelector(`[data-k="${CSS.escape(a.to)}"]`);
      if (!A || !B) return "";
      const ra = A.getBoundingClientRect(), rb = B.getBoundingClientRect();
      const x1 = ra.left + ra.width / 2 - box.left, x2 = rb.left + rb.width / 2 - box.left;
      const top = Math.min(ra.top, rb.top) - box.top;
      const lift = Math.min(70, 22 + Math.abs(x2 - x1) * 0.28), y = top - 4, cy = y - lift;
      const hx = x2, hy = y;
      return `<g class="sc-arc ${esc2(a.cls || "")}"><path d="M${x1.toFixed(1)} ${y.toFixed(1)} C ${x1.toFixed(1)} ${cy.toFixed(1)}, ${x2.toFixed(1)} ${cy.toFixed(1)}, ${x2.toFixed(1)} ${y.toFixed(1)}"/><path class="hd" d="M${(hx - 5).toFixed(1)} ${(hy - 8).toFixed(1)} L${hx.toFixed(1)} ${hy.toFixed(1)} L${(hx + 5).toFixed(1)} ${(hy - 8).toFixed(1)}"/>` + (a.label ? `<text x="${((x1 + x2) / 2).toFixed(1)}" y="${(cy + lift * 0.25 - 2).toFixed(1)}">${esc2(a.label)}</text>` : "") + `</g>`;
    }).join("");
  });
}
var scRO = typeof ResizeObserver === "function" ? new ResizeObserver((es) => es.forEach((e) => scLayout(e.target))) : null;
function scWatch(canvas) {
  if (scRO && canvas && !canvas.dataset.scw) {
    canvas.dataset.scw = "1";
    scRO.observe(canvas);
  }
  scLayout(canvas);
}
function scQueue(items, o = {}) {
  const key = o.key || ((x) => String(x)), fmt = o.fmt || String;
  return `<div class="sc-q" role="img" aria-label="${esc2((o.label || "queue") + ": " + (items.length ? items.map(fmt).join(", ") : "empty"))}">
    <span class="sc-ql">${esc2(o.label || "queue")}</span>
    <div class="sc-qt">${items.length ? items.map((x, i) => `<b data-k="q-${esc2(key(x))}" class="${o.cls && o.cls(x, i) || ""}">${esc2(fmt(x))}${i === 0 ? "<i>front</i>" : i === items.length - 1 ? "<i>back</i>" : ""}</b>`).join("") : "<em>empty</em>"}</div></div>`;
}
function scStack(frames, o = {}) {
  return `<div class="sc-st" role="img" aria-label="${esc2("Call stack: " + frames.map((f) => f.name).join(" then "))}">
    <span class="sc-ql">${esc2(o.label || "call stack")}</span>
    ${frames.length ? frames.slice().reverse().map((f, i) => `<div class="sc-fr ${i === 0 ? "top" : ""} ${f.cls || ""}" data-k="fr-${esc2(f.key || f.name)}"><code>${esc2(f.name)}</code><span>${esc2(f.note || (i === 0 ? "running" : "waiting"))}</span></div>`).join("") : "<em>empty</em>"}
  </div>`;
}
function scHeap(a, o = {}) {
  const n = a.length, depth = n ? Math.floor(Math.log2(n)) + 1 : 1, dy = 64, W = Math.max(1, 2 ** (depth - 1)) * 54 + 20, H = depth * dy + 10;
  const nodes = a.map((v, i) => {
    const d = Math.floor(Math.log2(i + 1)), first = 2 ** d - 1, slots = 2 ** d;
    return { id: i, x: 10 + (W - 20) * (i - first + 0.5) / slots, y: 28 + d * dy, t: String(v), sub: "[" + i + "]" };
  });
  const edges = [];
  for (let i = 1; i < n; i++) edges.push([Math.floor((i - 1) / 2), i, o.edge && o.edge(i) || ""]);
  const st = {};
  a.forEach((_, i) => st[i] = o.cls && o.cls[i] || "idle");
  const keys = o.keys || a.map((_, i) => "h" + i);
  return `<div class="sc-heap">${n ? alTreeSvg(nodes, edges, st, { w: W, h: H, r: 17, label: o.label || "Heap as a tree", max: Math.max(280, W * 1.1) }) : '<p class="iw-empty">empty heap</p>'}
    <p class="al-cap">the same heap, stored as an array: the children of index i are at 2i + 1 and 2i + 2</p>
    ${n ? alCells(a, { cls: Object.fromEntries(Object.entries(o.cls || {}).map(([k, c]) => [k, c === "active" ? "cur" : c === "done" ? "found" : c === "wait" ? "from" : c])), ptr: o.ptr || {}, keys, label: "Heap array" }) : ""}</div>`;
}
function scBits(n, o = {}) {
  const w = o.width || Math.max(4, (n >>> 0).toString(2).length), bits = [];
  for (let k = w - 1; k >= 0; k--) bits.push({ k, b: n >>> k & 1 });
  const hl = o.hl || {};
  return `<div class="sc-bits" role="img" aria-label="${esc2((o.name || "n") + " = " + n + " = " + bits.map((x) => x.b).join("") + " in binary")}">
    ${o.name ? `<span class="sc-bn">${esc2(o.name)}</span>` : ""}
    <div class="sc-br">${bits.map((x) => `<span class="sc-bit ${x.b ? "one" : ""} ${hl[x.k] || ""}" data-k="${esc2((o.key || "b") + x.k)}"><b>${x.b}</b><i>${2 ** x.k}</i></span>`).join("")}</div>
    <span class="sc-bv">= <b>${n}</b></span></div>`;
}
function scChip(key, label, value, cls) {
  return `<div class="sc-chip ${cls || ""}" data-k="${esc2(key)}"><span>${esc2(label)}</span><b>${esc2(String(value))}</b></div>`;
}
function scFly(list) {
  return list && list.length ? `<template class="sc-fx" data-fly="${esc2(JSON.stringify(list))}"></template>` : "";
}
function scFlyAll(el, old) {
  if (typeof dsReduce === "function" && dsReduce()) return;
  const box = el.getBoundingClientRect();
  el.querySelectorAll("template.sc-fx").forEach((t) => {
    let list;
    try {
      list = JSON.parse(t.dataset.fly);
    } catch (e) {
      return;
    }
    list.forEach((f, i) => {
      const find = (k) => el.querySelector(`[data-k="${CSS.escape(k)}"], [data-fx="${CSS.escape(k)}"]`);
      const B = find(f.to);
      if (!B) return;
      const A = find(f.from);
      const r0 = old && old[f.from] || A && A.getBoundingClientRect();
      if (!r0) return;
      const r1 = B.getBoundingClientRect();
      const tok = document.createElement("span");
      tok.className = "sc-token " + (f.cls || "");
      tok.textContent = f.text;
      tok.setAttribute("aria-hidden", "true");
      el.appendChild(tok);
      const w = tok.offsetWidth, h = tok.offsetHeight;
      const x0 = r0.left + r0.width / 2 - box.left - w / 2, y0 = r0.top + r0.height / 2 - box.top - h / 2;
      const x1 = r1.left + r1.width / 2 - box.left - w / 2, y1 = r1.top + r1.height / 2 - box.top - h / 2;
      const lift = Math.min(90, 30 + Math.hypot(x1 - x0, y1 - y0) * 0.25);
      tok.style.left = tok.style.top = "0px";
      const a = tok.animate([
        { transform: `translate(${x0}px, ${y0}px) scale(.7)`, opacity: 0 },
        { transform: `translate(${x0}px, ${y0}px) scale(1.1)`, opacity: 1, offset: 0.12 },
        { transform: `translate(${(x0 + x1) / 2}px, ${Math.min(y0, y1) - lift}px) scale(1.15)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${x1}px, ${y1}px) scale(1)`, opacity: 1, offset: 0.92 },
        { transform: `translate(${x1}px, ${y1}px) scale(.6)`, opacity: 0 }
      ], { duration: 900, delay: i * 140, easing: "cubic-bezier(.45,0,.25,1)", fill: "both" });
      a.onfinish = () => {
        tok.remove();
        if (B.isConnected && !(B instanceof SVGElement)) B.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 320, easing: DS_EASE });
      };
    });
  });
}
window.LR_SCENES = { fly: scFly, arcs: scArcs, wrap: scWrap, layout: scLayout, queue: scQueue, chip: scChip, stack: scStack, heap: scHeap, bits: scBits };
function alCells(a, o = {}) {
  const cls = Object.assign({}, o.cls || {}), ptr = o.ptr || {}, f = o.fmt || String;
  const inWin = (i) => /(^| )win( |$)/.test(cls[i] || "");
  a.forEach((_, i) => {
    if (inWin(i)) {
      if (!inWin(i - 1)) alAdd(cls, i, "ws");
      if (!inWin(i + 1)) alAdd(cls, i, "we");
    }
  });
  return `<div class="al-cells${o.small ? " sm" : ""}" style="--n:${a.length}" role="img" aria-label="${esc2(o.label || "List: " + a.map(f).join(", "))}">` + a.map((v, i) => `<div class="al-cell ${cls[i] || ""}"${o.keys ? ` data-k="${o.keys[i]}"` : ""}><span class="al-v">${esc2(f(v))}</span><span class="al-i">${o.noIdx ? "" : i}</span><span class="al-p">${(ptr[i] || []).map((p) => `<i>${esc2(p)}</i>`).join("")}</span></div>`).join("") + `</div>`;
}
var alAdd = (o, i, c) => {
  o[i] = o[i] ? o[i] + " " + c : c;
};
var alPtr = (o, i, p) => {
  (o[i] = o[i] || []).push(p);
};
function alTreeSvg(nodes, edges, st, o = {}) {
  const W = o.w, H = o.h, by = {};
  nodes.forEach((n) => by[n.id] = n);
  return `<svg class="al-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc2(o.label || "")}" style="max-width:${o.max || W}px">` + edges.map(([a, b, c]) => `<line class="al-e ${c || ""}" x1="${by[a].x}" y1="${by[a].y}" x2="${by[b].x}" y2="${by[b].y}"/>`).join("") + nodes.map((n) => `<g class="al-n ${st[n.id] || ""}" transform="translate(${n.x} ${n.y})"${o.fx ? ` data-fx="${esc2(o.fx + n.id)}"` : ""}><circle class="al-nd" cy="3" r="${o.r || 17}"/><circle r="${o.r || 17}"/><text dy="4">${esc2(n.t)}</text>${n.sub != null && n.sub !== "" ? `<text class="al-sub" dy="${(o.r || 17) + 15}">${esc2(n.sub)}</text>` : ""}</g>`).join("") + `</svg>`;
}

export {
  scArcs,
  scWrap,
  scLayout,
  scRO,
  scWatch,
  scQueue,
  scStack,
  scHeap,
  scBits,
  scChip,
  scFly,
  scFlyAll,
  alCells,
  alAdd,
  alPtr,
  alTreeSvg,
  dsAfter,
  dsNarrow,
  DS_ICON,
  dsReduce,
  DS_EASE,
  dsMorph,
  dsMorphNow,
  dsCodeHidden,
  dsTabKeys,
  IQ_RATES,
  IQ_RATE,
  IQ_ANS,
  iqJ,
  iqSet,
  nqWords,
  nqBm25,
  nqRrf,
  KIT_GUESS,
  kitGuessOn,
  kitQuizGuess,
  kitGuessGate
};
