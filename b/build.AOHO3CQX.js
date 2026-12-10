import {
  sdOpen
} from "./c.6UOBDIKQ.js";
import {
  SD_CONCEPTS
} from "./c.YFEUQ3I2.js";
import {
  SD_PROBLEMS
} from "./c.726DNYLB.js";
import "./c.DFV54LCO.js";

// src/js/24-build.js
import { $ as $5, esc as esc5, store as store4 } from "lr-shell";
import { PAGES, setMode as setMode3 } from "lr-shell";
import { toast as toast5 } from "lr-shell";
import { RIG_DWH_SCAN, RIG_GEO_CELLS as RIG_GEO_CELLS2, RIG_GLYPH as RIG_GLYPH3, RIG_KINDS as RIG_KINDS5, RIG_SEM_HIT, Rig as Rig4, RigModel as RigModel3, rigFmt as rigFmt6, rigState } from "lr-shell";

// src/js/24a-build-edit.js
import { $ as $2, esc as esc2 } from "lr-shell";
import { mode } from "lr-shell";
import { toast as toast2 } from "lr-shell";
import { RIG_GLYPH as RIG_GLYPH2, RIG_KINDS as RIG_KINDS2, RIG_SVG as RIG_SVG2, Rig as Rig2, rigFmt as rigFmt2 } from "lr-shell";

// src/js/24b-build-tools.js
import { $, esc, store } from "lr-shell";
import { toast } from "lr-shell";
import { RIG_GEO_CELLS, RIG_GLYPH, RIG_KINDS, RIG_SVG, Rig, rigFmt } from "lr-shell";
var BD_SAVED_KEY = "lr.build.saved";
var BD_SAVED_MAX = 40;
function bdToolButtons() {
  return `<button type="button" class="btn sm" id="bd-tidy" title="Arrange parts in columns, users on the left">Tidy</button>
    <button type="button" class="btn sm" id="bd-designs" aria-haspopup="dialog">Designs</button>
    <button type="button" class="btn sm" id="bd-export" aria-haspopup="menu">Export</button>
    <button type="button" class="btn sm" id="bd-reset" title="Start again with only the users (undo brings it back)">Reset</button>`;
}
function bdToolsBind() {
  $("#bd-tidy").onclick = () => bdTidy();
  $("#bd-reset").onclick = () => bdReset();
  $("#bd-designs").onclick = (e) => {
    const b = e.currentTarget.getBoundingClientRect();
    bdDesigns(b.left, b.bottom + 6);
  };
  $("#bd-export").onclick = (e) => {
    const b = e.currentTarget.getBoundingClientRect();
    bdMenu(b.left, b.bottom + 6, [
      { label: "Picture (SVG)", run: () => bdExportSvg() },
      { label: "Picture (PNG)", run: () => bdExportPng() },
      { label: "Design file (JSON)", run: () => bdExportJson() }
    ], "Export this design");
  };
  const q = $("#bd-pal-q");
  q.oninput = () => bdPalFilter(q.value);
  q.onkeydown = (e) => {
    if (e.key === "Enter") {
      const b = $("#bd-pal-in .bd-part:not([hidden])");
      if (b) {
        e.preventDefault();
        bdAdd(b.dataset.add);
      }
    } else if (e.key === "Escape" && q.value) {
      e.stopPropagation();
      q.value = "";
      bdPalFilter("");
    }
  };
  const R = bd.R;
  R.svg.addEventListener("pointerdown", (e) => {
    if (!e.shiftKey || e.button !== 0 || bd.link || !e.target.classList.contains("rig-bg")) return;
    e.stopPropagation();
    e.preventDefault();
    const p = Rig.toSvg(R, e.clientX, e.clientY);
    bd.marquee = { x0: p.x, y0: p.y, x1: p.x, y1: p.y };
    bdOverlay().insertAdjacentHTML("beforeend", '<rect class="bd-box" x="0" y="0" width="0" height="0"/>');
  }, true);
}
function bdOverlay() {
  let ov = bd.R.svg.querySelector(".bd-ov");
  if (!ov) {
    bdDecorate();
    ov = bd.R.svg.querySelector(".bd-ov");
  }
  return ov;
}
window.addEventListener("pointermove", (e) => {
  const M = bd.marquee;
  if (!M || !bd.R) return;
  const p = Rig.toSvg(bd.R, e.clientX, e.clientY);
  M.x1 = p.x;
  M.y1 = p.y;
  const r = bd.R.svg.querySelector(".bd-box");
  if (!r) return;
  r.setAttribute("x", Math.min(M.x0, M.x1));
  r.setAttribute("y", Math.min(M.y0, M.y1));
  r.setAttribute("width", Math.abs(M.x1 - M.x0));
  r.setAttribute("height", Math.abs(M.y1 - M.y0));
});
window.addEventListener("pointerup", () => {
  const M = bd.marquee;
  if (!M) return;
  const r = bd.R && bd.R.svg.querySelector(".bd-box");
  if (r) r.remove();
  const x0 = Math.min(M.x0, M.x1), x1 = Math.max(M.x0, M.x1), y0 = Math.min(M.y0, M.y1), y1 = Math.max(M.y0, M.y1);
  const ids = bd.B.nodes.filter((n) => n.x >= x0 && n.x <= x1 && n.y >= y0 && n.y <= y1).map((n) => n.id);
  setTimeout(() => bd.marquee = null, 0);
  if (ids.length) bdSelectMany(ids);
});
function bdPalFilter(t) {
  t = t.trim().toLowerCase();
  let shown = 0;
  const has = (txt) => (" " + txt.toLowerCase().replace(/[^a-z0-9 ]/g, " ")).includes(" " + t);
  $("#bd-pal-in").querySelectorAll(".bd-pal-g").forEach((g) => {
    let any = false;
    g.querySelectorAll(".bd-part").forEach((b) => {
      const K = RIG_KINDS[b.dataset.add];
      const on = !t || has(K.name + " " + K.short + " " + g.dataset.cat + " " + K.help);
      b.hidden = !on;
      if (on) {
        any = true;
        shown++;
      }
    });
    g.hidden = !any;
  });
  const none = $("#bd-pal-none");
  none.hidden = !!shown;
  none.textContent = shown ? "" : `No part matches “${t}”.`;
}
function bdToggleMulti(id) {
  let m = bd.multi.length ? bd.multi.slice() : bd.sel ? [bd.sel] : [];
  m = m.includes(id) ? m.filter((x) => x !== id) : m.concat(id);
  bdSelectMany(m);
}
function bdSelectMany(ids) {
  ids = ids.filter((id) => bd.B.nodes.some((n) => n.id === id));
  bd.esel = null;
  if (ids.length <= 1) {
    bd.multi = [];
    bd.sel = ids[0] || null;
  } else {
    bd.multi = ids;
    bd.sel = null;
  }
  bdMarkSel();
  bdSide();
}
function bdSelectConnected(id) {
  const seen = /* @__PURE__ */ new Set([id]), st = [id];
  while (st.length) {
    const x = st.pop();
    bd.B.edges.forEach(([a, b]) => {
      const y = a === x ? b : b === x ? a : null;
      if (y && !seen.has(y)) {
        seen.add(y);
        st.push(y);
      }
    });
  }
  bdSelectMany([...seen]);
}
function bdRemoveMany(ids) {
  const B = bd.B, kill = new Set(ids.filter((id) => B.nodes.some((n) => n.id === id && n.kind !== "client")));
  if (!kill.size) {
    toast("The users stay: every request starts there.");
    return 0;
  }
  bdCommit();
  B.nodes = B.nodes.filter((n) => !kill.has(n.id));
  B.edges = B.edges.filter(([a, b]) => !kill.has(a) && !kill.has(b));
  bd.multi = [];
  bd.sel = null;
  bd.esel = null;
  bdSave();
  bdRedraw();
  bdSide();
  bdTick();
  bdAnnounce(`Removed ${kill.size} part${kill.size > 1 ? "s" : ""}`);
  return kill.size;
}
function bdDuplicateMany(ids) {
  const B = bd.B, src = B.nodes.filter((n) => ids.includes(n.id) && n.kind !== "client");
  if (!src.length) return [];
  bdCommit();
  const map = {};
  src.forEach((n) => {
    const c = bdClean(n);
    c.id = bdNewId(n.kind);
    delete c.label;
    c.x = Math.min(BD_W - 40, n.x + 40);
    c.y = Math.min(BD_H - 70, n.y + 40);
    map[n.id] = c.id;
    B.nodes.push(c);
  });
  B.edges.filter(([a, b]) => map[a] && map[b]).forEach(([a, b]) => B.edges.push([map[a], map[b]]));
  bdSave();
  bdRedraw();
  bdSelectMany(Object.values(map));
  bdTick();
  bdAnnounce(`Duplicated ${src.length} parts`);
  return Object.values(map);
}
function bdAlign(how) {
  const ns = bd.B.nodes.filter((n) => bd.multi.includes(n.id));
  if (ns.length < 2) return;
  bdCommit();
  if (how === "row") {
    const y = Math.round(ns.reduce((s, n) => s + n.y, 0) / ns.length);
    ns.sort((a, b) => a.x - b.x);
    const x0 = ns[0].x, span = Math.max(ns[ns.length - 1].x - x0, (ns.length - 1) * 130), step = span / (ns.length - 1), start = Math.max(40, Math.min(x0, BD_W - 40 - span));
    ns.forEach((n, i) => {
      n.y = y;
      n.x = Math.round(Math.min(BD_W - 40, start + i * step));
    });
  } else {
    const x = Math.round(ns.reduce((s, n) => s + n.x, 0) / ns.length);
    ns.sort((a, b) => a.y - b.y);
    const y0 = ns[0].y, span = Math.max(ns[ns.length - 1].y - y0, (ns.length - 1) * 110), step = span / (ns.length - 1), start = Math.max(40, Math.min(y0, BD_H - 70 - span));
    ns.forEach((n, i) => {
      n.x = x;
      n.y = Math.round(Math.min(BD_H - 70, start + i * step));
    });
  }
  bdSave();
  bdRedraw();
}
function bdMultiSide(box) {
  const ns = bd.B.nodes.filter((n) => bd.multi.includes(n.id)), M = bd.M;
  const cost = ns.reduce((s, n) => s + (RIG_KINDS[n.kind].cost || 0) * (n.n || 1) * (n.kind === "sql" ? 1 + (n.replicas || 0) : 1) * (n.shards || 1), 0);
  box.innerHTML = `<h2>${ns.length} parts selected</h2>
    <ul class="bd-multi">${ns.map((n) => `<li><svg viewBox="-36 -30 72 60" aria-hidden="true" style="--k:${RIG_KINDS[n.kind].tint}" class="bd-glyph rig-n">${RIG_GLYPH[n.kind]}</svg><span>${esc(bdName(n))}${(n.n || 1) > 1 ? ` ×${n.n}` : ""}</span><b>${M && M.node[n.id] && n.kind !== "client" ? rigFmt.pct(Math.min(999, (M.node[n.id].util || 0) * 100)) : ""}</b></li>`).join("")}</ul>
    <p class="bd-muted">Together they cost ${rigFmt.usd(cost)} a month. Drag any of them to move the group; Shift-click adds or removes a part.</p>
    <div class="bd-act"><button type="button" class="btn sm" id="bd-m-row">Line up in a row</button><button type="button" class="btn sm" id="bd-m-col">Line up in a column</button></div>
    <div class="bd-act"><button type="button" class="btn sm" id="bd-m-dup">Duplicate</button><button type="button" class="btn sm bd-del" id="bd-m-del">Remove</button></div>`;
  $("#bd-m-row").onclick = () => bdAlign("row");
  $("#bd-m-col").onclick = () => bdAlign("col");
  $("#bd-m-dup").onclick = () => bdDuplicateMany(bd.multi);
  $("#bd-m-del").onclick = () => bdRemoveMany(bd.multi);
}
function bdTidy() {
  const B = bd.B;
  if (B.nodes.length < 2) return;
  const inDeg = {}, kids = {};
  B.nodes.forEach((n) => {
    inDeg[n.id] = 0;
    kids[n.id] = [];
  });
  B.edges.forEach(([a, b]) => {
    if (kids[a] && inDeg[b] != null) {
      kids[a].push(b);
      inDeg[b]++;
    }
  });
  const layer = {}, order = [], deg = Object.assign({}, inDeg), q = B.nodes.filter((n) => !deg[n.id]).sort((a, b) => (a.kind === "client" ? -1 : 0) - (b.kind === "client" ? -1 : 0)).map((n) => n.id);
  q.forEach((id) => layer[id] = 0);
  while (q.length) {
    const id = q.shift();
    order.push(id);
    kids[id].forEach((c) => {
      layer[c] = Math.max(layer[c] || 0, layer[id] + 1);
      if (--deg[c] === 0) q.push(c);
    });
  }
  const lone = B.nodes.filter((n) => n.kind !== "client" && !inDeg[n.id] && !kids[n.id].length);
  const maxL = Math.max(0, ...B.nodes.filter((n) => !lone.includes(n)).map((n) => layer[n.id] || 0));
  lone.forEach((n) => layer[n.id] = maxL + 1);
  const L = Math.max(...Object.values(layer)) + 1, cols = Array.from({ length: L }, () => []);
  B.nodes.forEach((n) => cols[layer[n.id]].push(n));
  bdCommit();
  const xs = (i) => L === 1 ? BD_W / 2 : Math.round(90 + i * (BD_W - 180) / (L - 1));
  const parents = (id) => B.edges.filter((e) => e[1] === id).map((e) => B.nodes.find((n) => n.id === e[0])).filter(Boolean);
  cols.forEach((col, i) => {
    col.forEach((n) => {
      const ps = parents(n.id);
      n._k = ps.length ? ps.reduce((s, p) => s + p.y, 0) / ps.length : n.y;
    });
    col.sort((a, b) => a._k - b._k || a.y - b.y);
    const c = col.length, gap = Math.min(150, (BD_H - 150) / Math.max(1, c)), mid = (BD_H - 30) / 2;
    col.forEach((n, j) => {
      n.x = xs(i);
      n.y = Math.round(Math.max(50, Math.min(BD_H - 80, mid + (j - (c - 1) / 2) * gap)));
      delete n._k;
    });
  });
  bdSave();
  bdRedraw();
  bdAnnounce("Layout tidied");
}
function bdReset() {
  const B = bd.B;
  if (B.nodes.length === 1 && !B.edges.length) return;
  bdCommit();
  const u = B.nodes.find((n) => n.kind === "client");
  B.nodes = [Object.assign(bdClean(u), { x: 90, y: 280 })];
  B.edges = [];
  bd.sel = null;
  bd.esel = null;
  bd.multi = [];
  bdSave();
  bdRedraw();
  bdSide();
  bdTick();
  toast("Back to just the users. Undo brings the design back.");
}
function bdBottleneck(M) {
  if (!bd.R) return;
  const ov = bd.R.svg.querySelector(".bd-ov");
  if (!ov) return;
  let g = ov.querySelector(".bd-bn");
  if (!g) {
    g = document.createElementNS(RIG_SVG, "g");
    g.setAttribute("class", "bd-bn");
    ov.prepend(g);
  }
  let top = null, tu = 0;
  bd.B.nodes.forEach((n) => {
    if (n.kind === "client" || n.kind === "monitor") return;
    const r = M.node[n.id];
    if (!r) return;
    const dead2 = (n.down || 0) >= (n.n || 1) && r.offered > 0.5, u = dead2 ? 99 : r.util || 0;
    if (u >= 0.85 && u > tu) {
      tu = u;
      top = n;
    }
  });
  if (!top || bd.link) {
    g.innerHTML = "";
    return;
  }
  const dead = tu === 99, txt = dead ? "Down: requests fail here" : `Bottleneck · ${Math.round(tu * 100)}% busy`, w = txt.length * 6.3 + 18;
  g.innerHTML = `<g transform="translate(${top.x},${top.y - 54})" class="${dead || tu > 1 ? "bad" : "warn"}"><rect x="${-w / 2}" y="-11" width="${w}" height="22" rx="11"/><text text-anchor="middle" y="4">${esc(txt)}</text></g>`;
}
function bdSaved() {
  try {
    const L = JSON.parse(store.get(BD_SAVED_KEY) || "[]");
    return Array.isArray(L) ? L : [];
  } catch (e) {
    return [];
  }
}
function bdDesignNow() {
  const B = bd.B;
  return { nodes: B.nodes.map(bdClean), edges: B.edges.map((e) => [...e]), rps: B.rpsBase || B.rps, reads: B.reads };
}
function bdSaveAs(name) {
  name = String(name || "").trim().slice(0, 60);
  if (!name) {
    toast("Give the design a name first.");
    return false;
  }
  const L = bdSaved(), i = L.findIndex((d2) => d2.name.toLowerCase() === name.toLowerCase());
  const d = Object.assign({ name, at: (/* @__PURE__ */ new Date()).toISOString() }, bdDesignNow());
  if (i >= 0) L[i] = d;
  else L.unshift(d);
  if (L.length > BD_SAVED_MAX) {
    toast(`You can keep ${BD_SAVED_MAX} designs here. Delete one first, or download this one as a file.`);
    return false;
  }
  try {
    store.set(BD_SAVED_KEY, JSON.stringify(L));
  } catch (e) {
    toast("This browser refused to store the design (storage is full). Download it as a file instead.");
    return false;
  }
  toast(i >= 0 ? `Updated “${name}”.` : `Saved “${name}” in this browser.`);
  return true;
}
function bdCheckDesign(d) {
  if (!d || !Array.isArray(d.nodes) || !Array.isArray(d.edges)) return { err: "This is not a playground design file." };
  const ids = /* @__PURE__ */ new Set(), nodes = [];
  for (const n of d.nodes) {
    if (!n || typeof n.id !== "string" || !/^[A-Za-z0-9_-]{1,40}$/.test(n.id) || !RIG_KINDS[n.kind] || ids.has(n.id)) return { err: `Part ${n && typeof n.id === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(n.id) ? "“" + n.id + "”" : ""} is not valid (unknown kind, repeated id or an id with characters other than letters, digits, - and _).` };
    ids.add(n.id);
    const c = { id: n.id, kind: n.kind, x: Math.max(40, Math.min(BD_W - 40, +n.x || 100)), y: Math.max(40, Math.min(BD_H - 70, +n.y || 100)) };
    ["n", "replicas", "shards"].forEach((k) => {
      if (n[k] != null) c[k] = Math.max(k === "replicas" ? 0 : 1, Math.min(k === "n" ? BD_MAX_N : 16, Math.round(+n[k] || 1)));
    });
    if (n.hit != null) c.hit = Math.max(0, Math.min(0.99, +n.hit || 0));
    if (n.kind === "ratelimit" && n.cap) c.cap = Math.max(250, Math.min(5e4, Math.round(+n.cap / 250) * 250));
    if (n.kind === "ext" && n.cap) c.cap = Math.max(100, Math.min(2e4, Math.round(+n.cap / 100) * 100));
    if (n.kind === "ws" && n.poll) c.poll = Math.max(1, Math.min(60, Math.round(+n.poll) || 5));
    if (n.kind === "stream") {
      if (n.win) c.win = Math.max(1, Math.min(60, Math.round(+n.win) || 10));
      if (BD_KEYS.includes(+n.keys)) c.keys = +n.keys;
    }
    if (n.kind === "auth" && n.mode === "token") c.mode = "token";
    const ix = (v, list) => list.includes(+v) ? +v : null, clampI = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v) || a));
    if (n.kind === "cron") {
      if (ix(n.jobs, BD_JOBS) != null) c.jobs = +n.jobs;
      if (n.spread) c.spread = true;
    }
    if (n.kind === "breaker" && n.fallback) c.fallback = true;
    if (n.kind === "registry" && n.ttl) c.ttl = clampI(n.ttl, 1, 30);
    if (n.kind === "geo") {
      if (n.cell != null) c.cell = clampI(n.cell, 0, RIG_GEO_CELLS.length - 1);
      if (n.radius) c.radius = clampI(n.radius, 1, 20);
      if (ix(n.density, BD_DENS) != null) c.density = +n.density;
    }
    if (n.kind === "dwh") {
      if (n.part) c.part = true;
      if (ix(n.olap, BD_OLAP) != null) c.olap = +n.olap;
    }
    const one = (key, field) => {
      const v = n[field || key];
      const o = BD_AI[key].find(([x]) => String(x) === String(v));
      if (o) c[field || key] = o[0];
    };
    if (n.kind === "gpu") ["model", "gpu", "tp", "bits", "prompt", "output"].forEach((k) => one(k));
    if (n.kind === "vector") {
      one("vectors");
      one("dims");
      one("vbits", "bits");
    }
    if (n.kind === "embed") one("enc", "model");
    if (n.kind === "guard") one("tokens");
    if (n.kind === "semcache" && n.hit != null) c.hit = Math.max(0, Math.min(0.99, +n.hit || 0));
    if (typeof n.label === "string") c.label = n.label.slice(0, 40);
    nodes.push(c);
  }
  if (!nodes.some((n) => n.kind === "client")) return { err: "The design has no users, so no traffic would enter it." };
  const keep = bd.B;
  bd.B = { nodes, edges: [] };
  let dropped = 0;
  d.edges.forEach((e) => {
    if (Array.isArray(e) && bdCanLink(e[0], e[1]).ok) bd.B.edges.push([e[0], e[1]]);
    else dropped++;
  });
  const out = bd.B;
  bd.B = keep;
  return { design: { nodes: out.nodes, edges: out.edges, rps: Math.max(100, Math.min(2e5, +d.rps || 1e3)), reads: [0.5, 0.9, 0.99].includes(+d.reads) ? +d.reads : 0.9 }, dropped };
}
function bdOpenDesign(d, label) {
  const v = bdCheckDesign(d);
  if (v.err) {
    toast(v.err);
    return false;
  }
  bdCommit();
  const B = bd.B;
  B.nodes = v.design.nodes;
  B.edges = v.design.edges;
  B.rps = B.rpsBase = v.design.rps;
  B.reads = v.design.reads;
  bd.sel = null;
  bd.esel = null;
  bd.multi = [];
  bd.scen = null;
  bd.hist = [];
  bdSave();
  renderBuild();
  toast(`Opened ${label}.${v.dropped ? ` ${v.dropped} wire${v.dropped > 1 ? "s" : ""} broke the routing rules and ${v.dropped > 1 ? "were" : "was"} left out.` : ""}`);
  return true;
}
function bdDesigns(cx, cy) {
  bdMenuClose();
  bd.menuFrom = document.activeElement;
  const m = document.createElement("div");
  m.id = "bd-menu";
  m.className = "bd-menu bd-designs";
  m.setAttribute("role", "dialog");
  m.setAttribute("aria-label", "Saved designs");
  const draw = () => {
    const L = bdSaved();
    m.innerHTML = `<p class="bd-menu-h">Save this design in this browser</p>
      <form class="bd-save"><input class="bd-menu-q" id="bd-save-n" maxlength="60" placeholder="Name, for example Flash sale v2" aria-label="Design name" required><button type="submit" class="btn sm">Save</button></form>
      <p class="bd-menu-h">Saved designs</p>
      ${L.length ? `<ul class="bd-saved">${L.map((d, i) => `<li><button type="button" class="bd-open" data-i="${i}"><span>${esc(d.name)}</span><em>${d.nodes.length} parts · ${esc(new Date(d.at).toLocaleDateString(void 0, { day: "numeric", month: "short" }))}</em></button><button type="button" class="bd-x" data-del="${i}" aria-label="Delete ${esc(d.name)}">×</button></li>`).join("")}</ul>` : '<p class="bd-muted bd-pad">Nothing saved yet.</p>'}
      <hr><button type="button" id="bd-file" role="menuitem"><span>Open a design file…</span></button><input type="file" id="bd-file-in" accept=".json,application/json" hidden>`;
    m.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      if (bdSaveAs($("#bd-save-n").value)) draw();
    };
    m.querySelectorAll(".bd-open").forEach((b) => b.onclick = () => {
      const d = bdSaved()[+b.dataset.i];
      bdMenuClose();
      bdOpenDesign(d, `“${d.name}”`);
    });
    m.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => {
      if (b.dataset.sure !== "1") {
        b.dataset.sure = "1";
        b.textContent = "Delete?";
        b.classList.add("sure");
        return;
      }
      const L2 = bdSaved();
      const [gone] = L2.splice(+b.dataset.del, 1);
      store.set(BD_SAVED_KEY, JSON.stringify(L2));
      toast(`Deleted “${gone.name}”.`);
      draw();
    });
    $("#bd-file").onclick = () => $("#bd-file-in").click();
    $("#bd-file-in").onchange = (e) => {
      const f = e.target.files[0];
      if (!f) return;
      f.text().then((t) => {
        let d;
        try {
          d = JSON.parse(t);
        } catch (x) {
          toast("That file is not valid JSON.");
          return;
        }
        bdMenuClose();
        bdOpenDesign(d.design || d, `“${f.name}”`);
      });
    };
    const n = $("#bd-save-n");
    if (n) n.focus();
  };
  document.body.append(m);
  draw();
  bdMenuPlace(m, cx, cy);
  m.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      bdMenuClose();
    }
  });
}
function bdDownload(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4e3);
}
function bdFileName(ext) {
  return `architecture-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.${ext}`;
}
function bdExportJson() {
  bdDownload(new Blob([JSON.stringify({ kind: "learnersroom-architecture", version: 1, design: bdDesignNow() }, null, 2)], { type: "application/json" }), bdFileName("json"));
}
function bdSvgString() {
  const R = bd.R, src = R.svg;
  const marked = [...src.querySelectorAll(".bd-sel, .bd-esel")];
  marked.forEach((el) => el.classList.add("bd-unsel"));
  marked.forEach((el) => el.classList.remove("bd-sel", "bd-esel"));
  const clone = src.cloneNode(true);
  const A = [src, ...src.querySelectorAll("*")], C = [clone, ...clone.querySelectorAll("*")];
  clone.querySelectorAll(".bd-ports, .bd-ov, .bd-hit, .rig-pk > *").forEach((x) => x.setAttribute("data-drop", ""));
  const props = ["fill", "fill-opacity", "stroke", "stroke-width", "stroke-opacity", "stroke-dasharray", "stroke-linecap", "stroke-linejoin", "opacity", "font-family", "font-size", "font-weight", "paint-order", "display", "visibility"];
  A.forEach((el, i) => {
    const cs = getComputedStyle(el), c = C[i];
    c.setAttribute("style", props.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(";"));
    c.removeAttribute("class");
    c.removeAttribute("tabindex");
    c.removeAttribute("role");
  });
  clone.querySelectorAll("[data-drop]").forEach((x) => x.remove());
  marked.forEach((el) => {
    el.classList.remove("bd-unsel");
  });
  bdMarkSel();
  const xs = bd.B.nodes.map((n) => n.x), ys = bd.B.nodes.map((n) => n.y);
  const x0 = Math.min(...xs) - 90, y0 = Math.min(...ys) - 80, w = Math.max(...xs) - Math.min(...xs) + 180, h = Math.max(...ys) - Math.min(...ys) + 190;
  const M = bd.M, cap = M ? `${rigFmt.rps(bd.B.rps)} requests a second · ${Math.round(bd.B.reads * 100)}% reads · p95 ${rigFmt.ms(M.p95)} · ${rigFmt.pct(M.errPct)} failed · about ${rigFmt.usd(M.cost)} a month (Learners Room teaching model)` : "";
  clone.setAttribute("viewBox", `${x0} ${y0} ${w} ${h + 28}`);
  clone.setAttribute("width", Math.round(w));
  clone.setAttribute("height", Math.round(h + 28));
  clone.setAttribute("xmlns", RIG_SVG);
  clone.removeAttribute("style");
  const bg = getComputedStyle($("#bd-rig")).backgroundColor, ink = getComputedStyle(document.body).color;
  clone.insertAdjacentHTML("afterbegin", `<rect x="${x0}" y="${y0}" width="${w}" height="${h + 28}" fill="${bg}"/>`);
  const t = document.createElementNS(RIG_SVG, "text");
  t.setAttribute("x", x0 + 16);
  t.setAttribute("y", y0 + h + 14);
  t.style.font = `500 12px ${getComputedStyle(document.body).fontFamily}`;
  t.style.fill = ink;
  t.style.opacity = ".7";
  t.textContent = cap;
  clone.appendChild(t);
  return { svg: new XMLSerializer().serializeToString(clone), w: Math.round(w), h: Math.round(h + 28) };
}
function bdExportSvg() {
  const S = bdSvgString();
  bdDownload(new Blob([S.svg], { type: "image/svg+xml" }), bdFileName("svg"));
}
function bdExportPng() {
  const S = bdSvgString(), img = new Image(), url = URL.createObjectURL(new Blob([S.svg], { type: "image/svg+xml" }));
  img.onload = () => {
    const c = document.createElement("canvas"), k = 2;
    c.width = S.w * k;
    c.height = S.h * k;
    const x = c.getContext("2d");
    x.scale(k, k);
    x.drawImage(img, 0, 0, S.w, S.h);
    URL.revokeObjectURL(url);
    c.toBlob((b) => {
      if (b) bdDownload(b, bdFileName("png"));
      else toast("The browser could not draw the picture. Try SVG instead.");
    }, "image/png");
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    toast("The browser could not draw the picture. Try SVG instead.");
  };
  img.src = url;
}
window.LR_BUILD = Object.assign(window.LR_BUILD || {}, { selectMany: bdSelectMany, removeMany: bdRemoveMany, duplicateMany: bdDuplicateMany, align: bdAlign, tidy: bdTidy, reset: bdReset, saveAs: bdSaveAs, saved: bdSaved, open: bdOpenDesign, check: bdCheckDesign, svg: bdSvgString });

// src/js/24a-build-edit.js
var BD_PORTS = [["r", 40, 0], ["l", -40, 0], ["t", 0, -34], ["b", 0, 64]];
var BD_STORE = ["sql", "nosql", "blob"];
var BD_HISTORY = 100;
function bdNewId(kind) {
  let id;
  do
    id = kind + "-" + Math.random().toString(36).slice(2, 6);
  while (bd.B.nodes.some((n) => n.id === id));
  return id;
}
function bdName(id) {
  const n = typeof id === "string" ? bd.B.nodes.find((x) => x.id === id) : id;
  return n ? n.label || RIG_KINDS2[n.kind].name : String(id);
}
function bdSends(n) {
  return !["monitor", "search", "ext", "blob", "geo", "dwh", "registry", "gpu", "vector", "embed", "guard"].includes(n.kind);
}
var BD_AI_CALLED = ["gpu", "vector", "embed", "guard", "semcache"];
var BD_COMPUTE = ["web", "app", "worker"];
var BD_DATA = ["sql", "nosql", "blob", "search", "geo"];
var BD_STREAM_TO = ["sql", "nosql", "blob", "search", "geo", "dwh", "cache", "queue", "kafka"];
function bdSendsWhy(n) {
  return n.kind === "gpu" ? "A GPU model server answers the prompts it is sent. It does not send requests on; the app server that called it does the rest." : n.kind === "vector" ? "A vector store answers nearest-neighbour searches. It does not send requests on; whatever embeds documents (an app server or a worker) writes to it." : n.kind === "embed" ? "The embedding service turns text into a vector and hands it back to the caller. It does not send requests on." : n.kind === "guard" ? "The guardrail scores text and hands the verdict back to the caller, which decides what to do. It does not send requests on." : n.kind === "geo" ? "A geo index answers nearby searches. Whatever updates locations (an app server or a worker) writes to it." : n.kind === "dwh" ? "A warehouse answers reports. Loads arrive from a stream processor or a worker; it does not send requests on." : n.kind === "registry" ? "The registry only receives heartbeats and lookups. Wire services to it; nothing is routed through it." : n.kind === "search" ? "A search index answers queries. It does not send requests on; whatever writes documents to it (an app server or an indexing worker) keeps it up to date." : n.kind === "ext" ? "This is someone else's service. It answers your calls; it does not send requests into your system." : n.kind === "monitor" ? "The metrics and logs collector only receives telemetry. Nothing is routed through it." : n.kind === "blob" ? "Object storage answers reads by URL. It does not send requests anywhere." : `A database answers queries; it does not send requests on. To react to new writes, have an app server or worker publish to a queue.`;
}
function bdCanLink(a, b, edges) {
  const B = bd.B, E = edges || B.edges, na = B.nodes.find((x) => x.id === a), nb = B.nodes.find((x) => x.id === b);
  if (!na || !nb) return { ok: false, why: "That part is no longer in the design." };
  if (a === b) return { ok: false, why: "A part cannot send requests to itself." };
  if (nb.kind === "client") return { ok: false, why: "Requests start at the users; nothing sends requests to them." };
  if (!bdSends(na)) return { ok: false, why: bdSendsWhy(na) };
  if (nb.kind === "monitor") {
  } else if ((na.kind === "sql" || na.kind === "nosql") && nb.kind !== "cdc") return { ok: false, why: `A database answers queries; it does not send requests on. To publish its changes, connect it to a Change data capture part.` };
  else if (nb.kind === "cdc" && !["sql", "nosql"].includes(na.kind)) return { ok: false, why: `${bdName(nb)} reads a database's commit log. Connect it from a SQL or NoSQL database.` };
  else if (na.kind === "cdc" && !["kafka", "queue"].includes(nb.kind)) return { ok: false, why: `${bdName(na)} publishes change events to a log or queue. Connect it to Kafka or a queue.` };
  else if (nb.kind === "cron") return { ok: false, why: `${bdName(nb)} starts work on its own timetable; nothing sends requests to it.` };
  else if (na.kind === "cron" && !["queue", "kafka", "web", "app", "worker"].includes(nb.kind)) return { ok: false, why: `${bdName(na)} hands its jobs to a queue or to the servers that run them.` };
  else if (nb.kind === "registry" && !BD_COMPUTE.includes(na.kind)) return { ok: false, why: `Services use ${bdName(nb)}: connect it from the app servers, web servers or workers that call other services.` };
  else if (nb.kind === "breaker" && !BD_COMPUTE.includes(na.kind)) return { ok: false, why: `A circuit breaker lives in the caller: connect it from the app server, web server or worker that makes the calls.` };
  else if (na.kind === "breaker" && !["ext", ...BD_COMPUTE].includes(nb.kind)) return { ok: false, why: `${bdName(na)} guards calls to another service or an outside API. Connect it to that.` };
  else if (na.kind === "breaker" && E.some(([x, y]) => x === a && y !== b)) return { ok: false, why: `${bdName(na)} already guards one dependency. Use one breaker per dependency.` };
  else if (nb.kind === "dwh" && ![...BD_COMPUTE, "stream"].includes(na.kind)) return { ok: false, why: `Reports reach ${bdName(nb)} from a reports server, and loads from a worker or stream processor.` };
  else if ((na.kind === "queue" || na.kind === "kafka") && !["worker", "app", "web", "stream"].includes(nb.kind)) return { ok: false, why: `${bdName(na)} is read by consumers. Connect it to a worker, an app server or a stream processor, which then writes where it needs to.` };
  else if (na.kind === "cache" && !BD_DATA.includes(nb.kind)) return { ok: false, why: `${bdName(na)} passes its misses to the place the data really lives: a database, a search index or object storage.` };
  else if (na.kind === "stream" && !BD_STREAM_TO.includes(nb.kind)) return { ok: false, why: `${bdName(na)} writes its results to a store, a cache, a search index or another log. It does not call services.` };
  else if (nb.kind === "stream" && !["queue", "kafka"].includes(na.kind)) return { ok: false, why: `${bdName(nb)} reads events from a log or queue. Send them to Kafka or a queue first, and connect that to it.` };
  else if (nb.kind === "gpu" && ![...BD_COMPUTE, "semcache"].includes(na.kind)) return { ok: false, why: `${bdName(nb)} is called by your app servers or workers (or answers a semantic cache's misses). Connect it from one of those.` };
  else if (BD_AI_CALLED.includes(nb.kind) && nb.kind !== "gpu" && !BD_COMPUTE.includes(na.kind)) return { ok: false, why: `${bdName(nb)} is called by the app server or worker handling the request. Connect it from one of those.` };
  else if (na.kind === "semcache" && nb.kind !== "gpu") return { ok: false, why: `${bdName(na)} passes the questions it has no answer for to the model. Connect it to a GPU model server.` };
  else if (nb.kind === "ext" && !["web", "app", "worker", "breaker"].includes(na.kind)) return { ok: false, why: `Only your servers and workers call ${bdName(nb)}: connect it from an app server, a web server or a worker.` };
  if (E.some(([x, y]) => x === a && y === b)) return { ok: false, why: "Those two are already connected." };
  if (E.some(([x, y]) => x === b && y === a)) return { ok: false, why: `${bdName(nb)} already sends requests to ${bdName(na)}. Reverse that wire instead if the direction is wrong.` };
  const seen = /* @__PURE__ */ new Set(), st = [b];
  while (st.length) {
    const x = st.pop();
    if (x === a) return { ok: false, why: "That would send requests round in a circle." };
    if (seen.has(x)) continue;
    seen.add(x);
    E.forEach(([p, q]) => {
      if (p === x) st.push(q);
    });
  }
  return { ok: true };
}
function bdSnap() {
  return JSON.stringify({ nodes: bd.B.nodes.map(bdClean), edges: bd.B.edges });
}
function bdCommit() {
  bd.undo.push(bdSnap());
  if (bd.undo.length > BD_HISTORY) bd.undo.shift();
  bd.redo = [];
  bdHistUI();
}
function bdRestore(json) {
  const S = JSON.parse(json), B = bd.B;
  B.nodes = S.nodes;
  B.edges = S.edges;
  if (bd.sel && !B.nodes.some((n) => n.id === bd.sel)) bd.sel = null;
  if (bd.esel && !B.edges.some((e) => e.join(">") === bd.esel)) bd.esel = null;
  bdSave();
  bdRedraw();
  bdSide();
  bdTick();
  bdHistUI();
}
function bdUndo() {
  if (!bd.undo.length) return false;
  bd.redo.push(bdSnap());
  bdRestore(bd.undo.pop());
  bdAnnounce("Undone");
  return true;
}
function bdRedo() {
  if (!bd.redo.length) return false;
  bd.undo.push(bdSnap());
  bdRestore(bd.redo.pop());
  bdAnnounce("Redone");
  return true;
}
function bdHistUI() {
  const u = $2("#bd-undo"), r = $2("#bd-redo");
  if (u) u.disabled = !bd.undo.length;
  if (r) r.disabled = !bd.redo.length;
}
function bdAnnounce(t) {
  const el = $2("#bd-live");
  if (el) {
    el.textContent = "";
    setTimeout(() => el.textContent = t, 30);
  }
}
function bdUnlink(key) {
  const [a, b] = key.split(">"), B = bd.B;
  if (!B.edges.some((e) => e[0] === a && e[1] === b)) return false;
  bdCommit();
  B.edges = B.edges.filter((e) => !(e[0] === a && e[1] === b));
  if (bd.esel === key) bd.esel = null;
  bdSave();
  bdRedraw();
  bdSide();
  bdTick();
  bdAnnounce(`Disconnected ${bdName(a)} from ${bdName(b)}`);
  return true;
}
function bdReverse(key) {
  const [a, b] = key.split(">"), B = bd.B, rest = B.edges.filter((e) => !(e[0] === a && e[1] === b));
  const v = bdCanLink(b, a, rest);
  if (!v.ok) {
    toast2(v.why);
    return false;
  }
  bdCommit();
  B.edges = rest.concat([[b, a]]);
  bd.esel = b + ">" + a;
  bdSave();
  bdRedraw();
  bdSide();
  bdTick();
  return true;
}
function bdRewire(key, from, to) {
  const [a, b] = key.split(">"), B = bd.B, rest = B.edges.filter((e) => !(e[0] === a && e[1] === b));
  if (from === a && to === b) return true;
  const v = bdCanLink(from, to, rest);
  if (!v.ok) {
    toast2(v.why);
    return false;
  }
  bdCommit();
  B.edges = rest.concat([[from, to]]);
  bd.esel = from + ">" + to;
  bd.sel = null;
  bdSave();
  bdRedraw();
  bdSide();
  bdTick();
  return true;
}
function bdDuplicate(id) {
  const B = bd.B, n = B.nodes.find((x) => x.id === id);
  if (!n || n.kind === "client") return null;
  bdCommit();
  const c = bdClean(n);
  c.id = bdNewId(n.kind);
  delete c.label;
  c.x = Math.min(BD_W - 40, n.x + 36);
  c.y = Math.min(BD_H - 70, n.y + 36);
  B.nodes.push(c);
  bd.sel = c.id;
  bd.esel = null;
  bdSave();
  bdRedraw();
  bdSide();
  bdTick();
  bdAnnounce(`Added a copy of ${bdName(n)}`);
  return c.id;
}
function bdDecorate() {
  const R = bd.R;
  if (!R) return;
  const defs = R.svg.querySelector("defs");
  if (!defs.querySelector("#bd-arrow")) defs.insertAdjacentHTML("beforeend", `<marker id="bd-arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto"><path class="bd-arrow" d="M0 1.2L9 5 0 8.8z"/></marker><marker id="bd-arrow-on" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" orient="auto"><path class="bd-arrow on" d="M0 1.2L9 5 0 8.8z"/></marker>`);
  if (!R.svg.querySelector(".bd-ov")) R.svg.insertAdjacentHTML("beforeend", '<g class="bd-ov"><path class="bd-prev" d="" hidden/><g class="bd-ends"></g></g>');
  R.gW.querySelectorAll(".rig-w").forEach((g) => {
    const base = g.querySelector(".rig-w-base"), [a, b] = g.dataset.e.split(">");
    base.setAttribute("marker-end", "url(#bd-arrow)");
    const hit = document.createElementNS(RIG_SVG2, "path");
    hit.setAttribute("class", "bd-hit");
    hit.setAttribute("d", base.getAttribute("d"));
    g.appendChild(hit);
    g.setAttribute("tabindex", "0");
    g.setAttribute("role", "button");
    g.setAttribute("aria-label", `Wire from ${bdName(a)} to ${bdName(b)}`);
    g.addEventListener("click", (e) => {
      if (bd.link || R.moved) return;
      e.stopPropagation();
      bdEdgePick(g.dataset.e);
    });
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        bdEdgePick(g.dataset.e);
      }
    });
    g.addEventListener("pointerenter", () => g.classList.add("bd-hov"));
    g.addEventListener("pointerleave", () => g.classList.remove("bd-hov"));
  });
  R.gN.querySelectorAll(".rig-n").forEach((g) => {
    const n = bd.B.nodes.find((x) => x.id === g.dataset.id);
    if (!n || !bdSends(n)) return;
    g.insertAdjacentHTML("beforeend", `<g class="bd-ports">${BD_PORTS.map(([s, x, y]) => `<g class="rig-port" data-side="${s}" transform="translate(${x},${y})"><circle class="bd-port-hit" r="13"/><circle class="bd-port" r="5"/></g>`).join("")}</g>`);
    g.querySelectorAll(".rig-port").forEach((p) => p.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      e.preventDefault();
      Rig2.tipHide(R);
      bdMenuClose();
      bdLinkStart({ fixed: n.id, src: true, x0: e.clientX, y0: e.clientY, port: p.dataset.side });
    }));
  });
  bdEdgeMark();
}
function bdEdgePick(key) {
  bd.esel = bd.esel === key ? null : key;
  bd.sel = null;
  bd.multi = [];
  bdMarkSel();
  bdSide();
}
function bdEdgeMark() {
  const R = bd.R;
  if (!R) return;
  R.gW.querySelectorAll(".rig-w").forEach((g) => {
    const on = g.dataset.e === bd.esel;
    g.classList.toggle("bd-esel", on);
    const b2 = g.querySelector(".rig-w-base");
    if (b2) b2.setAttribute("marker-end", on ? "url(#bd-arrow-on)" : "url(#bd-arrow)");
  });
  const ends = R.svg.querySelector(".bd-ends");
  if (!ends) return;
  const w = bd.esel && R.wires[bd.esel];
  if (!w || bd.link) {
    ends.innerHTML = "";
    return;
  }
  const p = w.querySelector(".rig-w-base"), L = p.getTotalLength(), s = p.getPointAtLength(0), t = p.getPointAtLength(L), [a, b] = bd.esel.split(">");
  ends.innerHTML = [["src", s, a], ["dst", t, b]].map(([k, pt, id]) => `<g class="bd-end" data-end="${k}" transform="translate(${pt.x.toFixed(1)},${pt.y.toFixed(1)})" tabindex="-1" aria-label="${k === "src" ? "Move the start" : "Move the end"} of this wire"><circle class="bd-port-hit" r="13"/><circle class="bd-port" r="6"/></g>`).join("");
  ends.querySelectorAll(".bd-end").forEach((h) => h.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    bdLinkStart(h.dataset.end === "dst" ? { fixed: a, src: true, rewire: bd.esel, x0: e.clientX, y0: e.clientY } : { fixed: b, src: false, rewire: bd.esel, x0: e.clientX, y0: e.clientY });
  }));
}
function bdEdgeSide(box) {
  const [a, b] = bd.esel.split(">"), M = bd.M, e = M && M.edge[bd.esel] || { rate: 0, fail: 0 }, na = bd.B.nodes.find((x) => x.id === a), nb = bd.B.nodes.find((x) => x.id === b);
  box.innerHTML = `<h2>Wire</h2><p class="bd-edge-h"><b>${esc2(bdName(na))}</b><svg class="ico" viewBox="0 0 24 24" aria-label="sends requests to"><path d="M5 12h14M13 6l6 6-6 6"/></svg><b>${esc2(bdName(nb))}</b></p>
    <dl class="bd-facts bd-facts2"><div><dt>Carrying now</dt><dd>${rigFmt2.rps(e.rate)}/s</dd></div><div><dt>Failing at ${esc2(bdName(nb))}</dt><dd>${rigFmt2.rps(e.fail)}/s</dd></div></dl>
    <p class="bd-help">${esc2(bdEdgeRule(na, nb))}</p>
    <div class="bd-act"><button type="button" class="btn sm" id="bd-rev-w">Reverse direction</button><button type="button" class="btn sm bd-del" id="bd-del-w">Delete wire</button></div>
    <p class="bd-muted">Drag either end handle onto another part to move that end.</p>`;
  $2("#bd-rev-w").onclick = () => bdReverse(bd.esel);
  $2("#bd-del-w").onclick = () => bdUnlink(bd.esel);
}
function bdEdgeRule(na, nb) {
  const k = na.kind, t = nb.kind, sibs = bd.B.edges.filter((e) => e[0] === na.id && bd.B.nodes.find((x) => x.id === e[1]).kind !== "monitor").length;
  if (t === "registry") return `${bdName(na)} sends a heartbeat every second and looks up live instances of the services it calls, so it stops calling dead ones after the registry's health-check interval.`;
  if (k === "cdc") return `Every committed write in the database becomes an event on this wire. Nothing here is on a user's path: if it backs up, data downstream lags.`;
  if (t === "cdc") return `The capture process reads the commit log: each committed write, once. It adds no work to the user's request.`;
  if (k === "cron") return `Jobs leave ${bdName(na)} ${na.spread ? "spread evenly over each minute" : "all at the top of each minute, in one burst"}.`;
  if (k === "breaker") return `Calls pass through while ${bdName(nb)} is healthy. When more than half fail, the breaker opens and ${na.fallback ? "answers with a fallback" : "fails them at once"}, and nothing travels this wire.`;
  if (t === "dwh") return k === "stream" || k === "worker" ? `Rows are loaded into the warehouse here.` : `The share of reads that are reports goes to the warehouse instead of the production database.`;
  if (t === "geo") return `Reads are nearby searches${bd.B.edges.some((e) => e[0] === na.id && bd.B.nodes.find((x) => x.id === e[1]).kind === "cache") ? " that the cache misses" : ""}; writes are location updates.`;
  if (t === "monitor") return `A copy of every request ${bdName(na)} serves arrives here as a log line and metrics. It is not on the users' path: if the collector falls behind, telemetry is lost and users are not affected.`;
  if (k === "cache" || k === "cdn") return `${bdName(na)} answers its hit rate of reads itself. Only misses and writes travel this wire${sibs > 1 ? `, split evenly over its ${sibs} wires` : ""}.`;
  if (k === "app" || k === "web" || k === "worker") {
    if (t === "cache") return `Reads go to the cache first. Writes skip it unless there is no database or queue wired up.`;
    if (t === "sql" || t === "nosql") return `Writes land here${bd.B.edges.some((e) => e[0] === na.id && ["queue", "kafka"].includes(bd.B.nodes.find((x) => x.id === e[1]).kind)) ? " only if there is no queue; this app has one, so writes go there" : " unless a queue is wired up"}. Reads come here only when there is no cache.`;
    if (t === "queue" || t === "kafka") return `Every write becomes a job on this queue, so the caller gets an answer as soon as it is queued.`;
    if (t === "blob") return `About 5% of reads fetch a file from object storage.`;
    if (t === "search") return `Reads are queries to the index${bd.B.edges.some((e) => e[0] === na.id && bd.B.nodes.find((x) => x.id === e[1]).kind === "cache") ? " when the cache misses" : ""}. Writes are indexed here too, unless they go to a queue first.`;
    if (t === "ext") return `Every write ${bdName(na)} does calls this provider once, and waits for its answer. Reads do not call it.`;
    return `Requests are split evenly over this part's other wires.`;
  }
  if (k === "ws") return `Reads are "anything new?" checks, answered over the open connections, so none travel this wire. Only messages (writes) go on.`;
  if (k === "auth") return na.mode === "token" ? `Every request passes on. Callers check the signed tokens themselves; only sign-ins and refreshes are handled by ${bdName(na)}.` : `Every request passes on once ${bdName(na)} has looked up its session.`;
  if (k === "stream") return `One result per key that changed in each ${na.win || 10} s window travels this wire, not one write per event.`;
  if (k === "queue" || k === "kafka") return `Consumers pull jobs at their own pace. When jobs arrive faster than they can take them, the backlog grows.`;
  return sibs > 1 ? `Requests are split evenly over the ${sibs} wires leaving ${bdName(na)}.` : `Everything ${bdName(na)} serves goes down this wire.`;
}
function bdAnchor(n, side) {
  const p = BD_PORTS.find((x) => x[0] === side);
  return p ? { x: n.x + p[1], y: n.y + p[2] } : { x: n.x, y: n.y };
}
function bdLinkStart(L) {
  const R = bd.R;
  L.moved = false;
  L.target = null;
  bd.link = L;
  if (L.rewire) {
    R.wires[L.rewire] && R.wires[L.rewire].classList.add("bd-ghost");
    R.svg.querySelector(".bd-ends").innerHTML = "";
  }
  const rest = L.rewire ? bd.B.edges.filter((e) => e.join(">") !== L.rewire) : null;
  L.ok = {};
  L.why = {};
  bd.B.nodes.forEach((n) => {
    if (n.id === L.fixed) return;
    const v = L.src ? bdCanLink(L.fixed, n.id, rest) : bdCanLink(n.id, L.fixed, rest);
    L.ok[n.id] = v.ok;
    if (!v.ok) L.why[n.id] = v.why;
  });
  R.gN.querySelectorAll(".rig-n").forEach((g) => {
    const id = g.dataset.id;
    g.classList.toggle("bd-from", id === L.fixed);
    if (id !== L.fixed) {
      g.classList.toggle("bd-ok", !!L.ok[id]);
      g.classList.toggle("bd-no", !L.ok[id]);
    }
  });
  $2("#bd-rig").classList.add("linking");
  bdHint();
}
function bdLinkMove(cx, cy) {
  const L = bd.link, R = bd.R;
  if (!L) return;
  if (!L.moved && Math.abs(cx - L.x0) + Math.abs(cy - L.y0) > 6) L.moved = true;
  const p = Rig2.toSvg(R, cx, cy), F = bd.B.nodes.find((n) => n.id === L.fixed);
  let tid = null;
  const el = document.elementFromPoint(cx, cy), g = el && el.closest && el.closest("#bd-rig .rig-n");
  if (g && g.dataset.id !== L.fixed) tid = g.dataset.id;
  else {
    let best = 64;
    bd.B.nodes.forEach((n) => {
      if (n.id === L.fixed) return;
      const d2 = Math.hypot(n.x - p.x, n.y - p.y);
      if (d2 < best) {
        best = d2;
        tid = n.id;
      }
    });
  }
  bdLinkTarget(tid);
  const T = tid && bd.B.nodes.find((n) => n.id === tid);
  const pv = R.svg.querySelector(".bd-prev");
  let d;
  if (T && L.ok[tid]) d = L.src ? Rig2.path(F, T) : Rig2.path(T, F);
  else {
    const A = L.port ? bdAnchor(F, L.port) : F;
    d = L.src ? bdFree(A, p) : bdFree(p, A);
  }
  pv.setAttribute("d", d);
  pv.removeAttribute("hidden");
  pv.classList.toggle("snap", !!(T && L.ok[tid]));
  pv.classList.toggle("bad", !!(T && !L.ok[tid]));
  pv.setAttribute("marker-end", "url(#bd-arrow-on)");
  const why = $2("#bd-why"), sb = $2("#bd-rig").getBoundingClientRect();
  if (T && !L.ok[tid]) {
    why.textContent = L.why[tid];
    why.hidden = false;
    why.style.transform = `translate(${Math.round(Math.min(sb.width - 280, Math.max(8, cx - sb.left + 14)))}px,${Math.round(Math.max(8, cy - sb.top + 16))}px)`;
  } else why.hidden = true;
}
function bdFree(A, B) {
  const mx = (A.x + (B.x - A.x) / 2).toFixed(1), f = (v) => v.toFixed(1);
  return `M${f(A.x)} ${f(A.y)}C${mx} ${f(A.y)} ${mx} ${f(B.y)} ${f(B.x)} ${f(B.y)}`;
}
function bdLinkTarget(tid) {
  const L = bd.link;
  if (L.target === tid) return;
  L.target = tid;
  bd.R.gN.querySelectorAll(".rig-n").forEach((g) => g.classList.toggle("bd-snap", g.dataset.id === tid && !!L.ok[tid]));
}
function bdLinkEnd(cx, cy) {
  const L = bd.link;
  if (!L) return;
  const tid = L.target, p = cx == null ? null : Rig2.toSvg(bd.R, cx, cy);
  bdLinkClear();
  if (tid && L.ok[tid]) {
    if (L.rewire) {
      const [a, b] = L.rewire.split(">");
      L.src ? bdRewire(L.rewire, a, tid) : bdRewire(L.rewire, tid, b);
    } else {
      L.src ? bdLink(L.fixed, tid) : bdLink(tid, L.fixed);
      bdAnnounce(`Connected ${bdName(L.src ? L.fixed : tid)} to ${bdName(L.src ? tid : L.fixed)}`);
    }
    return;
  }
  if (tid) {
    toast2(L.why[tid]);
    bdEdgeMark();
    return;
  }
  if (p && !L.rewire && L.src) {
    bdPartMenu(cx, cy, { x: p.x, y: p.y, from: L.fixed });
    return;
  }
  bdEdgeMark();
}
function bdLinkClear() {
  const R = bd.R;
  bd.link = null;
  if (!R) return;
  const pv = R.svg.querySelector(".bd-prev");
  if (pv) {
    pv.setAttribute("hidden", "");
    pv.setAttribute("d", "");
  }
  R.gN.querySelectorAll(".rig-n").forEach((g) => g.classList.remove("bd-ok", "bd-no", "bd-snap", "bd-from"));
  R.gW.querySelectorAll(".bd-ghost").forEach((g) => g.classList.remove("bd-ghost"));
  const why = $2("#bd-why");
  if (why) why.hidden = true;
  const rig = $2("#bd-rig");
  if (rig) rig.classList.remove("linking");
  bdHint();
}
function bdLinkCancel() {
  if (!bd.link) return;
  bdLinkClear();
  bdEdgeMark();
  bdAnnounce("Connection cancelled");
}
function bdHint() {
  const h = $2("#bd-hint");
  if (!h) return;
  const L = bd.link;
  h.textContent = L ? L.rewire ? "Drop the end on the part it should connect to. Esc cancels." : L.kbd ? `Connecting from ${bdName(L.fixed)}: arrow keys choose a part, Enter connects, Esc cancels.` : L.src ? `Drop on a highlighted part to send ${bdName(L.fixed)}'s requests there, or on empty canvas to add a new part. Esc cancels.` : "Drop on the part that should send requests here." : "Drag from a dot on a part to another part to connect them. Right-click for more.";
}
function bdLinkKeys() {
  const id = bd.sel;
  if (!id) return;
  const n = bd.B.nodes.find((x) => x.id === id);
  if (!n || !bdSends(n)) {
    toast2(n ? bdSendsWhy(n) : "Select a part first.");
    return;
  }
  bdLinkStart({ fixed: id, src: true, kbd: true, x0: 0, y0: 0, moved: true });
  const L = bd.link;
  L.list = bd.B.nodes.filter((x) => L.ok[x.id]).sort((p, q) => p.x - q.x || p.y - q.y).map((x) => x.id);
  if (!L.list.length) {
    bdLinkClear();
    toast2(`Nothing in the design can take requests from ${bdName(n)} yet. Add a part first.`);
    return;
  }
  L.i = 0;
  bdLinkKbdShow();
}
function bdLinkKbdShow() {
  const L = bd.link, id = L.list[L.i], F = bd.B.nodes.find((n) => n.id === L.fixed), T = bd.B.nodes.find((n) => n.id === id);
  bdLinkTarget(id);
  const pv = bd.R.svg.querySelector(".bd-prev");
  pv.setAttribute("d", Rig2.path(F, T));
  pv.removeAttribute("hidden");
  pv.classList.add("snap");
  pv.setAttribute("marker-end", "url(#bd-arrow-on)");
  bdAnnounce(`${bdName(T)}. Enter to connect.`);
}
function bdMenuClose() {
  const m = $2("#bd-menu");
  if (m) {
    m.remove();
    if (bd.menuFrom && document.contains(bd.menuFrom)) bd.menuFrom.focus({ preventScroll: true });
    bd.menuFrom = null;
  }
}
function bdMenu(cx, cy, items, head) {
  bdMenuClose();
  bd.menuFrom = document.activeElement;
  const m = document.createElement("div");
  m.id = "bd-menu";
  m.className = "bd-menu";
  m.setAttribute("role", "menu");
  m.innerHTML = (head ? `<p class="bd-menu-h">${esc2(head)}</p>` : "") + items.map((it, i) => it === "-" ? "<hr>" : `<button type="button" role="menuitem" data-i="${i}" ${it.off ? "disabled" : ""}><span>${esc2(it.label)}</span>${it.key ? `<kbd>${esc2(it.key)}</kbd>` : ""}</button>`).join("");
  document.body.append(m);
  bdMenuPlace(m, cx, cy);
  m.querySelectorAll("[data-i]").forEach((b) => b.onclick = () => {
    const it = items[+b.dataset.i];
    bdMenuClose();
    it.run();
  });
  bdMenuKeys(m);
  const first = m.querySelector("button:not([disabled])");
  if (first) first.focus();
}
function bdMenuPlace(m, cx, cy) {
  const w = m.offsetWidth, h = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(innerWidth - w - 8, cx)) + "px";
  m.style.top = Math.max(8, Math.min(innerHeight - h - 8, cy)) + "px";
}
function bdMenuKeys(m) {
  m.addEventListener("keydown", (e) => {
    const bs = [...m.querySelectorAll("button:not([disabled])")], i = bs.indexOf(document.activeElement);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      (bs[(i + 1) % bs.length] || bs[0]).focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      (bs[(i - 1 + bs.length) % bs.length] || bs[0]).focus();
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      bdMenuClose();
    } else if (e.key === "Tab") {
      e.preventDefault();
    }
  });
}
function bdPartMenu(cx, cy, at) {
  bdMenuClose();
  bd.menuFrom = document.activeElement;
  const from = at.from && bd.B.nodes.find((n) => n.id === at.from);
  const m = document.createElement("div");
  m.id = "bd-menu";
  m.className = "bd-menu bd-pick";
  m.setAttribute("role", "dialog");
  m.setAttribute("aria-label", "Add a part");
  m.innerHTML = `<p class="bd-menu-h">${from ? `Add a part that ${esc2(bdName(from))} sends to` : "Add a part here"}</p><input type="search" class="bd-menu-q" placeholder="Search parts" aria-label="Search parts"><div class="bd-menu-l" role="listbox" aria-label="Parts"></div>`;
  document.body.append(m);
  const q = m.querySelector("input"), list = m.querySelector(".bd-menu-l");
  const okFor = (k) => !from || bdKindOk(from, k);
  const draw = () => {
    const t = q.value.trim().toLowerCase();
    const has = (txt) => (" " + txt.toLowerCase()).includes(" " + t);
    const score = (k) => {
      if (!t) return 1;
      const K = RIG_KINDS2[k];
      return has(K.name + " " + K.short) ? 3 : has(bdCat(k)) ? 2 : has(K.help.replace(/[^a-z ]/gi, " ")) ? 1 : 0;
    };
    const ks = BD_PALETTE.filter((k) => okFor(k) && score(k) > 0).sort((a, b) => score(b) - score(a));
    list.innerHTML = ks.length ? ks.map((k, i) => `<button type="button" role="option" data-k="${k}" aria-selected="${i === 0}"><svg viewBox="-36 -30 72 60" aria-hidden="true" style="--k:${RIG_KINDS2[k].tint}" class="bd-glyph rig-n">${RIG_GLYPH2[k]}</svg><span>${esc2(RIG_KINDS2[k].name)}</span></button>`).join("") : `<p class="bd-muted">No part matches “${esc2(q.value)}”.</p>`;
    list.querySelectorAll("[data-k]").forEach((b) => b.onclick = () => pick(b.dataset.k));
  };
  const pick = (k) => {
    bdMenuClose();
    const keep = bd.sel;
    bd.sel = null;
    bdAdd(k, Math.max(40, Math.min(BD_W - 40, at.x)), Math.max(40, Math.min(BD_H - 70, at.y)), false);
    const id = bd.sel;
    if (from) {
      const v = bdCanLink(from.id, id);
      if (v.ok) {
        bd.B.edges.push([from.id, id]);
        bdSave();
        bdRedraw();
        bdSide();
        bdTick();
        bdAnnounce(`Added ${RIG_KINDS2[k].name}, connected from ${bdName(from)}`);
      }
    } else if (!id) bd.sel = keep;
  };
  q.oninput = draw;
  draw();
  bdMenuPlace(m, cx, cy);
  m.addEventListener("keydown", (e) => {
    const bs = [...list.querySelectorAll("[data-k]")], i = bs.findIndex((b) => b.getAttribute("aria-selected") === "true");
    const sel = (j) => {
      bs.forEach((b, x) => b.setAttribute("aria-selected", String(x === j)));
      if (bs[j]) bs[j].scrollIntoView({ block: "nearest" });
    };
    if (e.key === "ArrowDown") {
      e.preventDefault();
      sel(Math.min(bs.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      sel(Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (bs[i]) pick(bs[i].dataset.k);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      bdMenuClose();
    }
  });
  q.focus();
}
function bdKindOk(from, k) {
  if (k === "client" || k === "cron" || !bdSends(from)) return false;
  if (k === "monitor") return true;
  if (from.kind === "semcache") return k === "gpu";
  if (k === "gpu") return [...BD_COMPUTE, "semcache"].includes(from.kind);
  if (BD_AI_CALLED.includes(k)) return BD_COMPUTE.includes(from.kind);
  if (from.kind === "sql" || from.kind === "nosql") return k === "cdc";
  if (k === "cdc") return false;
  if (from.kind === "cdc") return ["kafka", "queue"].includes(k);
  if (from.kind === "cron") return ["queue", "kafka", ...BD_COMPUTE].includes(k);
  if (k === "registry" || k === "breaker") return BD_COMPUTE.includes(from.kind);
  if (from.kind === "breaker") return ["ext", ...BD_COMPUTE].includes(k);
  if (k === "dwh") return [...BD_COMPUTE, "stream"].includes(from.kind);
  if (from.kind === "queue" || from.kind === "kafka") return ["worker", "app", "web", "stream"].includes(k);
  if (from.kind === "cache") return BD_DATA.includes(k);
  if (from.kind === "stream") return BD_STREAM_TO.includes(k);
  if (k === "stream") return false;
  if (k === "ext") return ["web", "app", "worker", "breaker"].includes(from.kind);
  return true;
}
function bdCat(k) {
  return { dns: "networking", cdn: "networking caching", lb: "networking", gateway: "networking security", firewall: "security", web: "compute", app: "compute", worker: "compute", cache: "caching", sql: "storage database", nosql: "storage database", blob: "storage", queue: "messaging", kafka: "messaging stream", search: "storage search elasticsearch index", ws: "networking realtime websocket push chat", stream: "messaging stream flink aggregate window", auth: "security login session token jwt", ext: "external third party provider payment email push sms", cron: "compute scheduler cron timer jobs", breaker: "reliability circuit breaker fallback resilience", registry: "networking service discovery registry consul", cdc: "messaging change data capture debezium outbox", geo: "storage geo location nearby geohash quadtree", dwh: "storage data warehouse analytics reports olap bigquery" }[k] || "";
}
function bdNodeMenu(id, cx, cy) {
  const n = bd.B.nodes.find((x) => x.id === id);
  if (!n) return;
  if (!bd.multi.includes(id)) bd.multi = [];
  bd.sel = id;
  bd.esel = null;
  bdMarkSel();
  bdSide();
  if (bd.multi.length > 1) {
    bdMenu(cx, cy, [
      { label: `Duplicate ${bd.multi.length} parts`, key: "Ctrl D", run: () => bdDuplicateMany(bd.multi) },
      { label: "Line up in a row", run: () => bdAlign("row") },
      { label: "Line up in a column", run: () => bdAlign("col") },
      { label: `Remove ${bd.multi.length} parts`, key: "Del", run: () => bdRemoveMany(bd.multi) }
    ], `${bd.multi.length} parts selected`);
    return;
  }
  const dead = (n.down || 0) >= (n.n || 1), user = n.kind === "client";
  bdMenu(cx, cy, [
    { label: "Connect to…", key: "C", off: !bdSends(n), run: () => bdLinkKeys() },
    { label: "Add a part after this…", off: !bdSends(n), run: () => bdPartMenu(cx, cy, { x: Math.min(BD_W - 40, n.x + 170), y: n.y, from: n.id }) },
    "-",
    { label: "Duplicate", key: "Ctrl D", off: user, run: () => bdDuplicate(id) },
    { label: "Select everything connected", run: () => bdSelectConnected(id) },
    { label: dead ? "Bring it back" : "Kill one instance", off: user, run: () => {
      n.down = dead ? 0 : (n.down || 0) + 1;
      bdTick();
      bdSide();
    } },
    { label: "Remove", key: "Del", off: user, run: () => bdRemove(id) }
  ], bdName(n));
}
function bdEdgeMenu(key, cx, cy) {
  const [a, b] = key.split(">");
  bd.esel = key;
  bd.sel = null;
  bdMarkSel();
  bdSide();
  bdMenu(cx, cy, [
    { label: "Reverse direction", run: () => bdReverse(key) },
    { label: "Delete wire", key: "Del", run: () => bdUnlink(key) }
  ], `${bdName(a)} → ${bdName(b)}`);
}
function bdCanvasMenu(cx, cy) {
  const p = Rig2.toSvg(bd.R, cx, cy);
  bdMenu(cx, cy, [
    { label: "Add a part here…", run: () => bdPartMenu(cx, cy, { x: p.x, y: p.y }) },
    { label: "Select all", key: "Ctrl A", run: () => bdSelectMany(bd.B.nodes.map((n) => n.id)) },
    { label: "Tidy the layout", run: () => bdTidy() },
    "-",
    { label: "Undo", key: "Ctrl Z", off: !bd.undo.length, run: bdUndo },
    { label: "Redo", key: "Ctrl Shift Z", off: !bd.redo.length, run: bdRedo },
    "-",
    { label: "Fit to view", key: "0", run: () => Rig2.setView(bd.R, bd.R.base) }
  ]);
}
function bdEditBind() {
  const R = bd.R, rig = $2("#bd-rig");
  $2("#bd-undo").onclick = bdUndo;
  $2("#bd-redo").onclick = bdRedo;
  bdHistUI();
  bdHint();
  rig.insertAdjacentHTML("beforeend", '<div class="bd-why" id="bd-why" role="status" hidden></div><p class="sr-only" id="bd-live" aria-live="polite"></p>');
  R.svg.addEventListener("pointerdown", (e) => {
    if (bd.link && !bd.link.kbd && bd.link.sticky) {
      e.stopPropagation();
      e.preventDefault();
      bdLinkMove(e.clientX, e.clientY);
      bdLinkEnd(e.clientX, e.clientY);
    }
  }, true);
  R.svg.addEventListener("click", (e) => {
    if (R.moved || bd.link || bd.marquee) return;
    if (e.target.classList.contains("rig-bg") && (bd.sel || bd.esel || bd.multi.length)) {
      bd.sel = null;
      bd.esel = null;
      bd.multi = [];
      bdMarkSel();
      bdSide();
    }
  });
  R.svg.addEventListener("contextmenu", (e) => {
    if (bd.link) {
      e.preventDefault();
      bdLinkCancel();
      return;
    }
    const g = e.target.closest(".rig-n"), w = e.target.closest(".rig-w");
    e.preventDefault();
    Rig2.tipHide(R);
    if (g) bdNodeMenu(g.dataset.id, e.clientX, e.clientY);
    else if (w) bdEdgeMenu(w.dataset.e, e.clientX, e.clientY);
    else bdCanvasMenu(e.clientX, e.clientY);
  });
}
window.addEventListener("pointermove", (e) => {
  if (bd.link && !bd.link.kbd) bdLinkMove(e.clientX, e.clientY);
});
window.addEventListener("pointerup", (e) => {
  const L = bd.link;
  if (!L || L.kbd || L.sticky) return;
  if (!L.moved && !L.rewire) {
    L.sticky = true;
    bdAnnounce("Now click the part to connect to");
    return;
  }
  bdLinkEnd(e.clientX, e.clientY);
});
window.addEventListener("pointerdown", (e) => {
  const m = $2("#bd-menu");
  if (m && !m.contains(e.target)) bdMenuClose();
}, true);
window.addEventListener("blur", () => {
  if (bd.link && !bd.link.kbd) bdLinkCancel();
});
window.addEventListener("pointercancel", () => {
  if (bd.link && !bd.link.kbd && !bd.link.sticky) bdLinkCancel();
});
window.addEventListener("pointerdown", (e) => {
  if (bd.link && bd.link.sticky && bd.R && !bd.R.svg.contains(e.target)) bdLinkCancel();
}, true);
document.addEventListener("keydown", (e) => {
  if (mode !== "build" || !bd.R) return;
  const typing = e.target.closest && e.target.closest("input, textarea, select, [contenteditable]");
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if ($2("#bd-menu") || $2("#ws-keysbox")) return;
  if (bd.link && bd.link.kbd) {
    const L = bd.link;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      L.i = (L.i + 1) % L.list.length;
      bdLinkKbdShow();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      L.i = (L.i - 1 + L.list.length) % L.list.length;
      bdLinkKbdShow();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      bdLinkEnd();
    } else if (e.key === "Escape" || e.key === "Tab") {
      e.preventDefault();
      bdLinkCancel();
    }
    return;
  }
  if (e.key === "Escape") {
    if (bd.link) {
      e.preventDefault();
      bdLinkCancel();
    } else if (bd.sel || bd.esel || bd.multi.length) {
      bd.sel = null;
      bd.esel = null;
      bd.multi = [];
      bdMarkSel();
      bdSide();
    }
    return;
  }
  if (typing) return;
  if (mod && k === "z" && !e.shiftKey) {
    e.preventDefault();
    bdUndo();
  } else if (mod && (k === "y" || k === "z" && e.shiftKey)) {
    e.preventDefault();
    bdRedo();
  } else if (mod && k === "d") {
    if (bd.multi.length > 1) {
      e.preventDefault();
      bdDuplicateMany(bd.multi);
    } else if (bd.sel) {
      e.preventDefault();
      bdDuplicate(bd.sel);
    }
  } else if (mod && k === "a") {
    e.preventDefault();
    bdSelectMany(bd.B.nodes.map((n) => n.id));
  } else if (!mod && !e.altKey && (e.key === "Delete" || e.key === "Backspace")) {
    if (bd.multi.length > 1) {
      e.preventDefault();
      bdRemoveMany(bd.multi);
    } else if (bd.esel) {
      e.preventDefault();
      bdUnlink(bd.esel);
    } else if (bd.sel) {
      e.preventDefault();
      bdRemove(bd.sel);
    }
  } else if (!mod && !e.altKey && k === "c" && bd.sel) {
    e.preventDefault();
    bdLinkKeys();
  } else if (e.key === "ContextMenu" || e.shiftKey && e.key === "F10") {
    const g = e.target.closest && e.target.closest("#bd-rig .rig-n, #bd-rig .rig-w");
    if (!g) return;
    e.preventDefault();
    const b = g.getBoundingClientRect();
    g.classList.contains("rig-n") ? bdNodeMenu(g.dataset.id, b.right, b.top) : bdEdgeMenu(g.dataset.e, b.left + b.width / 2, b.top + b.height / 2);
  }
});

// src/js/24c-challenge-engine.js
import { RIG_KINDS as RIG_KINDS3, RIG_TIMEOUT, RigModel, rigFmt as rigFmt3, rigTopo } from "lr-shell";

// src/js/gen/challenges.js
var CH_DATA = [{ "id": "url-shortener", "title": "Design a URL shortening service", "level": "easy", "order": 1, "minutes": 35, "experience": ["entry", "mid"], "topics": ["Read-heavy APIs", "Caching", "Key-value data"], "concepts": ["load balancing", "caching", "replication", "unique ids"], "lessons": ["problem:url-shortener", "concept:caching"], "brief": "People paste a long link and get a short one, like sho.rt/x7Kp2. Anyone who opens the short link is sent to the long one with an HTTP redirect. Marketing campaigns put these links on posters and in emails, so one link can be opened millions of times in an hour while new links are created far less often. Design the service behind it.", "functional": ["Create a short link for a long URL and return it in the response.", "Opening a short link redirects to the original URL.", "A short link keeps working for years once created."], "nonfunctional": ["Redirects feel instant: p95 under 150 ms including the trip over the internet.", "Redirects keep working when an app server dies, and through the daily peak.", "Every new link is stored durably before the service answers.", "The database must keep headroom at the peak (under 70% busy), because it is the hardest part to grow."], "limits": "The simulator checks capacity, latency, availability, routing and cost. It does not generate the short codes themselves, so collisions and code length are left to the interview questions and the reference.", "hints": ["Start from the numbers: 4,000 requests a second, 99% of them redirects. Which part would see all of those reads if nothing stood in front of it?", "A redirect looks up one short code and returns one URL. That answer never changes, so it can be kept in memory and reused.", "Put a cache between the app servers and the database, and give the app tier enough instances that losing one still leaves room for the peak of 12,000 a second.", "One database primary is a single point of failure. A read replica lets reads continue and gives a standby to promote."], "traffic": { "rps": 4e3, "peak": 12e3, "spike": 2e4, "reads": 0.99, "storage": "About 100 million new links a year at roughly 500 bytes each: about 50 GB a year, 250 GB over five years.", "p95": 150, "p99": 400, "availability": "99.9% for redirects", "budget": 3e3 }, "check": [{ "id": "fast", "label": "Redirects answer in 150 ms or less at p95 under normal traffic", "scen": "normal", "metric": "p95", "op": "<=", "value": 150, "fix": "Find the busiest part on the redirect path: waiting time grows quickly past 80% busy. Keep hot links in memory so most redirects skip the database." }, { "id": "normal-avail", "label": "99.9% of requests succeed under normal traffic", "scen": "normal", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Some part on the path is dropping requests. Check the per-part bars for anything over 100%." }, { "id": "peak-avail", "label": "99.5% of requests succeed at the 12,000 a second peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.5, "fix": "Size every tier for the peak, not the average. App servers handle about 1,200 a second each in this model." }, { "id": "peak-db", "label": "The database stays under 70% busy at the peak", "scen": "peak", "metric": "util:sql", "op": "<=", "value": 0.7, "fix": "Reads dominate. Answer them from a cache, or spread them over read replicas, so the primary keeps headroom." }, { "id": "stored", "label": "Every new link is stored in a database before the answer", "scen": "normal", "metric": "writes_stored", "op": ">=", "value": 0.999, "fix": "Make sure the app servers have a wire to a database. Writes that only reach a cache are lost when it restarts." }, { "id": "app-fail", "label": "99.9% of requests still succeed when an app server dies", "scen": "appfail", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Losing one instance must leave enough capacity. Run more than one app server, with spare room." }, { "id": "budget", "label": "Costs no more than $3,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 3e3, "fix": "Look for idle parts: many instances at low utilisation cost money and add nothing." }], "reference": { "summary": "A load balancer spreads redirects over a small pool of stateless app servers. A Redis cache answers about 95% of lookups from memory; misses and every new link go to Postgres, which has a read replica as a standby.", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280, "label": "Users" }, { "id": "lb", "kind": "lb", "x": 260, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 450, "y": 280, "n": 14 }, { "id": "cache", "kind": "cache", "x": 650, "y": 170, "hit": 0.95 }, { "id": "db", "kind": "sql", "x": 850, "y": 280, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"]], "decisions": ["Cache first: redirects are 99% of traffic and a link's target never changes, so a cache entry never goes stale. At a 95% hit rate the database sees about 600 reads a second at the peak instead of 12,000.", "Stateless app servers behind a load balancer: any server can answer any redirect, so adding or losing one changes capacity, not correctness. Fourteen instances carry the 12,000 a second peak with one to spare.", "Writes go straight to Postgres: a new link must survive a restart before the user gets it back. At about 40 a second, one primary has plenty of room.", "A read replica: if the primary dies, the replica is promoted, and meanwhile the cache keeps answering most redirects."], "tradeoffs": ["A 301 (permanent) redirect lets browsers cache the answer and cuts load further, but you lose click counts. A 302 keeps every click visible to you.", "Generating codes from a counter is simple and collision-free but predictable; random codes need a collision check on insert.", "A key-value store would scale writes further, but at 40 writes a second Postgres is simpler and gives you unique constraints for free."], "flow": [{ "node": "users", "say": "A phone opens sho.rt/x7Kp2." }, { "node": "lb", "say": "The load balancer picks a healthy app server." }, { "node": "app", "say": "The app server asks the cache for code x7Kp2." }, { "node": "cache", "say": "Hit: the long URL is in memory (0.8 ms). On a miss the cache falls through to Postgres." }, { "node": "db", "say": "Only misses and new links reach Postgres." }, { "node": "users", "say": "The app answers 302 with the long URL; the browser follows it." }] }, "alt": [{ "name": "Read replicas instead of a cache", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280 }, { "id": "lb", "kind": "lb", "x": 260, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 450, "y": 280, "n": 14 }, { "id": "db", "kind": "sql", "x": 700, "y": 280, "replicas": 4 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "db"]] }], "bad": [{ "name": "One app server and one database", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280 }, { "id": "app", "kind": "app", "x": 400, "y": 280 }, { "id": "db", "kind": "sql", "x": 700, "y": 280 }], "edges": [["users", "app"], ["app", "db"]] }, { "name": "Cache with no database behind it", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280 }, { "id": "lb", "kind": "lb", "x": 260, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 450, "y": 280, "n": 14 }, { "id": "cache", "kind": "cache", "x": 700, "y": 280, "n": 2 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"]] }] }, { "id": "text-sharing", "title": "Design a text-sharing service", "level": "easy", "order": 2, "minutes": 35, "experience": ["entry", "mid"], "topics": ["Read-heavy APIs", "Object storage", "Caching"], "concepts": ["object storage", "cdn", "caching", "load balancing"], "lessons": ["concept:object-storage"], "brief": "Developers paste a log file, a stack trace or a config snippet and get a link to share with a colleague. A paste can be up to 10 MB, most are read a handful of times, and a few go viral when someone posts the link in a big chat channel. Pastes can expire. Design the service that stores pastes and serves them back.", "functional": ["Create a paste (up to 10 MB of text) and get a short link back.", "Open a link to read the paste.", "A paste can have an expiry time, after which it is gone."], "nonfunctional": ["Reading a paste takes 200 ms or less at p95.", "Paste bodies live in object storage; only small metadata goes in the database, which keeps it small and fast.", "The service survives a cold start of its caches, the loss of an app server, and a database failure with at most a short blip.", "Every new paste is stored durably before the link is returned."], "limits": "The simulator does not model payload size: a 10 MB paste costs the same per request as a 1 KB one. Bandwidth and expiry cleanup are discussed in the reference instead.", "hints": ["Reads are 90% of traffic at 1,500 a second, rising to 5,000 at the peak. Where should a 10 MB body live: a database row, or somewhere built for files?", "Object storage holds the bodies cheaply and durably; the database keeps only the key, owner and expiry for each paste.", "Popular pastes are read over and over. A cache (or a CDN in front of everything) answers those without touching the database.", "After a cache restart every read misses at once. Make sure the database can survive that moment, or that the app tier has room to wait."], "traffic": { "rps": 1500, "peak": 5e3, "spike": 8e3, "reads": 0.9, "storage": "About 1 million pastes a day, averaging 10 KB: about 10 GB a day, 3.6 TB a year, almost all of it in object storage.", "p95": 200, "p99": 500, "availability": "99.9%", "budget": 2500 }, "check": [{ "id": "fast", "label": "Reads answer in 200 ms or less at p95 under normal traffic", "scen": "normal", "metric": "p95", "op": "<=", "value": 200, "fix": "Look for a part above 80% busy on the read path, and keep popular pastes in a cache." }, { "id": "peak-avail", "label": "99.5% of requests succeed at the 5,000 a second peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.5, "fix": "Size the app tier and the database for 5,000 a second, not 1,500." }, { "id": "bodies", "label": "Paste bodies are read from object storage", "scen": "normal", "metric": "reach:blob", "op": ">=", "value": 1, "fix": "Wire the app servers to object storage. In this model about 5% of app reads fetch a body from it." }, { "id": "stored", "label": "Every new paste is stored durably", "scen": "normal", "metric": "writes_stored", "op": ">=", "value": 0.999, "fix": "Writes have to reach a database or object storage. A cache alone loses them on restart." }, { "id": "cold", "label": "99% of requests succeed while caches warm up from empty", "scen": "cold", "metric": "avail", "op": ">=", "value": 99, "fix": "When the cache is empty, every read reaches the database at once. Give the database room (replicas) for that moment." }, { "id": "db-fail", "label": "85% of requests succeed across a database failure", "scen": "dbfail", "metric": "avail", "op": ">=", "value": 85, "fix": "A lone database primary takes every write and every cache miss down with it. Add a replica to promote, or use a store that keeps working when one node dies." }, { "id": "app-fail", "label": "99.9% of requests succeed when an app server dies", "scen": "appfail", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Run enough app servers that losing one still carries the traffic." }, { "id": "budget", "label": "Costs no more than $2,500 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 2500, "fix": "Remove idle instances; object storage is cheap, databases are not." }], "reference": { "summary": "Stateless app servers behind a load balancer. Paste bodies go to object storage; Postgres keeps the small metadata row. Redis answers popular pastes, and a read replica covers both the cold-cache moment and a primary failure.", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280, "label": "Users" }, { "id": "lb", "kind": "lb", "x": 250, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 430, "y": 280, "n": 6 }, { "id": "cache", "kind": "cache", "x": 640, "y": 150, "hit": 0.85 }, { "id": "db", "kind": "sql", "x": 850, "y": 280, "replicas": 1 }, { "id": "s3", "kind": "blob", "x": 640, "y": 430 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"], ["app", "s3"]], "decisions": ["Bodies in object storage: a 10 MB row would bloat the database, its backups and its cache. Object storage is built for large immutable blobs and costs a fraction per gigabyte.", "Metadata in Postgres: key, owner, created and expiry time fit in a small row, and an index on expiry makes cleanup a cheap range scan.", "Redis for hot pastes: a paste never changes after creation, so cached copies never go stale until it expires.", "A read replica: during a cold cache every read misses at once; the replica doubles read capacity for that moment and is the standby if the primary fails."], "tradeoffs": ["Serving bodies through a CDN with signed URLs would take even more load off the app tier, at the cost of making expiry less immediate (the CDN may hold a copy until its TTL ends).", "Compressing bodies before storing them saves storage and bandwidth but costs CPU on every write."], "flow": [{ "node": "users", "say": "A browser opens paste.example/abc123." }, { "node": "lb", "say": "The load balancer picks an app server." }, { "node": "app", "say": "The app server looks up abc123's metadata (owner, expiry, where the body is)." }, { "node": "cache", "say": "Hot pastes are answered from memory; misses fall through to Postgres." }, { "node": "s3", "say": "The body is fetched from object storage (for pastes not already cached)." }, { "node": "users", "say": "The page renders the paste." }] }, "alt": [{ "name": "A NoSQL cluster for metadata, no cache", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280 }, { "id": "lb", "kind": "lb", "x": 250, "y": 280 }, { "id": "app", "kind": "app", "x": 430, "y": 280, "n": 6 }, { "id": "kv", "kind": "nosql", "x": 700, "y": 200, "n": 3 }, { "id": "s3", "kind": "blob", "x": 700, "y": 400 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "kv"], ["app", "s3"]] }], "bad": [{ "name": "Everything in the database", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280 }, { "id": "lb", "kind": "lb", "x": 250, "y": 280 }, { "id": "app", "kind": "app", "x": 430, "y": 280, "n": 6 }, { "id": "db", "kind": "sql", "x": 700, "y": 280, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "db"]] }, { "name": "A cache in front of a lone database", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280 }, { "id": "lb", "kind": "lb", "x": 250, "y": 280 }, { "id": "app", "kind": "app", "x": 430, "y": 280, "n": 6 }, { "id": "cache", "kind": "cache", "x": 640, "y": 150 }, { "id": "db", "kind": "sql", "x": 850, "y": 280 }, { "id": "s3", "kind": "blob", "x": 640, "y": 430 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"], ["app", "s3"]] }] }, { "id": "rate-limiter", "title": "Design a basic rate limiter", "level": "easy", "order": 3, "minutes": 30, "experience": ["entry", "mid"], "topics": ["API protection", "Overload control"], "concepts": ["rate limiting", "load balancing", "caching"], "lessons": ["problem:rate-limiter", "concept:rate-limiting"], "brief": "A public API serves about 3,000 requests a second from paying customers. Last month a misbehaving client looped on an endpoint and sent 40,000 requests a second for half a minute; the app servers and the database fell over and every customer saw errors. Put a limit in front of the API so a surge is turned away quickly while normal traffic is never rejected.", "functional": ["Requests within the allowance pass through to the API.", "Requests beyond the allowance get an immediate 429 Too Many Requests instead of queueing.", "The allowance can be changed without redeploying the API."], "nonfunctional": ["Normal traffic is never limited: 99.9% of requests succeed at 3,000 a second.", "During a 40,000 a second surge, the app servers and the database never run past their capacity.", "Requests that are let through during the surge still answer in 250 ms or less at p95.", "Every request to the app servers passes the limiter first.", "The limiter is not a single point of failure."], "limits": "The model treats all clients as one stream, so it checks the total allowance, not per-client fairness. Per-key buckets, Redis counters and sliding windows are covered in the reference and the interview questions.", "hints": ["The API needs room for 3,000 a second plus some headroom. What happens to anything above what you allow?", "Add a Rate limiter in front of the load balancer and set its allowance per instance. Two instances avoid a single point of failure; the total is the sum.", "Pick an allowance above normal traffic (so nothing is rejected on a normal day) and below what the app tier and the database can carry.", "Count the app servers you need for the allowance, not for the surge: anything above the allowance never reaches them."], "traffic": { "rps": 3e3, "peak": 4500, "spike": 4e4, "reads": 0.8, "storage": "Not the focus: the API's own data. Rate-limit counters are tiny (one counter per client per window).", "p95": 250, "p99": 600, "availability": "99.9% for traffic within the allowance", "budget": 2e3 }, "check": [{ "id": "normal-avail", "label": "Normal traffic is never rejected: 99.9% succeed at 3,000 a second", "scen": "normal", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Your allowance is too tight, or a tier is undersized. The total allowance is the per-instance number times the instances." }, { "id": "peak-avail", "label": "The daily peak of 4,500 a second also gets through", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Leave headroom above normal traffic in the allowance: real traffic has daily peaks." }, { "id": "guarded", "label": "Every request to the app servers passes a rate limiter", "scen": "normal", "metric": "guarded", "op": ">=", "value": 0.999, "fix": "Route all traffic through a Rate limiter before the load balancer or app servers." }, { "id": "spike-app", "label": "During the 40,000 a second surge the app servers stay at or under 100%", "scen": "spike", "metric": "util:app", "op": "<=", "value": 1, "fix": "The allowance lets more through than the app tier can serve. Lower it, or add app servers to match it." }, { "id": "spike-db", "label": "During the surge the database stays under 85% busy", "scen": "spike", "metric": "util:sql", "op": "<=", "value": 0.85, "fix": "Whatever the limiter lets through also reaches the database. Size the allowance for what the database can take." }, { "id": "spike-fast", "label": "Requests let through during the surge answer in 250 ms or less at p95", "scen": "spike", "metric": "p95", "op": "<=", "value": 250, "fix": "If the backend runs near 100%, queueing makes every accepted request slow. Leave headroom below its capacity." }, { "id": "budget", "label": "Costs no more than $2,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 2e3, "fix": "Absorbing a 40,000 a second surge with servers is expensive. Turning it away is nearly free." }], "reference": { "summary": "Two rate limiter instances in front of the load balancer allow 2,750 a second each (5,500 in total): above the 4,500 peak, below what six app servers and the database can carry. Everything beyond that gets a 429 in under a millisecond.", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280, "label": "Clients" }, { "id": "rl", "kind": "ratelimit", "x": 250, "y": 280, "n": 2, "cap": 2750 }, { "id": "lb", "kind": "lb", "x": 410, "y": 280 }, { "id": "app", "kind": "app", "x": 580, "y": 280, "n": 6 }, { "id": "cache", "kind": "cache", "x": 770, "y": 160 }, { "id": "db", "kind": "sql", "x": 900, "y": 300, "replicas": 1 }], "edges": [["users", "rl"], ["rl", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"]], "decisions": ["Limit at the edge: the cheapest request to handle is one that never reaches your servers. A rejection costs 0.3 ms here; serving it would cost an app server 12 ms.", "Allowance between peak and capacity: 5,500 a second is above the 4,500 peak, so normal days see no 429s, and below the roughly 6,600 a second the app tier can take.", "Two limiter instances: one would be a single point of failure in front of the whole API.", "Size the backend for the allowance, not the surge: six app servers instead of forty."], "tradeoffs": ["A token bucket allows short bursts up to the bucket size; a sliding window is stricter but needs more memory per client.", "Counting in a shared Redis keeps the limit exact across limiter instances, at the cost of a network hop per request; local counters are faster but each instance only sees its own share.", "Returning 429 with a Retry-After header tells well-behaved clients when to come back, which smooths the next wave."], "flow": [{ "node": "users", "say": "A client sends GET /v1/orders." }, { "node": "rl", "say": "The limiter checks this second's count. Under the allowance: pass. Over: answer 429 at once." }, { "node": "lb", "say": "Accepted requests go to a healthy app server." }, { "node": "app", "say": "The app server reads from the cache first." }, { "node": "db", "say": "Misses and writes reach Postgres, which never sees more than the allowance." }] }, "alt": [{ "name": "Limiter after the load balancer", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280 }, { "id": "lb", "kind": "lb", "x": 250, "y": 280 }, { "id": "rl", "kind": "ratelimit", "x": 410, "y": 280, "n": 2, "cap": 2500 }, { "id": "app", "kind": "app", "x": 580, "y": 280, "n": 6 }, { "id": "db", "kind": "sql", "x": 800, "y": 280, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "rl"], ["rl", "app"], ["app", "db"]] }], "bad": [{ "name": "No limiter, just more servers", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280 }, { "id": "lb", "kind": "lb", "x": 250, "y": 280 }, { "id": "app", "kind": "app", "x": 480, "y": 280, "n": 40 }, { "id": "cache", "kind": "cache", "x": 700, "y": 160 }, { "id": "db", "kind": "sql", "x": 850, "y": 300, "replicas": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"]] }, { "name": "Allowance too tight", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280 }, { "id": "rl", "kind": "ratelimit", "x": 250, "y": 280, "n": 2, "cap": 1250 }, { "id": "lb", "kind": "lb", "x": 410, "y": 280 }, { "id": "app", "kind": "app", "x": 580, "y": 280, "n": 6 }, { "id": "db", "kind": "sql", "x": 800, "y": 280, "replicas": 1 }], "edges": [["users", "rl"], ["rl", "lb"], ["lb", "app"], ["app", "db"]] }] }, { "id": "notifications-basic", "title": "Design a basic notification service", "level": "easy", "order": 4, "minutes": 35, "experience": ["entry", "mid"], "topics": ["Asynchronous processing", "Queues"], "concepts": ["queues", "workers", "load balancing"], "lessons": ["problem:notifications", "concept:queues"], "brief": 'Other teams call one API to notify a user: "your order shipped", "someone replied to you". The API must answer fast, because callers are in the middle of their own requests, but actually delivering a message means calling slow email and push providers. When a big announcement goes out, send requests jump fourfold for half a minute. Design the service so callers are never kept waiting and every notification is eventually delivered.', "functional": ["Accept a send request (user, channel, message) and answer 202 Accepted at once.", "Deliver each notification through the right provider (email or push) in the background.", "Record what was sent so a user's notification history can be read back."], "nonfunctional": ["The send API answers in 120 ms or less at p95; callers never wait for delivery.", "Every send request is queued before the API answers, and every one is eventually stored as sent.", "A fourfold burst is absorbed: the API keeps answering, and the backlog clears within two minutes after the burst.", "If delivery slows down for half a minute, the backlog it builds clears within two minutes."], "limits": "Provider calls are modelled as the worker's time per job (40 ms). Retries with backoff, per-user preferences and deduplication are covered in the reference, not simulated.", "hints": ["70% of the 2,000 requests a second are sends. If the API called the email provider before answering, how long would callers wait?", "Put a queue between the API and the work. The API's job is done once the job is safely in the queue.", "Workers drain the queue: each one handles about 300 jobs a second here. How many do you need for 1,400 sends a second, and how fast will they clear a backlog?", "Workers record each delivery in the database; the API reads history from it too."], "traffic": { "rps": 2e3, "peak": 3e3, "spike": 8e3, "reads": 0.3, "storage": "About 120 million notifications a day at 300 bytes: about 36 GB a day of history, kept for 90 days.", "p95": 120, "p99": 300, "availability": "99.9% for the send API", "budget": 3e3 }, "check": [{ "id": "fast", "label": "The send API answers in 120 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 120, "fix": "If sends wait for delivery, every caller waits for the slowest part. Answer once the job is queued." }, { "id": "queued", "label": "Every send request goes through a queue", "scen": "normal", "metric": "writes_queued", "op": ">=", "value": 0.99, "fix": "Wire the API servers to a message queue (or a Kafka log) so sends become jobs." }, { "id": "stored", "label": "Every notification is eventually stored as sent", "scen": "normal", "metric": "writes_stored", "op": ">=", "value": 0.99, "fix": "Workers need a wire to the database, and enough of them to keep up with the queue." }, { "id": "spike-avail", "label": "During a fourfold burst 99.5% of API calls still succeed", "scen": "spike", "metric": "avail", "op": ">=", "value": 99.5, "fix": "The API tier itself must carry 8,000 a second; the queue absorbs the rest of the work." }, { "id": "spike-drain", "label": "The backlog left by the burst clears within 2 minutes", "scen": "spike", "metric": "drain_s", "op": "<=", "value": 120, "fix": "Workers need spare capacity beyond the normal rate, or the backlog clears slowly. Add workers." }, { "id": "slow-drain", "label": "A 30-second delivery slowdown leaves a backlog that clears within 2 minutes", "scen": "backlog", "metric": "drain_s", "op": "<=", "value": 120, "fix": "At half speed the workers fall behind; afterwards only their spare capacity clears the pile. Add workers." }, { "id": "budget", "label": "Costs no more than $3,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 3e3, "fix": "Count what each tier really needs at the peak and burst; idle workers cost money." }], "reference": { "summary": "The API tier writes each send request to a queue and answers 202 at once. Eight workers take jobs, call the provider and record the result in Postgres. History reads go from the API to Postgres.", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280, "label": "Calling services" }, { "id": "lb", "kind": "lb", "x": 240, "y": 280 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 9 }, { "id": "q", "kind": "queue", "x": 590, "y": 170 }, { "id": "wk", "kind": "worker", "x": 760, "y": 170, "n": 8 }, { "id": "db", "kind": "sql", "x": 880, "y": 380, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "q"], ["q", "wk"], ["wk", "db"], ["app", "db"]], "decisions": ["Answer after enqueue: the caller's latency is the API plus one queue write (about 70 ms here), however slow the providers are.", "Workers sized with headroom: 1,400 sends a second need five workers; eight leave about 1,000 a second spare, which is what clears a backlog.", "The queue absorbs bursts: during the 8,000 a second burst, sends arrive at 5,600 a second and pile up; the workers clear them after the burst instead of the API failing.", "Postgres for history: one row per delivery, written by workers, read by the API."], "tradeoffs": ["A Kafka log instead of a queue keeps every event for replay and lets several consumers (email, push, analytics) read the same stream, at a higher fixed cost.", "Separate queues per channel stop a slow email provider from delaying push notifications.", "At-least-once delivery means a worker crash can resend a message; an idempotency key per notification lets the worker skip duplicates."], "flow": [{ "node": "users", "say": "The order service calls POST /notify for user 42." }, { "node": "app", "say": "The API validates it and puts a job on the queue." }, { "node": "q", "say": "The job waits here; the API has already answered 202 Accepted." }, { "node": "wk", "say": "A worker takes the job and calls the push provider (about 40 ms)." }, { "node": "db", "say": "The worker records the delivery so it shows in the user's history." }] }, "alt": [{ "name": "A Kafka log instead of a queue", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280 }, { "id": "lb", "kind": "lb", "x": 240, "y": 280 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 9 }, { "id": "k", "kind": "kafka", "x": 590, "y": 170 }, { "id": "wk", "kind": "worker", "x": 760, "y": 170, "n": 8 }, { "id": "db", "kind": "nosql", "x": 880, "y": 380, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "k"], ["k", "wk"], ["wk", "db"], ["app", "db"]] }], "bad": [{ "name": "Deliver inside the request", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280 }, { "id": "lb", "kind": "lb", "x": 240, "y": 280 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 9 }, { "id": "wk", "kind": "worker", "x": 600, "y": 280, "n": 8 }, { "id": "db", "kind": "sql", "x": 800, "y": 280, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "wk"], ["wk", "db"]] }, { "name": "Too few workers", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280 }, { "id": "lb", "kind": "lb", "x": 240, "y": 280 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 9 }, { "id": "q", "kind": "queue", "x": 590, "y": 170 }, { "id": "wk", "kind": "worker", "x": 760, "y": 170, "n": 5 }, { "id": "db", "kind": "sql", "x": 880, "y": 380, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "q"], ["q", "wk"], ["wk", "db"], ["app", "db"]] }] }, { "id": "scalable-web-app", "title": "Design a scalable web application", "level": "easy", "order": 5, "minutes": 40, "experience": ["entry", "mid"], "topics": ["Scaling basics", "High availability"], "concepts": ["load balancing", "cdn", "caching", "replication", "availability zones"], "lessons": ["concept:scaling", "concept:load-balancing", "concept:fault-tolerance"], "brief": "A small online magazine is moving off a single server. It serves 5,000 requests a second on a normal day and three times that when a story goes viral. Pages, images and scripts are mostly the same for everyone; comments and accounts are written to a database. The owners want it to keep running when a server, the database primary or a whole data-centre zone fails. Design the production setup.", "functional": ["Serve pages, images and scripts to readers.", "Let signed-in readers post comments and update their profile."], "nonfunctional": ["Pages load in 200 ms or less at p95 on a normal day.", "A viral story (15,000 a second) is served without errors.", "Losing an app server goes unnoticed; losing the database primary, or a whole zone with it, costs at most a 15-second blip for writes and cache misses."], "limits": "Zones are modelled as instances spread round-robin over three zones. Regional outages are not simulated.", "hints": ["Most of what readers fetch is the same for everyone. What can answer it before it reaches your servers at all?", "Every tier needs more than one instance, spread so that one zone going down leaves enough behind. A group of n loses ⌈n÷3⌉ in a zone failure.", "A cache with one instance is a single point of failure too: if it dies, every read falls on the database at once.", "A read replica lets the database fail over in 15 seconds instead of staying down."], "traffic": { "rps": 5e3, "peak": 15e3, "spike": 2e4, "reads": 0.9, "storage": "Articles and comments: tens of GB in the database; images in object storage behind the CDN.", "p95": 200, "p99": 500, "availability": "99.9%; a zone failure may cost one database failover", "budget": 4e3 }, "check": [{ "id": "fast", "label": "Pages answer in 200 ms or less at p95 on a normal day", "scen": "normal", "metric": "p95", "op": "<=", "value": 200, "fix": "Something on the page path is near its limit. Serve shared content from a CDN or cache." }, { "id": "peak-avail", "label": "99.5% of requests succeed at the 15,000 a second viral peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.5, "fix": "Size for three times normal traffic, or take most of it off your servers with a CDN." }, { "id": "app-fail", "label": "99.9% succeed when an app server dies", "scen": "appfail", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Run several app servers so the rest absorb one loss." }, { "id": "db-fail", "label": "92% succeed across a database primary failure (a 15-second blip, not an outage)", "scen": "dbfail", "metric": "avail", "op": ">=", "value": 92, "fix": "Without a replica the database stays down. Add a read replica so one can be promoted, and a cache so most reads never need the database." }, { "id": "zone", "label": "94% succeed through the loss of a whole zone, including the database failover", "scen": "zone", "metric": "avail", "op": ">=", "value": 94, "fix": "Any part with one instance is lost with its zone. Give every tier at least two instances, with room for the third that remains." }, { "id": "stored", "label": "Comments and profile updates are stored durably", "scen": "normal", "metric": "writes_stored", "op": ">=", "value": 0.999, "fix": "App servers need a wire to the database for writes." }, { "id": "budget", "label": "Costs no more than $4,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 4e3, "fix": "A CDN answering most reads is far cheaper than app servers for the same traffic." }], "reference": { "summary": "A CDN answers about 70% of requests (pages, images and scripts) at the edge. Behind it, two load balancers, nine app servers, a two-node Redis and Postgres with a read replica, every tier spread over three zones.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Readers" }, { "id": "cdn", "kind": "cdn", "x": 220, "y": 280, "hit": 0.7 }, { "id": "lb", "kind": "lb", "x": 370, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 530, "y": 280, "n": 9 }, { "id": "cache", "kind": "cache", "x": 720, "y": 160, "n": 2, "hit": 0.9 }, { "id": "db", "kind": "sql", "x": 880, "y": 300, "replicas": 1 }], "edges": [["users", "cdn"], ["cdn", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"]], "decisions": ["CDN first: most pages and every image are the same for all readers, so the edge answers about 70% of reads before they reach a server, which is what makes a viral story cheap.", "Nine app servers in three zones: losing a zone leaves six, enough for the viral peak after the CDN.", "Two of everything else: a single load balancer or cache would take the whole site down with its zone.", "Postgres with a read replica: on primary failure the replica is promoted in about 15 seconds; the cache keeps most reads working meanwhile."], "tradeoffs": ["Longer CDN cache times raise the hit rate but delay corrections to a published article; purging by URL on edit fixes that.", "Sticky sessions would make app servers stateful; keeping sessions in Redis or a signed cookie keeps any server able to answer anyone.", "A second region would survive a regional outage but doubles the fixed cost and needs cross-region replication."], "flow": [{ "node": "users", "say": "A reader opens the viral story." }, { "node": "cdn", "say": "The nearest edge has the page cached and answers in a few milliseconds." }, { "node": "lb", "say": "A cache miss, or a comment being posted, goes to the origin." }, { "node": "app", "say": "An app server renders the page or saves the comment." }, { "node": "cache", "say": "Article data comes from Redis when it is there." }, { "node": "db", "say": "Comments are written to Postgres; misses are read from it." }] }, "alt": [{ "name": "No CDN, a bigger app tier", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 240, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 430, "y": 280, "n": 20 }, { "id": "cache", "kind": "cache", "x": 650, "y": 160, "n": 3, "hit": 0.95 }, { "id": "db", "kind": "sql", "x": 850, "y": 300, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"]] }], "bad": [{ "name": "Single instances everywhere", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "cdn", "kind": "cdn", "x": 220, "y": 280, "hit": 0.7 }, { "id": "lb", "kind": "lb", "x": 370, "y": 280 }, { "id": "app", "kind": "app", "x": 530, "y": 280, "n": 9 }, { "id": "cache", "kind": "cache", "x": 720, "y": 160 }, { "id": "db", "kind": "sql", "x": 880, "y": 300 }], "edges": [["users", "cdn"], ["cdn", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"]] }] }, { "id": "chat-assistant", "title": "Serve a chat assistant on your own GPUs", "level": "easy", "order": 56, "minutes": 25, "experience": ["entry", "mid"], "topics": ["AI serving", "GPU capacity", "Token streaming"], "concepts": ["tokens and cost", "continuous batching", "GPU capacity planning"], "lessons": ["problem:rag-chat", "concept:ai-request-path", "concept:tokens-cost", "concept:ai-capacity", "concept:streaming-tokens"], "brief": "A company runs its own 8B open-weight chat model on rented H100 GPUs instead of paying per token. On an ordinary afternoon 100 requests a second arrive, 95 of them chat messages and the rest people renaming or deleting saved conversations; after a newsletter it is 150 a second, and on launch day 200. A typical message carries about 1,000 tokens of prompt (the conversation so far) and gets about 250 tokens back, streamed as they are made. Each message first loads the conversation so far from a store, so people can come back to it. Size the fleet so people see the first words quickly, nothing is refused on launch day, and losing a zone does not take the assistant down.", "functional": ["Answer chat messages with the 8B model, streaming tokens as they are generated.", "Save each conversation so a user can reopen it later."], "nonfunctional": ["The first token arrives within 800 ms at p95 on an ordinary day.", "99.9% of messages are answered on the newsletter day and 99% on launch day.", "Losing an availability zone still answers 99% of messages.", "The whole system costs no more than $55,000 a month."], "limits": "The model is fixed at 8B (the company chose it for quality). The prompt is fixed at 1,000 tokens and the answer at 250, so every model server finishes the same number of answers a second (the inspector shows it, worked out from the GPU's memory bandwidth and compute). Latency here is time to the first token; the rest streams while the user reads. The simulator does not model a hot conversation or very long chats.", "hints": ["Click the model server: how many answers a second does one 8B copy on an H100 finish with these prompt and answer lengths?", "Launch day brings 190 chat messages a second. How many copies keep the GPUs below about 90% busy?", "A zone takes a third of every group with it. With the copies left, are the GPUs still under 100%?", "GPUs are almost all of the bill. Do you have room for one more copy, or are you over budget?"], "traffic": { "rps": 100, "peak": 150, "spike": 200, "reads": 0.95, "model": "8b", "prompt": 1e3, "output": 250, "storage": "About 8 million messages a day at 6 KB of text: roughly 50 GB a day.", "p95": 800, "p99": 2e3, "availability": "99.9%", "budget": 55e3 }, "check": [{ "id": "first", "label": "First token within 800 ms at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 800, "fix": "A busy model server makes new prompts wait for a slot in the batch. Add copies so they are not running close to full." }, { "id": "peak", "label": "99.9% answered on the newsletter day", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "At 150 messages a second the GPUs must have spare room. Divide the rate by what one copy finishes a second." }, { "id": "launch", "label": "99% answered on launch day", "scen": "spike", "metric": "avail", "op": ">=", "value": 99, "fix": "190 messages a second need enough copies to stay under 100% busy; above that, prompts are refused." }, { "id": "zone", "label": "99% answered when a zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99, "fix": "A third of the model servers go with the zone. The two thirds left must still carry 95 messages a second." }, { "id": "gpu-busy", "label": "GPUs no more than 90% busy on the newsletter day", "scen": "peak", "metric": "util:gpu", "op": "<=", "value": 0.9, "fix": "Near 100% busy the queue for the batch grows and first tokens get slow. Keep some headroom." }, { "id": "budget", "label": "Costs no more than $55,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 55e3, "fix": "Each H100 copy costs about $5,000 a month. Count the copies you really need rather than adding many spares." }], "reference": { "summary": "Three API servers stream answers from nine copies of the 8B model on H100s. Each copy finishes about 24.6 answers a second with 1,000-token prompts, so nine carry launch day at about 90% busy, and the six left after a zone failure still carry an ordinary day. Conversations are saved in a key-value store.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Chat users" }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3, "label": "Chat API" }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 9, "model": "8b", "gpu": "h100", "label": "8B model" }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3, "label": "Conversations" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]], "decisions": ["One 8B copy on an H100 finishes about 24.6 answers a second here (memory bandwidth reads the weights once per step for the whole batch). Launch day sends 190 messages a second: 190 / 24.6 = 7.7 copies, so eight would run at 97% busy. Nine leave headroom.", "Nine copies keep the newsletter day (143 messages a second) at about 64% busy, so new prompts get a slot in the batch quickly and the first token stays fast.", "After a zone failure six copies remain: 148 answers a second against 95 messages arriving.", "Conversations go to a key-value store keyed by conversation id; the model itself keeps nothing between messages."], "tradeoffs": ["Nine H100s cost about $45,000 a month whether busy or not. Autoscaling would save money at night, but new GPUs take minutes to load the model.", "Eight-bit weights would roughly double each copy's answers a second and halve the fleet, at a small quality cost that has to be measured with evals.", "Paying a hosted API per token may be cheaper at this volume; owning GPUs pays off when traffic is steady and high."], "flow": [{ "node": "users", "say": "A user sends a chat message." }, { "node": "db", "say": "The chat API loads the conversation so far from the store." }, { "node": "app", "say": "It builds a 1,000-token prompt from the conversation and the new message." }, { "node": "llm", "say": "A model copy adds the prompt to its running batch, reads it, and streams back 250 tokens." }] }, "alt": [{ "name": "Two-GPU copies", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 5, "model": "8b", "gpu": "h100", "tp": 2 }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }], "bad": [{ "name": "Sized for an ordinary day", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 5, "model": "8b", "gpu": "h100" }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }, { "name": "Cheap L4 GPUs", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 80, "model": "8b", "gpu": "l4" }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }] }, { "id": "help-search", "title": "Search help articles by meaning", "level": "easy", "order": 57, "minutes": 20, "experience": ["entry", "mid"], "topics": ["Embeddings", "Vector search", "Semantic search"], "concepts": ["embeddings", "vector stores", "approximate nearest neighbours"], "lessons": ["problem:semantic-search", "concept:chunking-embeddings", "concept:vector-stores", "concept:rag-path"], "brief": "A software company's help centre has 10 million passages cut from its articles, forums and release notes. Keyword search fails when people describe a problem in their own words, so search must work by meaning: turn the question into a vector with an encoder model, find the nearest passage vectors, and show those passages. Searches arrive at 2,000 a second, 3,000 at the daily peak and 5,000 when a release breaks something. A small share of requests are editors updating articles.", "functional": ["Embed each search question and return the closest passages from 10 million.", "Show the matching passages from the article store."], "nonfunctional": ["Results in 100 ms or less at p95.", "99.9% of searches succeed during the release-day spike and when a zone is lost.", "The embedding service is no more than 80% busy at the daily peak.", "Costs no more than $5,000 a month."], "limits": "The vector count is fixed at 10 million. Every search is embedded once and searched once; the simulator does not model the quality of the results, so the encoder size here changes only speed and capacity. The reference explains how you would check that a smaller encoder still finds the right passages.", "hints": ["Every search goes through two new parts: the encoder that turns it into a vector, and the vector store. How many searches a second does each one handle?", "On release day 4,900 searches a second arrive. How many encoder copies does that take, and is one vector store copy enough?", "A zone takes a third of every group, and a part with one instance is lost entirely. What happens to search if the vector store has one copy?", "Click the vector store: 10 million vectors of 768 numbers fit in one machine's memory, so more copies add speed and safety, not room."], "traffic": { "rps": 2e3, "peak": 3e3, "spike": 5e3, "reads": 0.98, "vectors": 1e7, "storage": "10 million passages at about 1 KB of text plus a 3 KB vector each: roughly 40 GB.", "p95": 100, "p99": 250, "availability": "99.9%", "budget": 5e3 }, "check": [{ "id": "fast", "label": "Results in 100 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 100, "fix": "Embedding takes about 5 ms and the search about 1 ms when they are not overloaded. Give each part spare capacity." }, { "id": "release", "label": "99.9% of searches succeed on release day", "scen": "spike", "metric": "avail", "op": ">=", "value": 99.9, "fix": "4,900 searches a second all pass through the encoder and the vector store. Add copies of whichever one runs out." }, { "id": "zone", "label": "99.9% of searches succeed when a zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99.9, "fix": "A part with one instance is lost with its zone. Run at least two copies of the encoder and of the vector store." }, { "id": "encoder", "label": "Embedding service no more than 80% busy at the daily peak", "scen": "peak", "metric": "util:embed", "op": "<=", "value": 0.8, "fix": "Each base encoder on an L4 embeds about 4,600 short questions a second. Add a copy, or try the small encoder." }, { "id": "budget", "label": "Costs no more than $5,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 5e3, "fix": "An embedding GPU costs about $590 a month and a vector store machine about $310. You do not need many of either." }], "reference": { "summary": "Six API servers embed each question on one of three base-encoder GPUs, search one of three copies of the 10 million vector index, and fetch the passages from a key-value store. Three copies of each AI part carry release day, and two are left after a zone fails.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Help centre" }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 6, "label": "Search API" }, { "id": "enc", "kind": "embed", "x": 580, "y": 140, "n": 3, "model": "base", "label": "Encoder" }, { "id": "vec", "kind": "vector", "x": 580, "y": 280, "n": 3, "label": "Passage vectors" }, { "id": "docs", "kind": "nosql", "x": 580, "y": 420, "n": 3, "label": "Passages" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "enc"], ["app", "vec"], ["app", "docs"]], "decisions": ["Each base encoder on an L4 embeds about 4,600 short questions a second. Three copies give 13,700, so the daily peak runs at about 21% busy and release day at 36%.", "10 million vectors of 768 numbers take about 31 GB with the HNSW graph, so the whole index fits in one machine; each copy answers about 5,000 searches a second.", "Three copies of each part means a zone failure leaves two: 9,200 embeddings and 10,000 searches a second against 1,960 arriving.", "The API servers do the joining: question to encoder, vector to index, ids to the passage store."], "tradeoffs": ["The small encoder is three times faster, but may find worse passages; measure recall on real questions before switching.", "Approximate search (HNSW) misses a few true nearest neighbours in exchange for about 1 ms searches; exact search over 10 million would be far slower.", "Keyword search still wins for error codes and product names, so many teams run both and merge the results (hybrid search)."], "flow": [{ "node": "users", "say": "Someone types: my export button does nothing." }, { "node": "enc", "say": "The encoder turns the question into 768 numbers." }, { "node": "vec", "say": "The vector store finds the 10 nearest passage vectors." }, { "node": "docs", "say": "The passages are fetched and shown, closest first." }] }, "alt": [{ "name": "Small encoder", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 6 }, { "id": "enc", "kind": "embed", "x": 580, "y": 140, "n": 2, "model": "small" }, { "id": "vec", "kind": "vector", "x": 580, "y": 280, "n": 3 }, { "id": "docs", "kind": "nosql", "x": 580, "y": 420, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "enc"], ["app", "vec"], ["app", "docs"]] }], "bad": [{ "name": "One of each", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 6 }, { "id": "enc", "kind": "embed", "x": 580, "y": 140, "n": 1 }, { "id": "vec", "kind": "vector", "x": 580, "y": 280, "n": 1 }, { "id": "docs", "kind": "nosql", "x": 580, "y": 420, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "enc"], ["app", "vec"], ["app", "docs"]] }, { "name": "Large encoder", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 6 }, { "id": "enc", "kind": "embed", "x": 580, "y": 140, "n": 3, "model": "large" }, { "id": "vec", "kind": "vector", "x": 580, "y": 280, "n": 3 }, { "id": "docs", "kind": "nosql", "x": 580, "y": 420, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "enc"], ["app", "vec"], ["app", "docs"]] }] }, { "id": "safe-support-bot", "title": "Put a safety check in front of a support bot", "level": "easy", "order": 58, "minutes": 25, "experience": ["entry", "mid"], "topics": ["Guardrails", "Prompt injection", "AI serving"], "concepts": ["guardrails", "single points of failure", "GPU capacity planning"], "lessons": ["concept:guardrails", "concept:ai-request-path", "concept:ai-capacity", "problem:support-agent"], "brief": "A bank's support bot answers customers with a small 1B model. People paste whole emails, statements and error logs into the chat, so a message averages about 2,000 tokens, and some of that text tries to talk the bot into ignoring its rules. Security wants every request, questions and edits alike, checked by a guardrail classifier before anything else happens. Traffic is 300 requests a second, 450 at the monthly peak and 600 on the day statements go out. The bot answers in short replies of about 250 tokens from a 1,000-token prompt it builds for the model.", "functional": ["Check every request with the guardrail classifier before it is answered or stored.", "Answer questions with the 1B model and keep a history of each chat."], "nonfunctional": ["Every request passes the guardrail: none skips it.", "99.9% of requests succeed on statement day and when a zone is lost.", "The guardrail is no more than 80% busy at the monthly peak.", "Answers start within 500 ms at p95.", "Costs no more than $25,000 a month."], "limits": "The model is fixed at 1B, which passed the bank's evals for these short support answers. The text the guardrail reads is fixed at 2,000 tokens a request and the model's prompt at 1,000 tokens with 250-token answers. The simulator counts how many requests reach the guardrail, not how good it is: the reference explains how its block rate and false positives are measured.", "hints": ["Click the guardrail: how many 2,000-token requests a second can one classifier GPU read?", "The guardrail sees every request, not only chat messages. How many copies does statement day need?", "If the guardrail has one instance and its zone fails, what happens to every request behind it?", "A 1B model is small. Compare what one H100 and one L4 finish a second, and what each costs."], "traffic": { "rps": 300, "peak": 450, "spike": 600, "reads": 0.95, "model": "1b", "prompt": 1e3, "output": 250, "tokens": 2e3, "storage": "About 25 million messages a day at 8 KB: roughly 200 GB a day, kept for the bank's retention period.", "p95": 500, "p99": 1200, "availability": "99.9%", "budget": 25e3 }, "check": [{ "id": "checked", "label": "Every request reaches the guardrail (300 a second)", "scen": "normal", "metric": "reach:guard", "op": ">=", "value": 299, "fix": "Wire the guardrail to the API servers so that they call it for every request, before the model and the database." }, { "id": "statements", "label": "99.9% succeed on statement day", "scen": "spike", "metric": "avail", "op": ">=", "value": 99.9, "fix": "600 requests a second of 2,000 tokens each is more than one classifier can read. Add guardrail copies, then check the model fleet." }, { "id": "zone", "label": "99.9% succeed when a zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Every request goes through the guardrail, so a guardrail with one instance takes the whole bot down with its zone." }, { "id": "guard-busy", "label": "Guardrail no more than 80% busy at the monthly peak", "scen": "peak", "metric": "util:guard", "op": "<=", "value": 0.8, "fix": "A classifier reading 2,000 tokens a request handles about 230 a second. Size for the peak with room to spare." }, { "id": "first", "label": "Answers start within 500 ms at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 500, "fix": "The guardrail adds a few milliseconds; a busy model server adds much more. Keep the model fleet out of the red." }, { "id": "budget", "label": "Costs no more than $25,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 25e3, "fix": "A 1B model needs far less than a big GPU fleet. Compare the cost per answer a second of an H100 and an L4." }], "reference": { "summary": "The support API sends every request to one of four guardrail classifiers first, then answers questions with four copies of the 1B model on H100s and keeps chat history in a key-value store. Four guardrails carry statement day at 65% busy and three survive a zone failure.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Customers" }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3, "label": "Support API" }, { "id": "guard", "kind": "guard", "x": 580, "y": 120, "n": 4, "label": "Guardrail" }, { "id": "llm", "kind": "gpu", "x": 580, "y": 280, "n": 4, "model": "1b", "gpu": "h100", "label": "1B model" }, { "id": "db", "kind": "nosql", "x": 580, "y": 440, "n": 3, "label": "Chat history" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "guard"], ["app", "llm"], ["app", "db"]], "decisions": ["The guardrail reads every request's 2,000 tokens, so one classifier on an L4 handles about 230 a second. Statement day brings 600: four copies run at 65%, and after a zone failure three carry the normal 300 at 44%.", "One 1B copy on an H100 finishes about 160 answers a second. Four copies carry 570 chat messages on statement day at 89% busy, and three carry 285 after a zone failure.", "The API calls the guardrail before anything else, and skips the model when the guardrail flags a request."], "tradeoffs": ["Each guardrail adds about 9 ms to every request. Running it in parallel with the model saves that time but means paying for some answers that are then thrown away.", "A stricter threshold blocks more attacks and more innocent messages. Measure both on labelled examples before changing it.", "Thirty-five L4 GPUs cost about the same as four H100s, but each takes about 94 ms to read a prompt instead of 11 ms; at 83% busy on statement day that slower start pushes some requests past their timeout."], "flow": [{ "node": "users", "say": "A customer pastes a 2,000-token email into the chat." }, { "node": "guard", "say": "The guardrail classifier reads it and checks for attempts to override the bot's rules." }, { "node": "llm", "say": "If it is safe, the 1B model answers from a 1,000-token prompt." }, { "node": "db", "say": "The exchange is kept in the chat history." }] }, "alt": [{ "name": "Three guardrails, five API servers", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 5 }, { "id": "guard", "kind": "guard", "x": 580, "y": 120, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 280, "n": 4, "model": "1b", "gpu": "h100", "bits": 8 }, { "id": "db", "kind": "nosql", "x": 580, "y": 440, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "guard"], ["app", "llm"], ["app", "db"]] }], "bad": [{ "name": "No guardrail", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 280, "n": 4, "model": "1b", "gpu": "h100" }, { "id": "db", "kind": "nosql", "x": 580, "y": 440, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }, { "name": "One guardrail", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "guard", "kind": "guard", "x": 580, "y": 120, "n": 1 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 280, "n": 4, "model": "1b", "gpu": "h100" }, { "id": "db", "kind": "nosql", "x": 580, "y": 440, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "guard"], ["app", "llm"], ["app", "db"]] }] }, { "id": "parking-payments", "title": "Design a parking payment system", "level": "medium", "order": 11, "minutes": 40, "experience": ["entry", "mid"], "topics": ["Payments", "Right-sizing", "High availability"], "concepts": ["replication", "fault tolerance", "idempotency"], "lessons": ["concept:idempotency", "concept:replication", "concept:fault-tolerance"], "brief": "A city runs 2,000 car parks. Drivers pay at a machine or in an app when they leave, and the barrier opens when the payment is confirmed. That is only 300 requests a second on a normal day and 900 at the evening rush, but a failed payment traps a car at the barrier, so the service must survive losing a server, a database or a whole zone. The city's budget is small: a design sized for a social network will not be approved.", "functional": ["Look up a ticket and the amount due.", "Take a payment and confirm it before the barrier opens.", "Never charge the same ticket twice, even when a machine retries."], "nonfunctional": ["Confirmations arrive fast: p95 under 200 ms.", "The evening rush of 900 a second is served in full.", "When the database primary or a whole zone is lost, payments are back within about 15 seconds: at least 60% of requests in that 40-second window succeed, instead of the barrier staying shut.", "Every payment is written to the database before it is confirmed.", "It costs no more than $1,600 a month."], "limits": "The simulator checks capacity, latency, failover, zone loss and cost. It does not model the card network or the idempotency key itself; the reference explains how a retry finds the first payment instead of making a second one.", "hints": ["Work out the scale first: 900 requests a second fits on very few servers. The hard part here is surviving failures, not traffic.", "Two app servers are not enough when a zone fails if both happen to be in it. How many instances keep two thirds of capacity when a third is lost?", "A payment must be confirmed, so it is written in the request. A read replica is your standby when the primary dies.", "Check the bill. Every part you add costs money every month; remove anything that is idle."], "traffic": { "rps": 300, "peak": 900, "spike": 1500, "reads": 0.6, "storage": "About 40 million payments a year at 500 bytes: about 20 GB a year.", "p95": 200, "p99": 500, "availability": "99.95%: a failed payment traps a car", "budget": 1600 }, "reported": [{ "company": "Amazon", "asked": "Design a system for paying for parking.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/en/advice/amazon-system-design-interview", "date": "2026-04-30", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Payments confirm in 200 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 200, "fix": "Keep every tier on the path well under 80% busy." }, { "id": "rush", "label": "99.95% of requests succeed at the 900 a second rush", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.95, "fix": "Size the app tier for the rush; one app server takes about 1,200 a second in this model, so leave room." }, { "id": "stored", "label": "Every payment is written to a database", "scen": "normal", "metric": "writes_stored", "op": ">=", "value": 0.999, "fix": "Wire the app servers to a database, and do not put a queue in front of payments." }, { "id": "sync", "label": "Payments are confirmed in the request, not queued", "scen": "normal", "metric": "writes_queued", "op": "<=", "value": 0.01, "fix": "The barrier waits for the answer, so the payment must be written before it." }, { "id": "app-fail", "label": "99.95% of requests succeed when an app server dies", "scen": "appfail", "metric": "avail", "op": ">=", "value": 99.95, "fix": "One app server is a single point of failure. Run at least two." }, { "id": "db-fail", "label": "Payments come back after a database primary failure (60% of the 40-second window succeeds)", "scen": "dbfail", "metric": "avail", "op": ">=", "value": 60, "fix": "Add a read replica so one can be promoted. Lookups keep working on it meanwhile." }, { "id": "zone", "label": "Payments come back after a zone is lost (60% of the 40-second window succeeds)", "scen": "zone", "metric": "avail", "op": ">=", "value": 60, "fix": "Spread three or more app servers across zones, and give the database a replica in another zone." }, { "id": "budget", "label": "Costs no more than $1,600 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 1600, "fix": "This is a small service: a cache, a queue or a big app tier only adds cost here." }], "reference": { "summary": "A load balancer in front of three small app servers, one per zone, writing each payment to Postgres in the request with an idempotency key. A read replica in another zone is the standby.", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280, "label": "Pay machines and app" }, { "id": "lb", "kind": "lb", "x": 300, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 520, "y": 280, "n": 3 }, { "id": "db", "kind": "sql", "x": 760, "y": 280, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "db"]], "decisions": ["Three app servers, not two: a zone failure takes one and leaves 2,400 a second of capacity for a 900 a second rush.", "Payments are written to Postgres in the request, keyed by ticket and an idempotency key, so a retried request returns the first result instead of charging again.", "One read replica in another zone: after a primary failure it is promoted in about 15 seconds; lookups continue on it meanwhile.", "No cache and no queue: at 540 reads a second during the rush Postgres has plenty of room, and anything extra costs money and adds a part that can fail."], "tradeoffs": ["A managed multi-zone database fails over faster than a promoted replica, at a higher monthly price.", "Letting the barrier open on a pending payment (and chasing failures later) keeps cars moving during an outage, at some financial risk.", "Three servers run at about 10% busy most of the day. That idle capacity is the price of surviving a zone loss."], "flow": [{ "node": "users", "say": "A driver taps a card at the exit machine." }, { "node": "lb", "say": "The load balancer picks a healthy app server." }, { "node": "app", "say": "The app server looks up the ticket and amount, and charges the card with the machine's idempotency key." }, { "node": "db", "say": "Postgres records the payment. A retry with the same key finds this row and returns it." }, { "node": "users", "say": "The machine receives the confirmation and opens the barrier." }] }, "alt": [{ "name": "A three-node NoSQL store", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280 }, { "id": "gw", "kind": "lb", "x": 300, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 520, "y": 280, "n": 3 }, { "id": "db", "kind": "nosql", "x": 760, "y": 280, "n": 3 }], "edges": [["users", "gw"], ["gw", "app"], ["app", "db"]] }], "bad": [{ "name": "Two of everything, no replica", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280 }, { "id": "lb", "kind": "lb", "x": 300, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 520, "y": 280, "n": 2 }, { "id": "db", "kind": "sql", "x": 760, "y": 280 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "db"]] }, { "name": "Built for a social network", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280 }, { "id": "lb", "kind": "lb", "x": 260, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 430, "y": 280, "n": 8 }, { "id": "cache", "kind": "cache", "x": 620, "y": 160, "n": 3 }, { "id": "db", "kind": "sql", "x": 800, "y": 300, "replicas": 2 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]] }] }, { "id": "autocomplete", "title": "Design search autocomplete", "level": "medium", "order": 12, "minutes": 40, "experience": ["mid", "senior"], "topics": ["Latency budgets", "Read-heavy APIs", "Caching"], "concepts": ["caching", "latency", "cdn"], "lessons": ["concept:latency", "concept:caching", "concept:cdn"], "brief": "As someone types into a search box, suggestions appear under it after every key press. They only help if they arrive before the next key press, so the whole round trip has a tight latency budget. A busy search box sends 40,000 suggestion requests a second, 100,000 at the evening peak. Suggestions are computed offline every few minutes from what people searched for; almost nothing is written while people type.", "functional": ["Return the top suggestions for a typed prefix.", "Suggestions refresh every few minutes as search trends change."], "nonfunctional": ["Suggestions arrive within 80 ms at p95 and 150 ms at p99, including the trip over the internet.", "The evening peak of 100,000 a second is served.", "The suggestion store is protected: it stays under 70% busy at the peak.", "Losing an availability zone costs no more than 2% of requests."], "limits": "The simulator checks latency, capacity, zone loss and cost. It does not build the prefix index or rank suggestions; the reference explains the trie and the offline job that fill the cache.", "hints": ["The internet trip alone is about 35 ms in this model. Every part on the path adds its own time and its own queueing. Count the hops.", "The same few thousand prefixes make up most requests. Where is the fastest place to answer them?", "A part that is 90% busy makes requests wait about ten times its own work time. Latency targets need headroom, not just capacity.", "Short prefixes are shared by everyone and change slowly; they can be answered at the edge."], "traffic": { "rps": 4e4, "peak": 1e5, "spike": 15e4, "reads": 0.999, "storage": "The top 10 suggestions for about 50 million prefixes, at roughly 1 KB each: about 50 GB, rebuilt every few minutes.", "p95": 80, "p99": 150, "availability": "99.9%", "budget": 9e3 }, "reported": [{ "company": "Google", "asked": "Design next-word suggestions for a search engine.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/blogs/tech/google-system-design-interview", "date": "2022-11-14", "confidence": "medium" }, { "company": "Amazon", "asked": "Design search-box autocomplete (the question named Google's).", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/en/advice/amazon-system-design-interview", "date": "2026-04-30", "confidence": "medium" }, { "company": "Meta", "asked": "Design an autocomplete service for a search box.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/blogs/tech/meta-system-design-interview", "date": "", "confidence": "medium" }], "check": [{ "id": "p95", "label": "Suggestions arrive within 80 ms at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 80, "fix": "Remove hops from the path and answer from memory: each extra part adds its own time and queueing." }, { "id": "p99", "label": "Suggestions arrive within 150 ms at p99 at the peak", "scen": "peak", "metric": "p99", "op": "<=", "value": 150, "fix": "The tail grows fastest at busy parts. Leave every tier well below 80% busy at the peak." }, { "id": "peak-avail", "label": "99.9% of requests succeed at the 100,000 a second peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Size every tier, including load balancers, for 100,000 a second. One load balancer takes 60,000 in this model." }, { "id": "cached", "label": "At least 90% of suggestions are answered by a cache or CDN", "scen": "normal", "metric": "reads_cached", "op": ">=", "value": 0.9, "fix": "Suggestions are the same for everyone typing the same prefix: cache them." }, { "id": "store", "label": "The suggestion store stays under 70% busy at the peak", "scen": "peak", "metric": "util:nosql", "op": "<=", "value": 0.7, "fix": "Let caches answer most prefixes so only misses reach the store, or add nodes." }, { "id": "zone", "label": "98% of requests succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 98, "fix": "Run at least three of every part, with room for the load on two thirds of them." }, { "id": "budget", "label": "Costs no more than $9,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 9e3, "fix": "A CDN answering short prefixes is far cheaper than app servers for the same requests." }], "reference": { "summary": "A CDN answers the short, popular prefixes at the edge. Misses go through a load balancer to web servers that read a Redis cluster holding the top suggestions for every prefix; a NoSQL store holds the full table, rebuilt by an offline job.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "People typing" }, { "id": "cdn", "kind": "cdn", "x": 240, "y": 280, "hit": 0.7 }, { "id": "lb", "kind": "lb", "x": 400, "y": 280, "n": 3 }, { "id": "web", "kind": "web", "x": 560, "y": 280, "n": 15 }, { "id": "cache", "kind": "cache", "x": 740, "y": 160, "n": 3, "hit": 0.95 }, { "id": "db", "kind": "nosql", "x": 900, "y": 300, "n": 3 }], "edges": [["users", "cdn"], ["cdn", "lb"], ["lb", "web"], ["web", "cache"], ["cache", "db"], ["web", "db"]], "decisions": ['A CDN with a short expiry answers about 70% of requests at the edge: short prefixes like "we" are shared by millions and change every few minutes at most.', "Web servers, not app servers: the work is a lookup, so the lighter tier with a short time per request keeps the path fast.", "Redis holds the top ten for every live prefix; at a 95% hit rate the NoSQL store sees about 1,500 requests a second at the peak.", "Three load balancers and three Redis nodes, so losing a zone leaves two of each."], "tradeoffs": ["A longer CDN expiry raises the hit rate but delays trending suggestions. A few minutes is usually acceptable.", "Personalised suggestions cannot be cached at the edge; they need a per-user lookup and a bigger latency budget.", "Pre-computing every prefix costs storage and rebuild time; computing on request costs latency."], "flow": [{ "node": "users", "say": 'Someone types "wea" into the search box.' }, { "node": "cdn", "say": "A popular prefix: the edge returns the cached top ten in a few milliseconds." }, { "node": "lb", "say": "For a rarer prefix, the request reaches a load balancer." }, { "node": "web", "say": "A web server asks Redis for the prefix." }, { "node": "cache", "say": "Redis returns the top ten from memory; a miss reads the NoSQL table." }, { "node": "users", "say": "The suggestions appear before the next key press." }] }, "alt": [{ "name": "No CDN, a bigger cache tier", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 280, "y": 280, "n": 3 }, { "id": "web", "kind": "web", "x": 480, "y": 280, "n": 39 }, { "id": "cache", "kind": "cache", "x": 700, "y": 160, "n": 3, "hit": 0.97 }, { "id": "db", "kind": "nosql", "x": 880, "y": 300, "n": 3 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["cache", "db"]] }], "bad": [{ "name": "A long chain of parts", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "fw", "kind": "firewall", "x": 180, "y": 280 }, { "id": "gw", "kind": "gateway", "x": 300, "y": 280, "n": 6 }, { "id": "lb", "kind": "lb", "x": 420, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 560, "y": 280, "n": 100 }, { "id": "cache", "kind": "cache", "x": 740, "y": 160, "n": 3, "hit": 0.95 }, { "id": "db", "kind": "nosql", "x": 900, "y": 300, "n": 3 }], "edges": [["users", "fw"], ["fw", "gw"], ["gw", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"]] }, { "name": "Straight to the store", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 280, "y": 280, "n": 3 }, { "id": "web", "kind": "web", "x": 480, "y": 280, "n": 39 }, { "id": "db", "kind": "nosql", "x": 800, "y": 280, "n": 10 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "db"]] }] }, { "id": "shopping-cart", "title": "Design a shopping cart service", "level": "medium", "order": 13, "minutes": 40, "experience": ["mid"], "topics": ["Always-writable data", "Key-value stores", "Zone failure"], "concepts": ["databases", "replication", "cap"], "lessons": ["concept:databases", "concept:cap", "concept:replication"], "brief": 'Shoppers add and remove items in their cart from phones and laptops: 20,000 requests a second, 50,000 on a big sale day. Four requests in ten change a cart. A cart that refuses an "add to cart" loses a sale, so the business would rather keep accepting writes during a failure and reconcile a rare conflict later than show an error. Each cart is read and written by its own key; nothing ever joins carts together.', "functional": ["Add, remove and change items in a cart.", "Show the cart on any device the shopper uses.", "Keep a cart for 30 days."], "nonfunctional": ["Cart actions are fast: p95 under 120 ms.", "The sale-day peak of 50,000 a second is served.", "Every change is stored durably.", "Losing an availability zone costs no more than 2% of requests, writes included.", "Losing an app server costs nothing noticeable (99.9% succeed)."], "limits": "The simulator checks capacity, durability, zone loss and cost. It does not model conflicting writes to the same cart from two devices; the reference explains how a merge resolves them.", "hints": ["20,000 writes a second at the peak is five times what one SQL primary takes. What kind of store scales writes by adding nodes?", "A single primary stops writes when it fails over. Which stores keep accepting writes when one node is lost?", "Losing a zone takes a third of every group. Size each group so two thirds of it still carry the load.", "Carts are read by key and rarely the same key twice in a second. A cache will not help much here; check the numbers before adding one."], "traffic": { "rps": 2e4, "peak": 5e4, "spike": 7e4, "reads": 0.6, "storage": "About 200 million active carts at 2 KB: around 400 GB, kept 30 days.", "p95": 120, "p99": 300, "availability": "99.95%, writes included", "budget": 14e3 }, "reported": [{ "company": "Amazon", "asked": "Design the shopping cart for an online store.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/en/advice/amazon-system-design-interview", "date": "2026-04-30", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Cart actions answer in 120 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 120, "fix": "Look for the busiest part on the path and give it headroom." }, { "id": "peak", "label": "99.9% of requests succeed at the 50,000 a second sale peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Twenty thousand writes a second need a store that scales writes: add NoSQL nodes or shards." }, { "id": "stored", "label": "Every cart change is stored", "scen": "normal", "metric": "writes_stored", "op": ">=", "value": 0.999, "fix": "Wire the app servers to a durable store." }, { "id": "app-fail", "label": "99.9% of requests succeed when an app server dies", "scen": "appfail", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Keep spare app capacity: losing one instance must not tip the rest over." }, { "id": "zone", "label": "98% of requests succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 98, "fix": "A store with one primary stops writes while it fails over. A multi-node store that keeps writing on the surviving nodes does not." }, { "id": "budget", "label": "Costs no more than $14,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 14e3, "fix": "Check for tiers that sit mostly idle." }], "reference": { "summary": "Stateless app servers behind load balancers read and write each cart by its key in a NoSQL store spread over three zones. Any node can take a write, so losing a zone leaves the others accepting changes.", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280, "label": "Shoppers" }, { "id": "lb", "kind": "lb", "x": 280, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 480, "y": 280, "n": 63 }, { "id": "db", "kind": "nosql", "x": 760, "y": 280, "n": 6 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "db"]], "decisions": ["A NoSQL key-value store keyed by cart id: no joins are needed, and six nodes take 90,000 a second, so the 50,000 peak leaves room even with a zone gone.", "Writes are accepted by any healthy node. A zone failure removes two nodes and the rest keep writing; there is no primary to fail over.", "Sixty-three app servers carry the sale-day peak with room to spare, and 42 of them still carry a normal day after a zone loss.", "No cache: carts are personal, so the same key is rarely read twice before it changes. A cache would add cost and a stale-read risk for little gain."], "tradeoffs": ["Accepting writes on any node means two devices can change the same cart at once. Merging the two versions (keep every added item) is cheaper for the business than refusing a write.", "A SQL database would give stronger guarantees and joins, but a single primary would cap writes and stop them during failover.", "Keeping 30 days of carts in the hot store is simple; moving old carts to cheaper storage saves money at the cost of a slower first load."], "flow": [{ "node": "users", "say": "A shopper taps Add to cart." }, { "node": "lb", "say": "A load balancer picks an app server." }, { "node": "app", "say": "The app server writes the change to the cart's key." }, { "node": "db", "say": "The NoSQL store stores it on several nodes across zones and acknowledges." }] }, "alt": [{ "name": "A sharded NoSQL cluster behind a gateway", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280 }, { "id": "gw", "kind": "gateway", "x": 280, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 480, "y": 280, "n": 63 }, { "id": "db", "kind": "nosql", "x": 760, "y": 280, "n": 3, "shards": 2 }], "edges": [["users", "gw"], ["gw", "app"], ["app", "db"]] }], "bad": [{ "name": "One SQL primary with replicas", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280 }, { "id": "lb", "kind": "lb", "x": 280, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 480, "y": 280, "n": 63 }, { "id": "db", "kind": "sql", "x": 760, "y": 280, "replicas": 4, "shards": 6 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "db"]] }, { "name": "Two NoSQL nodes", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280 }, { "id": "lb", "kind": "lb", "x": 280, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 480, "y": 280, "n": 63 }, { "id": "db", "kind": "nosql", "x": 760, "y": 280, "n": 2 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "db"]] }] }, { "id": "id-generator", "title": "Design a distributed ID generator", "level": "medium", "order": 14, "minutes": 35, "experience": ["mid", "senior"], "topics": ["Stateless services", "Capacity planning", "Tail latency"], "concepts": ["unique ids", "load balancing", "fault tolerance"], "lessons": ["problem:id-generator", "concept:unique-ids", "concept:load-balancing", "concept:fault-tolerance"], "brief": "Every service in a large company asks one internal service for unique, roughly time-ordered 64-bit IDs before it writes a row: 120,000 requests a second, 200,000 at the daily peak. Each ID is made from a timestamp, a machine number and a counter, so no database is involved and two machines can never hand out the same ID. Because every write in the company waits on it, the service must be very fast at the tail and must not go down.", "functional": ["Return a unique 64-bit ID that sorts roughly by creation time.", "Never return the same ID twice, across all machines."], "nonfunctional": ["Very fast: p99 under 80 ms at the peak, internal network included.", "The 200,000 a second peak is served.", "Losing a zone costs no more than 1% of requests.", "Losing a server costs nothing noticeable."], "limits": "The simulator checks capacity, tail latency, zone loss and cost. It does not model clocks: the reference explains how each machine gets its number and what happens if its clock goes backwards. The model adds 35 ms for the first network hop, which is generous for an internal call.", "hints": ["There is no database: each server makes IDs on its own. So what limits the service?", "Look at every part on the path, including the load balancer. How many requests a second does one take?", "Tail latency grows quickly as a part gets busy. Size for the peak with headroom, not just for the average.", "A zone failure takes a third of every group, load balancers included."], "traffic": { "rps": 12e4, "peak": 2e5, "spike": 25e4, "reads": 0.999, "storage": "None: IDs are computed, not stored. Each server keeps only its machine number.", "p95": 60, "p99": 80, "availability": "99.99%: every write in the company depends on it", "budget": 6e3 }, "reported": [{ "company": "Google", "asked": "Design a system that hands out unique IDs across many machines.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/blogs/tech/google-system-design-interview", "date": "2022-11-14", "confidence": "medium" }], "check": [{ "id": "p99", "label": "p99 stays under 80 ms at the 200,000 a second peak", "scen": "peak", "metric": "p99", "op": "<=", "value": 80, "fix": "Waiting time grows as 1 ÷ (1 − utilisation). Keep the ID servers and the load balancers well under 70% busy at the peak." }, { "id": "peak", "label": "99.99% of requests succeed at the peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.99, "fix": "Every tier must carry 200,000 a second, including the load balancers (60,000 each in this model)." }, { "id": "app-fail", "label": "99.99% succeed when a server in every group dies", "scen": "appfail", "metric": "avail", "op": ">=", "value": 99.99, "fix": "Keep enough spare that losing one instance changes nothing." }, { "id": "zone", "label": "99% succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99, "fix": "Run three or more load balancers and enough servers that two thirds carry normal traffic." }, { "id": "budget", "label": "Costs no more than $6,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 6e3, "fix": "ID generation is light work. A web-class server takes about 4,000 a second here; app servers cost more per request." }], "reference": { "summary": "Six load balancers spread requests over light web-class ID servers. Each server builds IDs from the time, its own machine number and a counter, so no request touches a database.", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280, "label": "Internal services" }, { "id": "lb", "kind": "lb", "x": 340, "y": 280, "n": 6 }, { "id": "web", "kind": "web", "x": 620, "y": 280, "n": 75 }], "edges": [["users", "lb"], ["lb", "web"]], "decisions": ["No database on the request path: timestamp (41 bits), machine number (10 bits) and a per-millisecond counter (12 bits) make every ID unique without coordination.", "Light web-class servers: 75 of them take 300,000 a second, so the 200,000 peak keeps them about two thirds busy and the tail short.", "Six load balancers: one takes 60,000 a second, so six carry the peak with room, and losing a zone still leaves 240,000 a second.", "Machine numbers are handed out once at start-up (from a small config store), never per request."], "tradeoffs": ["Time-ordered IDs reveal roughly when a row was made; random IDs hide that but index worse.", "A clock that jumps backwards could repeat IDs; servers refuse to issue IDs until their clock passes the last one they used.", "Clients can fetch IDs in batches of 100 to cut the request rate a hundredfold, at the cost of gaps in the sequence."], "flow": [{ "node": "users", "say": "The orders service needs an ID before it writes a new order." }, { "node": "lb", "say": "A load balancer picks an ID server." }, { "node": "web", "say": "The server combines the current millisecond, its machine number and its counter, and returns the ID. Nothing else is touched." }] }, "alt": [{ "name": "A gateway pool in front", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280 }, { "id": "gw", "kind": "gateway", "x": 340, "y": 280, "n": 15 }, { "id": "web", "kind": "web", "x": 620, "y": 280, "n": 75 }], "edges": [["users", "gw"], ["gw", "web"]] }], "bad": [{ "name": "Two load balancers", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280 }, { "id": "lb", "kind": "lb", "x": 340, "y": 280, "n": 2 }, { "id": "web", "kind": "web", "x": 620, "y": 280, "n": 75 }], "edges": [["users", "lb"], ["lb", "web"]] }, { "name": "Just enough servers", "nodes": [{ "id": "users", "kind": "client", "x": 90, "y": 280 }, { "id": "lb", "kind": "lb", "x": 340, "y": 280, "n": 6 }, { "id": "web", "kind": "web", "x": 620, "y": 280, "n": 52 }], "edges": [["users", "lb"], ["lb", "web"]] }] }, { "id": "news-site", "title": "Design a news website", "level": "medium", "order": 15, "minutes": 35, "experience": ["entry", "mid"], "topics": ["CDNs", "Traffic spikes", "Cost"], "concepts": ["cdn", "caching", "scaling"], "lessons": ["concept:cdn", "concept:caching", "concept:scaling"], "brief": "A national news site serves 6,000 requests a second on a quiet day. When big news breaks, everyone opens the same few articles at once and traffic jumps to 150,000 a second within seconds, then stays high for half a minute before settling. Articles are written by a newsroom of a few hundred people; readers only read. The site is funded by adverts, so the monthly bill matters as much as staying up.", "functional": ["Readers open the home page and articles.", "Editors publish and update articles; updates appear within a minute."], "nonfunctional": ["Pages load fast: p95 under 150 ms.", "When news breaks, 99.5% of readers still get the page.", "The origin servers are never overloaded, even in a spike.", "It costs no more than $2,500 a month."], "limits": "The simulator checks capacity, cache behaviour, spikes and cost. It does not model cache invalidation when an editor updates an article; the reference explains the short expiry and purge that keep pages fresh.", "hints": ["Compare the spike with the normal day: 25 times more traffic. Sizing servers for the spike would be expensive for 30 seconds a day.", "Every reader of a breaking story gets the same page. Where can that page be served without reaching your servers?", "With most requests answered at the edge, how many origin servers do you actually need? Check the bill."], "traffic": { "rps": 6e3, "peak": 15e3, "spike": 15e4, "reads": 0.999, "storage": "About 2 million articles with images at about 2 MB each: about 4 TB, mostly images in object storage.", "p95": 150, "p99": 400, "availability": "99.9%; 99.5% during a breaking-news spike", "budget": 2500 }, "reported": [{ "company": "Amazon", "asked": "Design a website that publishes news.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/en/advice/amazon-system-design-interview", "date": "2026-04-30", "confidence": "medium" }, { "company": "Google", "asked": "Design the front page of a site that collects stories from many newspapers.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/blogs/tech/google-system-design-interview", "date": "2022-11-14", "confidence": "low" }], "check": [{ "id": "fast", "label": "Pages load in 150 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 150, "fix": "Serve pages from the edge, close to readers." }, { "id": "spike", "label": "99.5% of readers get the page when news breaks", "scen": "spike", "metric": "avail", "op": ">=", "value": 99.5, "fix": "Put a CDN in front so the spike is answered at the edge, not by your servers." }, { "id": "origin", "label": "Origin servers stay under 100% busy during the spike", "scen": "spike", "metric": "util:web", "op": "<=", "value": 1, "fix": "With a CDN answering most requests, the origin sees only misses. Give it enough web servers for those." }, { "id": "edge", "label": "At least 90% of page reads are answered by a CDN or cache", "scen": "normal", "metric": "reads_cached", "op": ">=", "value": 0.9, "fix": "Articles are the same for every reader: cache them at the edge with a short expiry." }, { "id": "cold", "label": "99% of requests succeed when the CDN's cache is emptied", "scen": "cold", "metric": "avail", "op": ">=", "value": 99, "fix": "After a purge every request reaches the origin for a while. Give the origin enough room for a normal day without the CDN." }, { "id": "budget", "label": "Costs no more than $2,500 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 2500, "fix": "Do not size the origin for the spike; the CDN takes it." }], "reference": { "summary": "A CDN serves pages and images with a one-minute expiry, absorbing breaking-news spikes at the edge. A small origin of web servers renders pages from a Postgres database with a Redis cache, sized for a normal day without the CDN.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Readers" }, { "id": "cdn", "kind": "cdn", "x": 250, "y": 280, "hit": 0.96 }, { "id": "lb", "kind": "lb", "x": 420, "y": 280 }, { "id": "web", "kind": "web", "x": 580, "y": 280, "n": 3 }, { "id": "cache", "kind": "cache", "x": 760, "y": 160 }, { "id": "db", "kind": "sql", "x": 900, "y": 300, "replicas": 1 }], "edges": [["users", "cdn"], ["cdn", "lb"], ["lb", "web"], ["web", "cache"], ["cache", "db"], ["web", "db"]], "decisions": ["The CDN answers about 96% of requests: in a 150,000 a second spike only about 6,000 a second reach the origin.", "Three web servers take 12,000 a second: enough for the spike's misses, and for a normal day with the CDN's cache emptied.", "Redis in front of Postgres: the origin's page renders mostly read from memory, so one database with a standby is plenty.", "A one-minute expiry keeps updates fresh; a purge on publish replaces an article at once when it matters."], "tradeoffs": ["Personalised parts (a reader's saved articles) cannot be cached at the edge; load them separately after the page.", "A longer expiry lowers cost further but delays corrections, which matters for a news site.", "Pre-rendering popular pages to object storage removes the origin from the path altogether, at the cost of a publishing pipeline."], "flow": [{ "node": "users", "say": "News breaks and a reader opens the story." }, { "node": "cdn", "say": "The edge has the page from a few seconds ago and returns it." }, { "node": "web", "say": "Once a minute per article, a miss reaches a web server, which renders the page." }, { "node": "cache", "say": "The article comes from Redis; on a miss from Postgres." }] }, "alt": [{ "name": "Pre-rendered pages, no cache", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "cdn", "kind": "cdn", "x": 250, "y": 280, "hit": 0.97 }, { "id": "lb", "kind": "lb", "x": 420, "y": 280 }, { "id": "web", "kind": "web", "x": 580, "y": 280, "n": 3 }, { "id": "db", "kind": "sql", "x": 860, "y": 280, "replicas": 1 }], "edges": [["users", "cdn"], ["cdn", "lb"], ["lb", "web"], ["web", "db"]] }], "bad": [{ "name": "Scale the servers for the spike", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 250, "y": 280, "n": 3 }, { "id": "web", "kind": "web", "x": 450, "y": 280, "n": 40 }, { "id": "cache", "kind": "cache", "x": 700, "y": 160, "hit": 0.95 }, { "id": "db", "kind": "sql", "x": 880, "y": 300, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["cache", "db"]] }, { "name": "A CDN with a tiny origin", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "cdn", "kind": "cdn", "x": 250, "y": 280, "hit": 0.96 }, { "id": "lb", "kind": "lb", "x": 420, "y": 280 }, { "id": "web", "kind": "web", "x": 580, "y": 280 }, { "id": "cache", "kind": "cache", "x": 760, "y": 160 }, { "id": "db", "kind": "sql", "x": 900, "y": 300, "replicas": 1 }], "edges": [["users", "cdn"], ["cdn", "lb"], ["lb", "web"], ["web", "cache"], ["cache", "db"], ["web", "db"]] }] }, { "id": "photo-upload", "title": "Design a photo upload service", "level": "medium", "order": 16, "minutes": 40, "experience": ["mid"], "topics": ["Background processing", "Object storage", "Slow dependencies"], "concepts": ["object storage", "queues", "cdn"], "lessons": ["concept:object-storage", "concept:queues", "concept:cdn"], "brief": "People upload photos from their phones and browse their albums and friends' albums. The service takes 3,000 requests a second, 6,000 in the evening; a quarter of them are uploads. After each upload, thumbnails in three sizes must be made, which takes real CPU time. Browsing must stay quick even while thumbnails are being made, and an upload must never be lost if processing falls behind or a database slows down.", "functional": ["Upload a photo and get it back in the album straight away.", "Make thumbnails in three sizes for every upload.", "Browse albums and open full-size photos."], "nonfunctional": ["Uploads and browsing are acknowledged fast: p95 under 200 ms.", "Every upload is recorded durably.", "Thumbnail work never slows the upload request: it is queued.", "When thumbnail making slows down for 30 seconds, the backlog clears within two minutes.", "When the databases slow down five times, 99% of requests still succeed."], "limits": "The simulator checks routing, queueing, backlogs, slow dependencies and cost. It does not move photo bytes: the reference explains how phones upload straight to object storage with a presigned URL, so only metadata passes through the servers.", "hints": ["Making thumbnails takes far longer than recording an upload. Should the user wait for it?", "Put the slow work on a queue and let workers do it at their own pace. How many workers keep up with 1,500 uploads a second at the peak?", "Browsing is mostly reads of album lists that change rarely. Keep them off the database.", "When a database gets five times slower, the parts waiting on it get busier too. Where do you need headroom?"], "traffic": { "rps": 3e3, "peak": 6e3, "spike": 1e4, "reads": 0.75, "storage": "About 60 million photos a day at 3 MB with thumbnails: about 180 TB a day in object storage; metadata is small.", "p95": 200, "p99": 500, "availability": "99.9%", "budget": 6e3 }, "reported": [{ "company": "Amazon", "asked": "Design a service where people upload pictures.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/en/advice/amazon-system-design-interview", "date": "2026-04-30", "confidence": "medium" }, { "company": "Google", "asked": "Design a website for sharing photos.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/blogs/tech/google-system-design-interview", "date": "2022-11-14", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Requests are answered in 200 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 200, "fix": "Do not make the user wait for thumbnails; acknowledge as soon as the upload is recorded and queued." }, { "id": "queued", "label": "Thumbnail work is queued", "scen": "normal", "metric": "writes_queued", "op": ">=", "value": 0.99, "fix": "Have the app servers publish an upload event to a queue; workers make the thumbnails." }, { "id": "stored", "label": "Every upload is recorded durably", "scen": "normal", "metric": "writes_stored", "op": ">=", "value": 0.99, "fix": "Connect workers to the queue and to the database where uploads are recorded." }, { "id": "peak", "label": "99.9% of requests succeed at the 6,000 a second evening peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Size the app tier and the read path for the evening." }, { "id": "backlog", "label": "After a 30-second thumbnail slowdown, the backlog clears within two minutes", "scen": "backlog", "metric": "drain_s", "op": "<=", "value": 120, "fix": "Workers need spare capacity above the upload rate: each takes about 300 jobs a second here." }, { "id": "slow", "label": "99% of requests succeed when the databases get five times slower", "scen": "slowdep", "metric": "avail", "op": ">=", "value": 99, "fix": "Keep album reads in a cache so a slow database touches fewer requests, and leave headroom in front of it." }, { "id": "budget", "label": "Costs no more than $6,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 6e3, "fix": "Look for tiers that sit mostly idle at normal traffic: every instance is paid for every month." }], "reference": { "summary": "App servers record each upload and put a job on a queue, answering at once; workers make thumbnails and write the results. Album pages read through Redis to Postgres; photos themselves live in object storage behind a CDN.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Phones" }, { "id": "lb", "kind": "lb", "x": 230, "y": 280 }, { "id": "app", "kind": "app", "x": 390, "y": 280, "n": 8 }, { "id": "cache", "kind": "cache", "x": 570, "y": 140 }, { "id": "q", "kind": "queue", "x": 570, "y": 420 }, { "id": "wk", "kind": "worker", "x": 740, "y": 420, "n": 8 }, { "id": "db", "kind": "sql", "x": 900, "y": 240, "replicas": 1 }, { "id": "blob", "kind": "blob", "x": 740, "y": 120 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "q"], ["app", "blob"], ["cache", "db"], ["q", "wk"], ["wk", "db"]], "decisions": ["Uploads are acknowledged once queued: the phone sees the photo in its album at once, with a placeholder until the thumbnails arrive.", "Eight workers take 2,400 jobs a second against 750 uploads normally and 1,500 at the peak; that spare drains a backlog in well under two minutes.", "Album lists come from Redis, so a slow database delays only cache misses and the workers' writes.", "Photo bytes go straight from the phone to object storage with a presigned URL; the servers handle only metadata."], "tradeoffs": ["Making thumbnails on upload costs work for photos nobody opens; making them on first view saves that work but makes the first viewer wait.", "Many small workers recover faster from a backlog than a few big ones, but each holds its own connection to the database.", "A CDN in front of object storage cuts the cost and latency of photo downloads for popular albums."], "flow": [{ "node": "users", "say": "A phone uploads a photo straight to object storage, then tells the service about it." }, { "node": "app", "say": "The app server records the upload and queues a thumbnail job, then answers." }, { "node": "q", "say": "The job waits for a free worker." }, { "node": "wk", "say": "A worker makes three thumbnails and records them." }, { "node": "db", "say": "Postgres stores the photo's details; album pages read them through Redis." }] }, "alt": [{ "name": "Kafka and a NoSQL metadata store", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280 }, { "id": "app", "kind": "app", "x": 390, "y": 280, "n": 8 }, { "id": "cache", "kind": "cache", "x": 570, "y": 140 }, { "id": "k", "kind": "kafka", "x": 570, "y": 420 }, { "id": "wk", "kind": "worker", "x": 740, "y": 420, "n": 9 }, { "id": "db", "kind": "nosql", "x": 900, "y": 240, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "k"], ["cache", "db"], ["k", "wk"], ["wk", "db"]] }], "bad": [{ "name": "Thumbnails inside the request", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280 }, { "id": "app", "kind": "app", "x": 390, "y": 280, "n": 8 }, { "id": "cache", "kind": "cache", "x": 570, "y": 140 }, { "id": "db", "kind": "sql", "x": 900, "y": 240, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]] }, { "name": "Too few workers", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280 }, { "id": "app", "kind": "app", "x": 390, "y": 280, "n": 8 }, { "id": "cache", "kind": "cache", "x": 570, "y": 140 }, { "id": "q", "kind": "queue", "x": 570, "y": 420 }, { "id": "wk", "kind": "worker", "x": 740, "y": 420, "n": 2 }, { "id": "db", "kind": "sql", "x": 900, "y": 240, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "q"], ["cache", "db"], ["q", "wk"], ["wk", "db"]] }, { "name": "No cache in front of the database", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280 }, { "id": "app", "kind": "app", "x": 390, "y": 280, "n": 8 }, { "id": "q", "kind": "queue", "x": 570, "y": 420 }, { "id": "wk", "kind": "worker", "x": 740, "y": 420, "n": 8 }, { "id": "db", "kind": "sql", "x": 900, "y": 240 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "db"], ["app", "q"], ["q", "wk"], ["wk", "db"]] }] }, { "id": "order-events", "title": "Design an order events API", "level": "medium", "order": 17, "minutes": 40, "experience": ["mid", "senior"], "topics": ["Event ingestion", "Logs", "Replay"], "concepts": ["stream processing", "queues", "idempotency"], "lessons": ["problem:webhooks", "concept:stream-processing", "concept:queues", "concept:idempotency"], "brief": "A web store's checkout, payment, warehouse and delivery systems all report what happens to each order as events: placed, paid, packed, shipped, delivered. An API takes those events, 25,000 a second normally and 60,000 on a sale day, and organises them so customer service and the order-tracking page can read an order's history. Several teams consume the same events for their own purposes, so events must be kept, in order, and none may be lost when a consumer falls behind.", "functional": ["Accept an order event and acknowledge it.", "Keep every event for each order, in order.", 'Answer "what happened to order 123?" for the tracking page.'], "nonfunctional": ["Producers get an acknowledgement fast: p95 under 100 ms.", "The 60,000 a second sale-day peak is accepted in full.", "Every event passes through a durable log before it is processed.", "After consumers slow down for 30 seconds, they catch up within three minutes.", "The event store stays under 80% busy at the peak."], "limits": "The simulator checks throughput, buffering, catch-up time and cost. It does not model ordering within a partition or replaying old events; the reference explains how partitioning by order id keeps each order's events in sequence.", "hints": ["Eighty-five events in a hundred are writes. A message queue tops out at 50,000 a second in this model; is that enough with headroom?", "Several teams read the same events. A log keeps them for everyone; a queue hands each message to one consumer.", "Consumers that run exactly at the event rate never catch up after a slowdown. How much spare do they need?"], "traffic": { "rps": 25e3, "peak": 6e4, "spike": 8e4, "reads": 0.15, "storage": "About 2 billion events a day at 500 bytes: about 1 TB a day, kept 30 days in the log and a year in the store.", "p95": 100, "p99": 300, "availability": "99.95% of events accepted", "budget": 12e3 }, "reported": [{ "company": "Amazon", "asked": "Design an API that receives a web shop's order events and keeps them organised.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/en/advice/amazon-system-design-interview", "date": "2026-04-30", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Producers are acknowledged in 100 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 100, "fix": "Acknowledge as soon as the event is in the log, and keep the API tier under 80% busy." }, { "id": "peak", "label": "99.95% of events are accepted at the 60,000 a second peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.95, "fix": "Every part on the write path must carry 51,000 writes a second with room, including the log." }, { "id": "logged", "label": "Every event passes through a durable log or queue", "scen": "normal", "metric": "writes_queued", "op": ">=", "value": 0.99, "fix": "Have the API publish events to a log instead of writing them to the store directly." }, { "id": "stored", "label": "Every event reaches the event store", "scen": "normal", "metric": "writes_stored", "op": ">=", "value": 0.99, "fix": "Connect consumers to the log, and the consumers to the store." }, { "id": "catch-up", "label": "After a 30-second consumer slowdown, they catch up within three minutes", "scen": "backlog", "metric": "drain_s", "op": "<=", "value": 180, "fix": "Give the consumers spare capacity above the normal event rate." }, { "id": "store", "label": "The event store stays under 80% busy at the peak", "scen": "peak", "metric": "util:nosql", "op": "<=", "value": 0.8, "fix": "Add nodes to the store, or keep tracking-page reads in a cache." }, { "id": "budget", "label": "Costs no more than $12,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 12e3, "fix": "Look for tiers that sit mostly idle at normal traffic: every instance is paid for every month." }], "reference": { "summary": "Producers post events to a thin API tier that appends them to Kafka, partitioned by order id, and acknowledges. Consumer app servers write each order's events to a NoSQL store keyed by order; other teams read the same Kafka topic.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Order systems" }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "web", "kind": "web", "x": 390, "y": 280, "n": 20 }, { "id": "k", "kind": "kafka", "x": 560, "y": 400 }, { "id": "cons", "kind": "app", "x": 720, "y": 400, "n": 40 }, { "id": "db", "kind": "nosql", "x": 880, "y": 260, "n": 6 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "k"], ["web", "db"], ["k", "cons"], ["cons", "db"]], "decisions": ["Kafka, not a queue: it carries 200,000 a second, keeps events for 30 days, and lets each team read the same topic at its own pace.", "Partition by order id: all of one order's events land in one partition, so they are read back in the order they happened.", "Forty consumers take 48,000 a second against 21,250 normal writes; that spare drains a 30-second slowdown in well under three minutes.", "Six NoSQL nodes hold each order's history under its id; at the peak's 51,000 writes they are under 60% busy."], "tradeoffs": ["Acknowledging after the log means the tracking page can lag a second behind; acknowledging after the store would make producers wait on it.", "Producers retry on timeouts, so an event can arrive twice. Consumers skip an event id they have already stored.", "Thirty days in Kafka costs storage but lets a new team replay a month of history."], "flow": [{ "node": "users", "say": "The warehouse reports that order 123 was packed." }, { "node": "web", "say": "The API appends the event to Kafka under order 123's partition and acknowledges." }, { "node": "k", "say": "The event is durable and available to every team." }, { "node": "cons", "say": "A consumer reads it and adds it to order 123's history." }, { "node": "db", "say": "The tracking page reads the whole history by order id." }] }, "alt": [{ "name": "Light consumers on web-class servers", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "web", "kind": "web", "x": 390, "y": 280, "n": 20 }, { "id": "k", "kind": "kafka", "x": 560, "y": 400 }, { "id": "wk", "kind": "web", "x": 720, "y": 400, "n": 12 }, { "id": "db", "kind": "nosql", "x": 880, "y": 260, "n": 3, "shards": 2 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "k"], ["web", "db"], ["k", "wk"], ["wk", "db"]] }], "bad": [{ "name": "A message queue as the log", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "web", "kind": "web", "x": 390, "y": 280, "n": 20 }, { "id": "q", "kind": "queue", "x": 560, "y": 400 }, { "id": "cons", "kind": "app", "x": 720, "y": 400, "n": 40 }, { "id": "db", "kind": "nosql", "x": 880, "y": 260, "n": 6 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "q"], ["web", "db"], ["q", "cons"], ["cons", "db"]] }, { "name": "Consumers at the event rate", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "web", "kind": "web", "x": 390, "y": 280, "n": 20 }, { "id": "k", "kind": "kafka", "x": 560, "y": 400 }, { "id": "cons", "kind": "app", "x": 720, "y": 400, "n": 18 }, { "id": "db", "kind": "nosql", "x": 880, "y": 260, "n": 6 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "k"], ["web", "db"], ["k", "cons"], ["cons", "db"]] }] }, { "id": "web-cache", "title": "Design a caching layer for a slow origin", "level": "medium", "order": 18, "minutes": 35, "experience": ["mid"], "topics": ["Cache sizing", "Origin protection", "Warm-up"], "concepts": ["caching", "fault tolerance", "latency"], "lessons": ["concept:caching", "concept:latency", "concept:fault-tolerance"], "brief": "A product catalogue is served by an old database that cannot be changed and handles at most 4,000 queries a second. Shoppers request product pages at 40,000 a second, 80,000 at the peak. Prices and stock change, so cached entries expire after 60 seconds. Design the caching layer that lets this origin survive, including the moments when the cache is restarted empty, when a zone is lost, and when the origin itself is having a slow day.", "functional": ["Serve product data for a page request.", "Cached entries expire after 60 seconds so prices stay current."], "nonfunctional": ["Product data arrives fast: p95 under 100 ms.", "The 80,000 a second peak is served.", "The origin database stays under 80% busy at the peak.", "While an empty cache warms up, at least 85% of requests still succeed.", "When the origin gets five times slower, 99% of requests still succeed.", "Losing an availability zone costs no more than 3% of requests."], "limits": "The simulator checks hit rates, capacity, warm-up, zone loss and slow dependencies. It does not model which keys are cached or request coalescing; the reference explains how coalescing stops a thousand misses for one key from all reaching the origin.", "hints": ["At a 90% hit rate, how many requests a second still reach the origin at the peak? Compare that with 4,000.", "One Redis node takes 100,000 a second here, but losing it loses everything cached on it. How many nodes survive a zone loss?", "With the cache empty, everything reaches the origin. You cannot change the origin's capacity, so how can you keep most requests succeeding while the cache refills?", "Read replicas of the origin multiply its read capacity, if you are allowed to add them."], "traffic": { "rps": 4e4, "peak": 8e4, "spike": 1e5, "reads": 0.995, "storage": "About 5 million products at 4 KB of cached data each: about 20 GB, which fits in memory across a few nodes.", "p95": 100, "p99": 250, "availability": "99.9%", "budget": 6e3 }, "reported": [{ "company": "Google", "asked": "Build a cache whose entries expire after a time to live.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/blogs/tech/google-system-design-interview", "date": "2022-11-14", "confidence": "medium" }, { "company": "Google", "asked": "Design a cache that keeps web pages in memory.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/blogs/tech/google-system-design-interview", "date": "2022-11-14", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Product data arrives in 100 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 100, "fix": "Answer most requests from memory and keep every tier under 80% busy." }, { "id": "peak", "label": "99.9% of requests succeed at the 80,000 a second peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "At the peak, the misses alone may exceed what the origin can take. Raise the hit rate or the origin's read capacity." }, { "id": "origin", "label": "The origin stays under 80% busy at the peak", "scen": "peak", "metric": "util:sql", "op": "<=", "value": 0.8, "fix": "Fewer misses or more read capacity: a higher hit rate, or read replicas on the origin." }, { "id": "cold", "label": "At least 85% of requests succeed while an empty cache warms up", "scen": "cold", "metric": "avail", "op": ">=", "value": 85, "fix": "With an empty cache the origin sees everything. Read replicas give it more room to survive the warm-up." }, { "id": "slow", "label": "99% of requests succeed when the origin gets five times slower", "scen": "slowdep", "metric": "avail", "op": ">=", "value": 99, "fix": "A slower origin holds each query longer, so it saturates sooner. Keep it well below its limit." }, { "id": "zone", "label": "97% of requests succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 97, "fix": "Run three or more of every part. A single cache node in the lost zone sends every request to the origin." }, { "id": "budget", "label": "Costs no more than $6,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 6e3, "fix": "Cache nodes are cheap per request compared with app servers or origin replicas." }], "reference": { "summary": "Web servers read through a three-node Redis cluster with a 60-second expiry. The origin gets three read replicas, so it survives the warm-up after a cache restart and keeps headroom at the peak.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Shoppers" }, { "id": "lb", "kind": "lb", "x": 240, "y": 280, "n": 3 }, { "id": "web", "kind": "web", "x": 420, "y": 280, "n": 30 }, { "id": "cache", "kind": "cache", "x": 620, "y": 160, "n": 3, "hit": 0.95 }, { "id": "db", "kind": "sql", "x": 820, "y": 300, "replicas": 3 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["cache", "db"]], "decisions": ["A 95% hit rate: at the peak only about 4,000 requests a second reach the origin, and the replicas spread them so it stays far below its limit.", "Three Redis nodes, keys spread by consistent hashing: losing a zone loses a third of the cached keys, which refill within a minute.", "Three read replicas: during a cold start the origin can answer 16,000 a second, so most of the 40,000 still succeed while the cache fills.", "Web servers read through the cache only; a miss is filled by the cache from the origin, so the origin is never hit twice for the same miss."], "tradeoffs": ["A longer expiry raises the hit rate but serves older prices. Sixty seconds is the business's limit here.", "Warming the cache before sending traffic (replaying the hottest keys) would avoid the cold start altogether, at the cost of a slower restart.", "Replicas cost money every day to cover a rare event; request coalescing and serving slightly stale data during warm-up are cheaper partial answers."], "flow": [{ "node": "users", "say": "A shopper opens a product page." }, { "node": "web", "say": "A web server asks Redis for product 42." }, { "node": "cache", "say": "Hit: returned from memory. Miss: the cache fetches from the origin, stores it for 60 seconds and returns it." }, { "node": "db", "say": "A replica of the origin answers the miss." }] }, "alt": [{ "name": "A CDN in front of the cache", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "cdn", "kind": "cdn", "x": 220, "y": 280, "hit": 0.6 }, { "id": "lb", "kind": "lb", "x": 360, "y": 280, "n": 3 }, { "id": "web", "kind": "web", "x": 520, "y": 280, "n": 15 }, { "id": "cache", "kind": "cache", "x": 700, "y": 160, "n": 3, "hit": 0.9 }, { "id": "db", "kind": "sql", "x": 860, "y": 300, "replicas": 3 }], "edges": [["users", "cdn"], ["cdn", "lb"], ["lb", "web"], ["web", "cache"], ["cache", "db"]] }], "bad": [{ "name": "One big cache node", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 240, "y": 280, "n": 3 }, { "id": "web", "kind": "web", "x": 420, "y": 280, "n": 30 }, { "id": "cache", "kind": "cache", "x": 620, "y": 160, "hit": 0.95 }, { "id": "db", "kind": "sql", "x": 820, "y": 300, "replicas": 3 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["cache", "db"]] }, { "name": "The origin as it is", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 240, "y": 280, "n": 3 }, { "id": "web", "kind": "web", "x": 420, "y": 280, "n": 30 }, { "id": "cache", "kind": "cache", "x": 620, "y": 160, "n": 3, "hit": 0.95 }, { "id": "db", "kind": "sql", "x": 820, "y": 300 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["cache", "db"]] }] }, { "id": "voting", "title": "Design an online voting system for a live show", "level": "medium", "order": 19, "minutes": 40, "experience": ["mid", "senior"], "topics": ["Write spikes", "Durable buffering", "Abuse limits"], "concepts": ["queues", "rate limiting", "idempotency"], "lessons": ["concept:queues", "concept:rate-limiting", "concept:idempotency"], "brief": 'A live TV talent show opens voting for five minutes at the end of each episode. Outside that window the voting site idles at 1,000 requests a second, mostly people checking results. When the host says "lines are open", votes jump to 50,000 a second within seconds. Nine requests in ten during the window are votes. Every vote that gets "thank you" must be counted, nobody may vote more than allowed, and the results page must keep working throughout.', "functional": ["Cast a vote for a contestant during the voting window.", "Count every accepted vote exactly once.", "Show results after the window closes."], "nonfunctional": ["A vote is acknowledged fast: p95 under 200 ms, even in the rush.", "At least 99% of requests succeed during the rush.", "Every accepted vote passes through a durable buffer and is counted within two minutes of the rush ending.", "The vote database is never swamped: under 80% busy during the rush.", "Every request reaching the app servers has passed a per-voter rate limit."], "limits": "The simulator checks capacity, buffering, count delay, abuse limiting and cost. It does not model voter identity or duplicate detection; the reference explains the idempotency key that makes a retried vote count once.", "hints": ['Fifty thousand writes a second is far more than one database takes. Must the vote be stored before the voter hears "thank you"?', "A durable buffer can accept the rush at once and let consumers count at a pace the database can take.", "How fast must the consumers be so the backlog is gone two minutes after the rush?", "Voting limits are enforced before the app servers see the request."], "traffic": { "rps": 1e3, "peak": 3e3, "spike": 5e4, "reads": 0.1, "storage": "Up to 15 million votes per episode at 100 bytes: about 1.5 GB per episode.", "p95": 200, "p99": 500, "availability": "99% of requests during the rush", "budget": 9e3 }, "reported": [{ "company": "Amazon", "asked": "Design a system for casting votes electronically.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/en/advice/amazon-system-design-interview", "date": "2026-04-30", "confidence": "low" }], "check": [{ "id": "fast", "label": "Votes are acknowledged within 200 ms at p95 during the rush", "scen": "spike", "metric": "p95", "op": "<=", "value": 200, "fix": "Acknowledge once the vote is in the buffer; do not wait for the database." }, { "id": "rush", "label": "99% of requests succeed during the rush", "scen": "spike", "metric": "avail", "op": ">=", "value": 99, "fix": "Every part on the vote path must take 45,000 writes a second, buffer included." }, { "id": "buffered", "label": "Every vote passes through a durable buffer", "scen": "normal", "metric": "writes_queued", "op": ">=", "value": 0.99, "fix": "Publish votes to a queue or log from the app servers." }, { "id": "counted", "label": "Every vote reaches the vote store", "scen": "normal", "metric": "writes_stored", "op": ">=", "value": 0.99, "fix": "Connect consumers to the buffer and to the database." }, { "id": "count-delay", "label": "Votes still waiting after the rush are counted within two minutes", "scen": "spike", "metric": "drain_s", "op": "<=", "value": 120, "fix": "Add consumers: they decide how fast the backlog of votes is counted." }, { "id": "db", "label": "The vote database stays under 80% busy during the rush", "scen": "spike", "metric": "util:sql", "op": "<=", "value": 0.8, "fix": "Let consumers write at a steady pace below the database's limit, and keep results reads off it." }, { "id": "limited", "label": "Every request reaching an app server has passed a rate limiter", "scen": "normal", "metric": "guarded", "op": ">=", "value": 0.99, "fix": "Put a rate limiter in front of the app servers with an allowance above the rush." }, { "id": "app-fail", "label": "99.9% of requests succeed when a server in every group dies", "scen": "appfail", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Run more than one of everything on the request path, consumers included." }, { "id": "budget", "label": "Costs no more than $9,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 9e3, "fix": "The rush lasts five minutes; size the expensive parts for the steady counting rate, not the rush." }], "reference": { "summary": "A rate limiter enforces per-voter limits in front of app servers that append each vote to Kafka and say thank you. Consumers count votes into Postgres at a steady pace; the results page reads from Redis.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Viewers" }, { "id": "rl", "kind": "ratelimit", "x": 220, "y": 280, "n": 6 }, { "id": "lb", "kind": "lb", "x": 360, "y": 280 }, { "id": "app", "kind": "app", "x": 520, "y": 280, "n": 60 }, { "id": "cache", "kind": "cache", "x": 700, "y": 140 }, { "id": "k", "kind": "kafka", "x": 700, "y": 420 }, { "id": "wk", "kind": "app", "x": 860, "y": 420, "n": 9 }, { "id": "db", "kind": "sql", "x": 900, "y": 220, "replicas": 1, "shards": 4 }], "edges": [["users", "rl"], ["rl", "lb"], ["lb", "app"], ["app", "cache"], ["app", "k"], ["cache", "db"], ["k", "wk"], ["wk", "db"]], "decisions": ["Kafka takes the rush: 45,000 votes a second are appended and acknowledged in milliseconds, and the database never sees the rush.", "Nine consumers count about 10,800 votes a second into a Postgres split over four shards (16,000 writes a second), so the backlog left by a 30-second rush is counted within two minutes while the database stays below 70% busy.", "Six rate limiter instances admit 60,000 a second in total and enforce each voter's limit before the app servers.", "Sixty app servers carry the rush at about 75% busy, because they do very little: validate, append, answer."], "tradeoffs": ["Counting later means live totals lag by up to two minutes during the rush. For a show that reveals results at the end, that is fine.", "Sixty app servers for five minutes a week is wasteful; autoscaling ahead of the known window, or a managed serverless front end, is cheaper.", "Exactly-once counting comes from an idempotency key per vote: a retried vote finds its key and is not counted again."], "flow": [{ "node": "users", "say": "A viewer taps a contestant's name." }, { "node": "rl", "say": "Within the voter's allowance: through." }, { "node": "app", "say": "The app server appends the vote to Kafka with its idempotency key and thanks the viewer." }, { "node": "k", "say": "The vote is durable." }, { "node": "wk", "say": "A consumer counts it into Postgres, skipping any key already counted." }] }, "alt": [{ "name": "Workers and a NoSQL vote store", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "gw", "kind": "gateway", "x": 220, "y": 280, "n": 3 }, { "id": "rl", "kind": "ratelimit", "x": 360, "y": 280, "n": 6 }, { "id": "app", "kind": "app", "x": 520, "y": 280, "n": 60 }, { "id": "q", "kind": "kafka", "x": 700, "y": 420 }, { "id": "wk", "kind": "worker", "x": 860, "y": 420, "n": 36 }, { "id": "db", "kind": "nosql", "x": 900, "y": 220, "n": 2 }], "edges": [["users", "gw"], ["gw", "rl"], ["rl", "app"], ["app", "q"], ["app", "db"], ["q", "wk"], ["wk", "db"]] }], "bad": [{ "name": "Write each vote in the request", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "rl", "kind": "ratelimit", "x": 220, "y": 280, "n": 6 }, { "id": "lb", "kind": "lb", "x": 360, "y": 280 }, { "id": "app", "kind": "app", "x": 520, "y": 280, "n": 60 }, { "id": "cache", "kind": "cache", "x": 700, "y": 140 }, { "id": "db", "kind": "sql", "x": 900, "y": 280, "replicas": 1, "shards": 4 }], "edges": [["users", "rl"], ["rl", "lb"], ["lb", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]] }, { "name": "One consumer", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "rl", "kind": "ratelimit", "x": 220, "y": 280, "n": 6 }, { "id": "lb", "kind": "lb", "x": 360, "y": 280 }, { "id": "app", "kind": "app", "x": 520, "y": 280, "n": 60 }, { "id": "cache", "kind": "cache", "x": 700, "y": 140 }, { "id": "k", "kind": "kafka", "x": 700, "y": 420 }, { "id": "wk", "kind": "app", "x": 860, "y": 420 }, { "id": "db", "kind": "sql", "x": 900, "y": 220, "replicas": 1, "shards": 4 }], "edges": [["users", "rl"], ["rl", "lb"], ["lb", "app"], ["app", "cache"], ["app", "k"], ["cache", "db"], ["k", "wk"], ["wk", "db"]] }, { "name": "No rate limiter", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 300, "y": 280 }, { "id": "app", "kind": "app", "x": 520, "y": 280, "n": 60 }, { "id": "cache", "kind": "cache", "x": 700, "y": 140 }, { "id": "k", "kind": "kafka", "x": 700, "y": 420 }, { "id": "wk", "kind": "app", "x": 860, "y": 420, "n": 9 }, { "id": "db", "kind": "sql", "x": 900, "y": 220, "replicas": 1, "shards": 4 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "k"], ["cache", "db"], ["k", "wk"], ["wk", "db"]] }] }, { "id": "stock-quotes", "title": "Design a live stock quote service", "level": "medium", "order": 20, "minutes": 40, "experience": ["mid", "senior"], "topics": ["Mixed read and write load", "Market-open spikes", "Freshness"], "concepts": ["caching", "stream processing", "scaling"], "lessons": ["concept:caching", "concept:stream-processing", "concept:scaling"], "brief": "An investing app shows the latest price of any stock from exchanges around the world. Price updates stream in from market data feeds, and people's watchlists poll for the newest prices. On a normal trading minute that is 20,000 requests a second, three in ten of them price updates. When a big market opens, everyone checks their watchlist at once and traffic jumps to 80,000 a second. Prices may be at most a second old, so caching must be short.", "functional": ["Ingest price updates from market data feeds.", "Return the latest price for a list of symbols.", "Keep a short price history for charts."], "nonfunctional": ["Prices arrive fast: p95 under 120 ms.", "At the market-open spike, 99.5% of requests succeed.", "Price updates pass through a durable stream before storage, so a slow store never drops a tick.", "Every update is stored for the chart history, no more than a minute behind even after market open.", "The price store stays under 80% busy at the market-open spike."], "limits": "The simulator checks capacity, ingestion, caching and spikes. It does not model price freshness directly; the reference explains the one-second expiry and why each symbol's latest price can also be pushed to the cache by the consumers.", "hints": ["There are two kinds of traffic: a steady stream of updates and bursty reads. Do they need the same path?", "Thousands of people read the same few popular symbols. A one-second cache still answers most of those reads.", "Updates arrive faster than a single database takes them. Buffer them and let consumers write in batches."], "traffic": { "rps": 2e4, "peak": 4e4, "spike": 8e4, "reads": 0.7, "storage": "About 100,000 symbols with a tick per second each during trading: about 3 billion points a day at 32 bytes, roughly 100 GB a day.", "p95": 120, "p99": 300, "availability": "99.9%; 99.5% at market open", "budget": 12e3 }, "reported": [{ "company": "Google", "asked": "Design a system that shows up-to-date share prices from markets worldwide.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/blogs/tech/google-system-design-interview", "date": "2022-11-14", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Prices arrive in 120 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 120, "fix": "Answer popular symbols from memory and keep every tier under 80% busy." }, { "id": "peak", "label": "99.9% of requests succeed at a busy 40,000 a second trading minute", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Size every tier for the busy minutes of the day, then check the market-open spike." }, { "id": "open", "label": "99.5% of requests succeed at the market-open spike", "scen": "spike", "metric": "avail", "op": ">=", "value": 99.5, "fix": "At 80,000 a second, both the read path and the update path need room. Cache reads; buffer updates." }, { "id": "streamed", "label": "Price updates pass through a durable stream", "scen": "normal", "metric": "writes_queued", "op": ">=", "value": 0.99, "fix": "Publish updates to a log or queue instead of writing them to the store in the request." }, { "id": "stored", "label": "Every update reaches the price store", "scen": "normal", "metric": "writes_stored", "op": ">=", "value": 0.99, "fix": "Connect consumers to the stream and the store." }, { "id": "behind", "label": "After market open, stored prices catch up within a minute", "scen": "spike", "metric": "drain_s", "op": "<=", "value": 60, "fix": "Size the consumers for the rush of updates, not a normal minute: each app server takes about 1,200 a second." }, { "id": "cached", "label": "At least 80% of price reads are answered by a cache", "scen": "normal", "metric": "reads_cached", "op": ">=", "value": 0.8, "fix": "Even a one-second cache answers most reads of popular symbols." }, { "id": "store", "label": "The price store stays under 80% busy at market open", "scen": "spike", "metric": "util:nosql", "op": "<=", "value": 0.8, "fix": "Keep reads off the store with a cache, and give it nodes for the update rate." }, { "id": "budget", "label": "Costs no more than $12,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 12e3, "fix": "Look for tiers that sit mostly idle at normal traffic: every instance is paid for every month." }], "reference": { "summary": "Feed handlers and apps reach light web servers. Price updates are appended to Kafka; consumers write them to a NoSQL time-series store. Price reads go through a Redis cluster with a one-second expiry.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Apps and feeds" }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "web", "kind": "web", "x": 380, "y": 280, "n": 28 }, { "id": "cache", "kind": "cache", "x": 560, "y": 140, "n": 2, "hit": 0.85 }, { "id": "k", "kind": "kafka", "x": 560, "y": 420 }, { "id": "cons", "kind": "app", "x": 720, "y": 420, "n": 22 }, { "id": "db", "kind": "nosql", "x": 880, "y": 260, "n": 5 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["web", "k"], ["cache", "db"], ["k", "cons"], ["cons", "db"]], "decisions": ["Two paths: updates are appended to Kafka and acknowledged; reads go to Redis. Neither waits for the other.", "A one-second expiry still answers about 85% of reads, because the popular symbols are read thousands of times a second.", "Twenty-two consumers take 26,400 updates a second, enough for the market-open rush of 24,000.", "Five NoSQL nodes take 75,000 a second: the rush's 24,000 updates plus the cache misses leave them well below 80%."], "tradeoffs": ["Polling every second is simple but wasteful; pushing price changes over WebSockets to open watchlists cuts reads sharply at the cost of holding connections.", "Consumers could write the newest price straight into Redis as well, so reads never miss for active symbols.", "Keeping only one-minute bars after a day saves most of the storage, at the cost of tick-level history."], "flow": [{ "node": "users", "say": "An exchange feed handler sends a new price for one symbol; an app asks for a watchlist." }, { "node": "web", "say": "The update is appended to Kafka; the watchlist read goes to Redis." }, { "node": "cache", "say": "Popular symbols are in Redis for up to a second; misses read the store." }, { "node": "cons", "say": "A consumer writes the update to the price store." }, { "node": "db", "say": "The store keeps the tick for charts and answers cache misses." }] }, "alt": [{ "name": "A CDN with a one-second expiry", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "cdn", "kind": "cdn", "x": 200, "y": 280, "hit": 0.5 }, { "id": "lb", "kind": "lb", "x": 320, "y": 280, "n": 2 }, { "id": "web", "kind": "web", "x": 460, "y": 280, "n": 20 }, { "id": "cache", "kind": "cache", "x": 620, "y": 140, "n": 2, "hit": 0.7 }, { "id": "k", "kind": "kafka", "x": 620, "y": 420 }, { "id": "cons", "kind": "app", "x": 760, "y": 420, "n": 22 }, { "id": "db", "kind": "nosql", "x": 900, "y": 260, "n": 5 }], "edges": [["users", "cdn"], ["cdn", "lb"], ["lb", "web"], ["web", "cache"], ["web", "k"], ["cache", "db"], ["k", "cons"], ["cons", "db"]] }], "bad": [{ "name": "Every request to the store", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "web", "kind": "web", "x": 380, "y": 280, "n": 28 }, { "id": "db", "kind": "nosql", "x": 800, "y": 280, "n": 5 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "db"]] }, { "name": "Consumers sized for a normal minute", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "web", "kind": "web", "x": 380, "y": 280, "n": 28 }, { "id": "cache", "kind": "cache", "x": 560, "y": 140, "n": 2, "hit": 0.85 }, { "id": "q", "kind": "queue", "x": 560, "y": 420 }, { "id": "cons", "kind": "app", "x": 720, "y": 420, "n": 6 }, { "id": "db", "kind": "nosql", "x": 880, "y": 260, "n": 5 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["web", "q"], ["cache", "db"], ["q", "cons"], ["cons", "db"]] }] }, { "id": "click-counts", "title": "Design live ad click counts", "level": "medium", "order": 47, "minutes": 40, "experience": ["mid", "senior"], "topics": ["Stream processing", "Windowed aggregation", "Write reduction"], "concepts": ["stream processing", "message queues", "backpressure"], "lessons": ["problem:ad-clicks", "concept:stream-processing", "concept:pubsub", "concept:backpressure"], "brief": "An ad network records 100,000 clicks a second, 150,000 at the peak. Advertisers watch a dashboard of clicks per ad that must be no more than 10 seconds behind. There are about 50,000 ads running at any time. Writing every click to the counts database would mean 100,000 writes a second; the dashboards only need one number per ad, updated every few seconds. Every click must be kept, even when the counting falls behind for a while.", "functional": ["Record every click and answer the click at once.", "Keep a count of clicks per ad that dashboards can read."], "nonfunctional": ["Counts are at most 10 seconds behind.", "Every click passes through a durable log before it is counted.", "The counts store stays under 70% busy at the peak.", "After counting slows for 30 seconds, it catches up within a minute.", "Losing an availability zone costs no more than 1% of clicks."], "limits": "The stream processor writes one result per ad that changed in each window: with 50,000 ads and a 10 second window, at most 5,000 writes a second. The simulator does not model duplicate clicks, late events or exactly-once counting; the reference explains how event ids and checkpoints keep counts exact.", "hints": ["100,000 clicks a second, 50,000 ads. If you write one count per ad every 10 seconds, how many writes a second does the store take?", "Put the clicks on a log first. What reads the log, and what does it write?", "A longer window means fewer writes but staler dashboards. Which window meets the 10 second promise?", "Counting must catch up after a slow spell. How much spare does the processor need above the click rate?"], "traffic": { "rps": 1e5, "peak": 15e4, "spike": 18e4, "reads": 0.02, "keys": 5e4, "storage": "8.6 billion clicks a day at about 100 bytes: under 1 TB a day of raw events, kept in the log for replay. The counts are tiny: one row per ad per minute.", "p95": 100, "p99": 300, "availability": "99.9% of clicks recorded", "budget": 12e3 }, "check": [{ "id": "recorded", "label": "99.9% of clicks are recorded at 100,000 a second", "scen": "normal", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Size the click API and the log for the click rate; clicks must never wait on counting." }, { "id": "logged", "label": "Every click goes through a durable log", "scen": "normal", "metric": "writes_queued", "op": ">=", "value": 0.99, "fix": "Append each click to Kafka and answer; count from the log." }, { "id": "fresh", "label": "Counts are at most 10 seconds behind", "scen": "normal", "metric": "stream_lag", "op": "<=", "value": 10, "fix": "The stream processor's window is how far behind the counts can be. Use a window of 10 seconds or less." }, { "id": "store", "label": "The counts store stays under 70% busy at the peak", "scen": "peak", "metric": "util:nosql", "op": "<=", "value": 0.7, "fix": "Writing every click is 150,000 writes a second at the peak. Aggregate in a stream processor so the store takes one write per ad per window." }, { "id": "catchup", "label": "After counting slows for 30 seconds, it catches up within 60 seconds", "scen": "backlog", "metric": "drain_s", "op": "<=", "value": 60, "fix": "The stream processor needs real spare capacity above the click rate, or the pile in the log never shrinks." }, { "id": "zone", "label": "99% of clicks are recorded when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99, "fix": "A third of every group goes with the zone. Size the click API and the log so two thirds carry the clicks." }, { "id": "budget", "label": "Costs no more than $12,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 12e3, "fix": "A store big enough for every click is far more expensive than a few stream processors." }], "reference": { "summary": "The click API appends every click to Kafka and answers. A stream processor reads the log, keeps a running count per ad in memory, and every 10 seconds writes one row per ad that changed: at most 5,000 writes a second instead of 100,000.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Browsers" }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 4 }, { "id": "web", "kind": "web", "x": 380, "y": 280, "n": 40, "label": "Click API" }, { "id": "log", "kind": "kafka", "x": 560, "y": 380, "n": 3, "label": "Clicks" }, { "id": "agg", "kind": "stream", "x": 720, "y": 380, "n": 12, "win": 10, "label": "Counters" }, { "id": "counts", "kind": "nosql", "x": 880, "y": 240, "n": 2, "label": "Counts" }], "edges": [["users", "lb"], ["lb", "web"], ["web", "log"], ["web", "counts"], ["log", "agg"], ["agg", "counts"]], "decisions": ["Clicks go to Kafka first: the user is redirected as soon as the click is in the log, and a slow counter only delays the dashboard.", "A 10 second window: the store takes at most 50,000 ÷ 10 = 5,000 writes a second, and counts are never more than 10 seconds old.", "12 counter instances can process 240,000 clicks a second: 150,000 at the peak, with room to catch up after a slow spell.", "Dashboards read the counts store directly; 2,000 reads a second is light."], "tradeoffs": ["A shorter window gives fresher dashboards and more writes; at 1 second the store would take 50,000 writes a second.", "Counting in memory loses the counts since the last checkpoint if a processor dies; the processor replays the log from its checkpoint to rebuild them.", "Late clicks (a phone that was offline) arrive after their window closed; real systems keep windows open a little longer, or correct counts in a nightly batch from the raw log."], "flow": [{ "node": "users", "say": "Someone clicks an ad." }, { "node": "web", "say": "The click API appends the click to Kafka and redirects the browser." }, { "node": "log", "say": "The click waits in the log, in order, with every other click for the same ad partition." }, { "node": "agg", "say": "A counter adds one to that ad's running total; every 10 seconds it writes the totals that changed." }, { "node": "counts", "say": "The dashboard reads one number per ad." }] }, "alt": [{ "name": "A 5 second window, a bigger store", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 4 }, { "id": "web", "kind": "web", "x": 380, "y": 280, "n": 40 }, { "id": "log", "kind": "kafka", "x": 560, "y": 380, "n": 3 }, { "id": "agg", "kind": "stream", "x": 720, "y": 380, "n": 12, "win": 5 }, { "id": "counts", "kind": "nosql", "x": 880, "y": 240, "n": 3 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "log"], ["web", "counts"], ["log", "agg"], ["agg", "counts"]] }], "bad": [{ "name": "Workers write every click", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 4 }, { "id": "web", "kind": "web", "x": 380, "y": 280, "n": 40 }, { "id": "log", "kind": "kafka", "x": 560, "y": 380, "n": 3 }, { "id": "wk", "kind": "worker", "x": 720, "y": 380, "n": 250 }, { "id": "counts", "kind": "nosql", "x": 880, "y": 240, "n": 4 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "log"], ["web", "counts"], ["log", "wk"], ["wk", "counts"]] }, { "name": "One-minute window", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 4 }, { "id": "web", "kind": "web", "x": 380, "y": 280, "n": 40 }, { "id": "log", "kind": "kafka", "x": 560, "y": 380, "n": 3 }, { "id": "agg", "kind": "stream", "x": 720, "y": 380, "n": 12, "win": 60 }, { "id": "counts", "kind": "nosql", "x": 880, "y": 240, "n": 1 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "log"], ["web", "counts"], ["log", "agg"], ["agg", "counts"]] }, { "name": "Counters with no spare", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 4 }, { "id": "web", "kind": "web", "x": 380, "y": 280, "n": 40 }, { "id": "log", "kind": "kafka", "x": 560, "y": 380, "n": 3 }, { "id": "agg", "kind": "stream", "x": 720, "y": 380, "n": 5, "win": 10 }, { "id": "counts", "kind": "nosql", "x": 880, "y": 240, "n": 2 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "log"], ["web", "counts"], ["log", "agg"], ["agg", "counts"]] }] }, { "id": "order-emails", "title": "Design order confirmation emails through a provider", "level": "medium", "order": 48, "minutes": 35, "experience": ["entry", "mid"], "topics": ["Third-party APIs", "Quotas", "Async work"], "concepts": ["message queues", "synchronous and asynchronous calls", "backpressure"], "lessons": ["problem:email-delivery", "concept:sync-async", "concept:queues", "concept:backpressure"], "brief": "An online shop takes 3,000 orders a second at busy times and 10,000 a second during a flash sale; customers also check their order pages about as often. Every order must be saved and must get a confirmation email, sent through an email provider. The provider's plan allows 5,000 emails a second and refuses anything above that; each call takes about 120 ms over the internet, and on a bad day much longer. Placing an order must stay fast and must never fail because of email.", "functional": ["Save every order and send its confirmation email exactly once through the provider.", "Customers can look up their orders."], "nonfunctional": ["Placing an order takes 150 ms or less at p95, even when the provider is slow.", "No order fails during the 10,000 a second flash sale.", "The provider is never asked for more than the 5,000 a second quota.", "Emails held back by the sale are all sent within two minutes of it ending.", "Losing an availability zone costs no more than 5% of requests while the database fails over."], "limits": "The provider's quota is fixed by the challenge at 5,000 calls a second; calls above it are refused and count as failures. The simulator does not model retries, bounces or the provider's own outages beyond slowness; the reference explains retry with backoff and an idempotency key so a retried email is not sent twice.", "hints": ["If the app server calls the provider while the customer waits, what does a 120 ms call, or a 600 ms one on a bad day, do to placing an order?", "The sale brings 10,000 orders a second and the provider takes 5,000. Where do the other 5,000 wait?", "Workers set the pace of calls to the provider. How many workers keep you just under the quota?", "After the sale, the queue drains at the quota minus the normal order rate. Is that fast enough to empty it in two minutes?"], "traffic": { "rps": 6e3, "peak": 9e3, "spike": 2e4, "reads": 0.5, "quota": 5e3, "storage": "About 260 million orders a day at 2 KB: roughly 500 GB a day, kept for years.", "p95": 150, "p99": 400, "availability": "99.9%", "budget": 6e3 }, "check": [{ "id": "fast", "label": "Placing an order takes 150 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 150, "fix": "Do not call the provider while the customer waits. Put the order on a queue, answer, and let workers send the email." }, { "id": "slowday", "label": "Still 150 ms or less at p95 when the provider and the database slow down", "scen": "slowdep", "metric": "p95", "op": "<=", "value": 150, "fix": "A slow provider must only slow the emails, never the checkout. Keep the provider call behind a queue." }, { "id": "sale", "label": "99.9% of requests succeed during the flash sale", "scen": "spike", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Above the quota the provider refuses calls. Let the extra emails wait in a queue instead of failing the order." }, { "id": "quota", "label": "The provider is never asked for more than its quota", "scen": "spike", "metric": "util:ext", "op": "<=", "value": 1, "fix": "Size the email workers so that together they send a little under 5,000 a second; the queue holds the rest." }, { "id": "catchup", "label": "Emails held back by the sale are sent within two minutes", "scen": "spike", "metric": "drain_s", "op": "<=", "value": 120, "fix": "The queue empties at the workers' pace minus the normal order rate. Use as much of the quota as you can." }, { "id": "zone", "label": "95% of requests succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 95, "fix": "A third of every group goes with the zone, and a database primary there takes 15 s to fail over to a replica. Size the app servers for two thirds and give the database replicas; while it fails over, the queue holds new orders." }, { "id": "budget", "label": "Costs no more than $6,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 6e3, "fix": "Buying servers cannot raise someone else's quota. A queue and a fixed pool of workers cost little." }], "reference": { "summary": "The app server puts each new order on a queue and answers at once. Sixteen workers take orders from the queue, save them and call the email provider, together sending 4,800 a second, just under the 5,000 quota. During the sale the queue holds the rest; afterwards it drains.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Shoppers" }, { "id": "lb", "kind": "lb", "x": 210, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 360, "y": 280, "n": 24, "label": "Shop API" }, { "id": "cache", "kind": "cache", "x": 540, "y": 140, "n": 2, "hit": 0.8, "label": "Order pages" }, { "id": "q", "kind": "queue", "x": 540, "y": 400, "n": 2, "label": "New orders" }, { "id": "wk", "kind": "worker", "x": 700, "y": 400, "n": 16, "label": "Email workers" }, { "id": "db", "kind": "sql", "x": 860, "y": 200, "replicas": 2, "shards": 2, "label": "Orders" }, { "id": "mail", "kind": "ext", "x": 880, "y": 420, "label": "Email provider" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "q"], ["q", "wk"], ["wk", "db"], ["wk", "mail"]], "decisions": ["Orders go on a queue and the shopper gets an answer at once: placing an order never waits 120 ms (or 600 ms on a bad day) for the provider.", "Sixteen workers at 300 jobs a second send 4,800 emails a second: under the 5,000 quota, so the provider never refuses a call.", "During the sale 10,000 orders a second arrive and 4,800 go out; the queue holds the difference and empties at 1,800 a second once the sale ends.", "The workers save each order before they email it, so a confirmation is never sent for an order that was not stored."], "tradeoffs": ["Customers may get their email a minute late during a sale. Showing the order on the confirmation page at once covers that.", "A bigger plan with the provider shortens the catch-up but costs money every month for a few sale days.", "Retries need an idempotency key (the order id) so the provider does not send two emails for one order after a timeout."], "flow": [{ "node": "users", "say": "A shopper presses Place order." }, { "node": "app", "say": "The shop API puts the order on the queue and shows the confirmation page." }, { "node": "q", "say": "The order waits for a free email worker; in a sale, thousands wait here." }, { "node": "wk", "say": "A worker saves the order and calls the provider." }, { "node": "mail", "say": "The provider sends the email, within the 5,000 a second quota." }] }, "alt": [{ "name": "Kafka and fifteen workers", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 210, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 360, "y": 280, "n": 24 }, { "id": "cache", "kind": "cache", "x": 540, "y": 140, "n": 2, "hit": 0.8 }, { "id": "log", "kind": "kafka", "x": 540, "y": 400, "n": 2 }, { "id": "wk", "kind": "worker", "x": 700, "y": 400, "n": 15 }, { "id": "db", "kind": "sql", "x": 860, "y": 200, "replicas": 2, "shards": 2 }, { "id": "mail", "kind": "ext", "x": 880, "y": 420 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "log"], ["log", "wk"], ["wk", "db"], ["wk", "mail"]] }], "bad": [{ "name": "Email inside the checkout request", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 210, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 360, "y": 280, "n": 24 }, { "id": "cache", "kind": "cache", "x": 540, "y": 140, "n": 2, "hit": 0.8 }, { "id": "db", "kind": "sql", "x": 860, "y": 200, "replicas": 2, "shards": 4 }, { "id": "mail", "kind": "ext", "x": 880, "y": 420 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"], ["app", "mail"]] }, { "name": "More workers than the quota", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 210, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 360, "y": 280, "n": 24 }, { "id": "cache", "kind": "cache", "x": 540, "y": 140, "n": 2, "hit": 0.8 }, { "id": "q", "kind": "queue", "x": 540, "y": 400, "n": 2 }, { "id": "wk", "kind": "worker", "x": 700, "y": 400, "n": 40 }, { "id": "db", "kind": "sql", "x": 860, "y": 200, "replicas": 2, "shards": 4 }, { "id": "mail", "kind": "ext", "x": 880, "y": 420 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "q"], ["q", "wk"], ["wk", "db"], ["wk", "mail"]] }] }, { "id": "api-sign-in", "title": "Design sign-in checks for a busy API", "level": "medium", "order": 49, "minutes": 35, "experience": ["mid", "senior"], "topics": ["Authentication", "Sessions vs tokens", "Dependency failure"], "concepts": ["authentication and sessions", "microservices", "fault tolerance"], "lessons": ["concept:auth-sessions", "concept:authorization", "concept:microservices", "concept:fault-tolerance"], "brief": "A mobile banking API answers 40,000 requests a second, 60,000 at the morning peak. Every request must come from a signed-in user. Today the API gateway asks a central auth service to look up the session of every single request, so the auth service carries the whole API's traffic, and last month a 20 second auth outage took down everything, including requests from people who were already signed in. Sign-ins and token refreshes are about 1 request in 100. Redesign the checks so the auth service stops being the bottleneck and the single point of failure.", "functional": ["Every request is checked as coming from a signed-in user before it reaches a service.", "Users sign in and refresh their credentials through the auth service."], "nonfunctional": ["A 20 second auth service outage costs no more than 1% of requests.", "The auth service stays under 70% busy at the peak.", "Requests answer in 150 ms or less at p95.", "Losing an availability zone costs no more than 1% of requests."], "limits": "With session lookups the simulator sends every request through the auth service; with signed tokens only sign-ins and refreshes (assumed 1 request in 100) reach it, and everything else passes with the signature checked by the caller. It does not model token expiry, revocation lists or key rotation; the reference explains short-lived access tokens and how a revoked session is cut off within minutes.", "hints": ["Which requests really need the auth service, and which only need proof that the auth service once said yes?", "A signed token carries the user's id and an expiry, signed by the auth service. Who can check the signature without calling anyone?", "With tokens, what share of traffic still reaches the auth service? How many instances does that need?", "If the auth service is down for 20 seconds, which requests fail with each design?"], "traffic": { "rps": 4e4, "peak": 6e4, "spike": 72e3, "reads": 0.8, "storage": "Sessions and refresh tokens for about 30 million users: a few GB. Accounts and transactions live in the services' own databases.", "p95": 150, "p99": 400, "availability": "99.95%", "budget": 9e3 }, "check": [{ "id": "outage", "label": "99% of requests succeed through a 20 second auth outage", "scen": "authfail", "metric": "avail", "op": ">=", "value": 99, "fix": "With session lookups every request needs the auth service, so its outage is everyone's outage. Use signed tokens that the gateway checks itself." }, { "id": "auth-load", "label": "The auth service stays under 70% busy at the peak", "scen": "peak", "metric": "util:auth", "op": "<=", "value": 0.7, "fix": "Session lookups put the whole API's traffic on the auth service. Signed tokens leave it only sign-ins and refreshes." }, { "id": "peak", "label": "99.9% of requests succeed at the 60,000 a second peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Size the gateway, the auth check and the services for the peak." }, { "id": "fast", "label": "Requests answer in 150 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 150, "fix": "An extra network hop to the auth service on every request adds up; a busy one adds more." }, { "id": "zone", "label": "99% of requests succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99, "fix": "A third of every group goes with the zone. Run the auth service on at least three instances and size the rest for two thirds." }, { "id": "budget", "label": "Costs no more than $9,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 9e3, "fix": "An auth service big enough to look up 60,000 sessions a second costs money every hour; checking a signature costs almost nothing." }], "reference": { "summary": "The auth service issues short-lived signed tokens at sign-in. The gateway checks each token's signature itself, so only sign-ins and refreshes, about 1% of traffic, reach the auth service. When it is down, signed-in users carry on.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Banking app" }, { "id": "gw", "kind": "gateway", "x": 230, "y": 280, "n": 4 }, { "id": "auth", "kind": "auth", "x": 390, "y": 280, "n": 3, "mode": "token", "label": "Auth service" }, { "id": "app", "kind": "app", "x": 560, "y": 280, "n": 60, "label": "Services" }, { "id": "cache", "kind": "cache", "x": 740, "y": 160, "n": 2, "hit": 0.8 }, { "id": "db", "kind": "nosql", "x": 880, "y": 300, "n": 6, "label": "Accounts" }], "edges": [["users", "gw"], ["gw", "auth"], ["auth", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"]], "decisions": ["Signed tokens: the gateway verifies the signature with the auth service's public key, with no call per request.", "Only sign-ins and refreshes reach the auth service: about 600 a second at the peak, so three instances run nearly idle and survive a zone loss.", "An auth outage now blocks only new sign-ins and refreshes, about 1% of requests, for its 20 seconds.", "Access tokens live 15 minutes; a refresh token, checked by the auth service, renews them."], "tradeoffs": ["A token cannot be taken back before it expires. Short lifetimes (minutes) plus a small revocation list at the gateway limit the damage of a stolen token.", "Session lookups make sign-out instant and every check current, at the cost of a hop, a big auth service and a shared failure.", "Tokens carry claims (user id, roles); keep them small, since every request carries the token."], "flow": [{ "node": "users", "say": "The app sends GET /accounts with its access token." }, { "node": "gw", "say": "The gateway checks the token's signature and expiry itself." }, { "node": "auth", "say": "Only sign-ins and refreshes are handled here; this request passes straight through." }, { "node": "app", "say": "The accounts service trusts the user id the gateway checked." }, { "node": "db", "say": "Balances are read from the accounts store, through the cache." }] }, "alt": [{ "name": "Tokens with a bigger auth tier", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "gw", "kind": "gateway", "x": 230, "y": 280, "n": 4 }, { "id": "auth", "kind": "auth", "x": 390, "y": 280, "n": 6, "mode": "token" }, { "id": "app", "kind": "app", "x": 560, "y": 280, "n": 64 }, { "id": "cache", "kind": "cache", "x": 740, "y": 160, "n": 2, "hit": 0.8 }, { "id": "db", "kind": "nosql", "x": 880, "y": 300, "n": 6 }], "edges": [["users", "gw"], ["gw", "auth"], ["auth", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"]] }], "bad": [{ "name": "Session lookup on every request", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "gw", "kind": "gateway", "x": 230, "y": 280, "n": 4 }, { "id": "auth", "kind": "auth", "x": 390, "y": 280, "n": 24 }, { "id": "app", "kind": "app", "x": 560, "y": 280, "n": 60 }, { "id": "cache", "kind": "cache", "x": 740, "y": 160, "n": 2, "hit": 0.8 }, { "id": "db", "kind": "nosql", "x": 880, "y": 300, "n": 6 }], "edges": [["users", "gw"], ["gw", "auth"], ["auth", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"]] }, { "name": "Session lookup, sized for today", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "gw", "kind": "gateway", "x": 230, "y": 280, "n": 4 }, { "id": "auth", "kind": "auth", "x": 390, "y": 280, "n": 10 }, { "id": "app", "kind": "app", "x": 560, "y": 280, "n": 60 }, { "id": "cache", "kind": "cache", "x": 740, "y": 160, "n": 2, "hit": 0.8 }, { "id": "db", "kind": "nosql", "x": 880, "y": 300, "n": 6 }], "edges": [["users", "gw"], ["gw", "auth"], ["auth", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"]] }] }, { "id": "reminders", "title": "Design a reminder service", "level": "medium", "order": 50, "minutes": 35, "experience": ["entry", "mid"], "topics": ["Scheduled jobs", "Thundering herd", "Leader and standby"], "concepts": ["distributed job scheduling", "message queues", "fault tolerance"], "lessons": ["concept:job-scheduling", "concept:queues", "concept:distributed-locks", "problem:notifications"], "brief": 'People set reminders in an app: "pay rent", "call mum at 6". About 1.2 million reminders fall due every minute, and almost everyone picks a round time, so if each one is started exactly at its minute they all start in the same second. Each reminder is a job: look it up, then record that it was sent. Meanwhile 2,000 requests a second create and list reminders. Every reminder must go out within half a minute of its time, and a crashed scheduler must not silently skip reminders.', "functional": ["Start every reminder job when it falls due.", "Users create, edit and list their reminders."], "nonfunctional": ["99.9% of reminder jobs and user requests succeed.", "No reminder goes out more than 30 seconds late.", "Losing an availability zone, scheduler included, skips almost no reminders."], "limits": "The scheduler starts a minute's jobs all in its first second, unless they are spread over the minute (jitter). One scheduler instance fires and the others stand by; with none alive, jobs are missed and count as failed. The simulator does not model how the leader is elected or how a job is claimed exactly once; the reference explains a lease in the database and idempotent jobs.", "hints": ["1.2 million jobs a minute is 20,000 a second on average. What is it in the first second of each minute if they all start on time?", "What could hold a burst so the workers can take it at their own pace? How long would they take to clear it?", "Does a reminder for 6:00 have to start at 6:00:00.000? What if each one started at a random moment within its minute?", "If the only scheduler is in the zone that fails, who fires the next minute's jobs?"], "traffic": { "rps": 2e3, "peak": 3e3, "spike": 4e3, "reads": 0.7, "jobs": 12e5, "storage": "About 1.7 billion reminders a day at 300 bytes: about 500 GB a day, kept until they have been sent.", "p95": 200, "p99": 500, "availability": "99.9%", "budget": 12e3 }, "check": [{ "id": "done", "label": "99.9% of jobs and requests succeed", "scen": "normal", "metric": "avail", "op": ">=", "value": 99.9, "fix": "A minute's jobs arriving in one second overwhelm whatever receives them. Spread them over the minute, or hold them in a queue big enough to take the burst." }, { "id": "late", "label": "No reminder waits more than 30 seconds", "scen": "normal", "metric": "drain_s", "op": "<=", "value": 30, "fix": "A burst parked in a queue still has to be worked through. Spread the starts over the minute so the workers keep up as jobs arrive." }, { "id": "zone", "label": "99% of jobs and requests succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99, "fix": "A single scheduler instance in the failed zone means no reminders fire at all. Run a standby that takes over." }, { "id": "server", "label": "99.9% succeed when a server of every group dies", "scen": "appfail", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Leave room in the workers and the API for one instance less." }, { "id": "budget", "label": "Costs no more than $12,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 12e3, "fix": "Absorbing a once-a-minute spike with servers or queue capacity costs money all minute long. Spreading the starts costs nothing." }], "reference": { "summary": "Two scheduler instances (a leader and a standby) start every reminder at a random moment within its minute, so 20,000 jobs a second arrive steadily on a queue. Workers look each reminder up and record that it was sent.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 200, "label": "App users" }, { "id": "lb", "kind": "lb", "x": 220, "y": 200, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 200, "n": 4, "label": "Reminders API" }, { "id": "db", "kind": "nosql", "x": 880, "y": 200, "n": 3, "label": "Reminders" }, { "id": "cron", "kind": "cron", "x": 220, "y": 420, "n": 2, "spread": true, "label": "Scheduler" }, { "id": "q", "kind": "queue", "x": 420, "y": 420, "n": 2, "label": "Due reminders" }, { "id": "wk", "kind": "worker", "x": 640, "y": 420, "n": 80, "label": "Senders" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "db"], ["cron", "q"], ["q", "wk"], ["wk", "db"]], "decisions": ["Jitter: each reminder starts at a random second within its minute, so 1.2 million a minute is a steady 20,000 a second instead of 1.2 million in one second.", "A queue between the scheduler and the workers: a slow minute builds a short backlog instead of failed jobs.", "80 workers at 300 jobs a second give 24,000 a second: 20% spare, and enough with one worker gone.", "Two scheduler instances: the standby takes over the lease when the leader's zone fails."], "tradeoffs": ['Jitter means "6:00" can arrive at 6:00:40. A product that needs to-the-second delivery pays for burst capacity instead.', "A queue sized for the whole burst (1.2 million in a second) needs about 24 queue instances; spreading needs two.", "Leader election needs a lock with an expiry (a lease); a job must be safe to run twice, because a new leader may repeat the last second."], "flow": [{ "node": "cron", "say": "The leader finds reminders due at 6:00 and starts each at a random second before 6:01." }, { "node": "q", "say": "About 20,000 jobs a second join the queue." }, { "node": "wk", "say": "A sender takes a job, sends the reminder and marks it done." }, { "node": "db", "say": "The reminder's row records when it went out." }, { "node": "users", "say": "Meanwhile people keep creating reminders through the API." }] }, "alt": [{ "name": "Kafka and more senders", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 200 }, { "id": "lb", "kind": "lb", "x": 220, "y": 200, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 200, "n": 4 }, { "id": "db", "kind": "nosql", "x": 880, "y": 200, "n": 3 }, { "id": "cron", "kind": "cron", "x": 220, "y": 420, "n": 3, "spread": true }, { "id": "log", "kind": "kafka", "x": 420, "y": 420, "n": 2 }, { "id": "wk", "kind": "worker", "x": 640, "y": 420, "n": 90 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "db"], ["cron", "log"], ["log", "wk"], ["wk", "db"]] }], "bad": [{ "name": "Everything at :00, straight to the workers", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 200 }, { "id": "lb", "kind": "lb", "x": 220, "y": 200, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 200, "n": 4 }, { "id": "db", "kind": "nosql", "x": 880, "y": 200, "n": 3 }, { "id": "cron", "kind": "cron", "x": 220, "y": 420, "n": 2 }, { "id": "wk", "kind": "worker", "x": 640, "y": 420, "n": 80 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "db"], ["cron", "wk"], ["wk", "db"]] }, { "name": "Everything at :00, into a big queue", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 200 }, { "id": "lb", "kind": "lb", "x": 220, "y": 200, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 200, "n": 4 }, { "id": "db", "kind": "nosql", "x": 880, "y": 200, "n": 3 }, { "id": "cron", "kind": "cron", "x": 220, "y": 420, "n": 2 }, { "id": "q", "kind": "queue", "x": 420, "y": 420, "n": 24 }, { "id": "wk", "kind": "worker", "x": 640, "y": 420, "n": 80 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "db"], ["cron", "q"], ["q", "wk"], ["wk", "db"]] }, { "name": "One scheduler", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 200 }, { "id": "lb", "kind": "lb", "x": 220, "y": 200, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 200, "n": 4 }, { "id": "db", "kind": "nosql", "x": 880, "y": 200, "n": 3 }, { "id": "cron", "kind": "cron", "x": 220, "y": 420, "n": 1, "spread": true }, { "id": "q", "kind": "queue", "x": 420, "y": 420, "n": 2 }, { "id": "wk", "kind": "worker", "x": 640, "y": 420, "n": 80 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "db"], ["cron", "q"], ["q", "wk"], ["wk", "db"]] }] }, { "id": "checkout-breaker", "title": "Design a checkout that survives a payment outage", "level": "medium", "order": 51, "minutes": 35, "experience": ["mid", "senior"], "topics": ["Circuit breakers", "Graceful degradation", "Third-party APIs"], "concepts": ["circuit breaker", "timeouts", "cascading failure"], "lessons": ["concept:fault-tolerance", "concept:connection-pooling", "concept:idempotency", "problem:payments"], "brief": "A shop serves 6,000 requests a second: most are people browsing products, and 900 a second are checkouts. A checkout saves the order and asks a card payment provider to approve the card, which takes about 120 ms. Twice this year the provider stopped answering for twenty seconds. Each time product pages failed too, although nothing was wrong with the shop's own servers. Make sure a provider outage can never take the shop down again.", "functional": ["Shoppers browse products and check out.", "Every checkout saves the order and gets the card approved by the provider."], "nonfunctional": ["99.9% of requests succeed on a normal day, p95 under 250 ms.", "When the provider stops answering, browsing keeps working and checkouts still take orders.", "Losing a server of every group costs nothing."], "limits": 'The provider is down from 5 s to 25 s in the outage test; a call to it hangs until the 2 s timeout. Each server can have 200 requests in flight at once, so slow calls use up its connections. The circuit breaker opens when more than half of the calls behind it fail. With a fallback, a checkout during the outage is answered "order received, payment pending" and the card is charged when the provider is back; the simulator answers the fallback but does not model that later charge, which the reference explains.', "hints": ["A product page never calls the provider. Why would it fail when the provider is down?", "How many requests can a server hold at once? How long does each checkout hold one while the provider does not answer?", "What if the shop stopped calling the provider as soon as most calls were failing, and answered at once instead?", "Answered at once with what? Is a fast error the best a checkout can do, or can the order be taken and charged later?"], "traffic": { "rps": 6e3, "peak": 9e3, "spike": 12e3, "reads": 0.85, "quota": 3e3, "storage": "About 78 million orders a day at 2 KB: roughly 150 GB a day.", "p95": 250, "p99": 600, "availability": "99.9%", "budget": 3e3 }, "check": [{ "id": "normal", "label": "99.9% of requests succeed, p95 under 250 ms", "scen": "normal", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Size the shop for 6,000 requests a second and keep the provider's 3,000 a second quota above the checkout rate." }, { "id": "fast", "label": "p95 under 250 ms on a normal day", "scen": "normal", "metric": "p95", "op": "<=", "value": 250, "fix": "Cache product pages so most requests never reach the database." }, { "id": "outage", "label": "99% of requests succeed while the payment provider is down", "scen": "extfail", "metric": "avail", "op": ">=", "value": 99, "fix": "Every checkout that waits 2 s for a dead provider holds a server's connection, and soon there are none left for product pages. Put a circuit breaker in front of the provider, with a fallback that takes the order and charges later." }, { "id": "server", "label": "99.9% succeed when a server of every group dies", "scen": "appfail", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Leave room for one server less in every group." }, { "id": "budget", "label": "Costs no more than $3,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 3e3, "fix": "More servers only delay the moment their connections are all held by a dead provider. A breaker costs nothing." }], "reference": { "summary": 'The shop API saves each order and asks the payment provider through a circuit breaker. When most calls to the provider fail, the breaker opens and answers at once with a fallback: the order is taken as "payment pending" and charged when the provider is back. Product pages come from a cache and never touch the provider.', "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Shoppers" }, { "id": "lb", "kind": "lb", "x": 210, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 370, "y": 280, "n": 8, "label": "Shop API" }, { "id": "cache", "kind": "cache", "x": 560, "y": 140, "n": 2, "hit": 0.9, "label": "Products" }, { "id": "db", "kind": "sql", "x": 820, "y": 200, "replicas": 2, "label": "Orders and products" }, { "id": "br", "kind": "breaker", "x": 560, "y": 420, "fallback": true, "label": "Payment breaker" }, { "id": "pay", "kind": "ext", "x": 820, "y": 420, "label": "Card provider" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"], ["app", "br"], ["br", "pay"]], "decisions": ["Product pages come from a cache in front of the database and never call the provider.", "Every call to the provider goes through a circuit breaker. When more than half fail, it opens and answers in a fraction of a millisecond instead of holding a connection for the 2 s timeout.", 'The fallback takes the order as "payment pending" and queues the charge; the shop keeps selling during the outage.', "Eight shop servers run at about 60%: room for a server less, and with the breaker open nothing holds their connections for long."], "tradeoffs": ['Taking orders without an approved card risks some declined cards later; most shops accept that loss over twenty seconds of no sales. A shop selling high-value items may prefer a fast "try again in a minute" error.', "A breaker that opens too eagerly turns a few slow calls into refused checkouts; it needs a failure threshold and a half-open probe to close again.", "Timeouts shorter than 2 s help too, but a timeout alone still holds a connection for every call until it expires."], "flow": [{ "node": "users", "say": "A shopper presses Pay." }, { "node": "app", "say": "The shop API saves the order." }, { "node": "br", "say": "The breaker is closed, so the call goes through to the provider." }, { "node": "pay", "say": "The provider approves the card in about 120 ms." }, { "node": "br", "say": 'During an outage the breaker opens: the order is answered "payment pending" at once.' }] }, "alt": [{ "name": "Fewer servers and a NoSQL store", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 210, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 370, "y": 280, "n": 10 }, { "id": "cache", "kind": "cache", "x": 560, "y": 140, "n": 2, "hit": 0.9 }, { "id": "db", "kind": "nosql", "x": 820, "y": 200, "n": 3 }, { "id": "br", "kind": "breaker", "x": 560, "y": 420, "fallback": true }, { "id": "pay", "kind": "ext", "x": 820, "y": 420 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"], ["app", "br"], ["br", "pay"]] }], "bad": [{ "name": "Provider called directly", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 210, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 370, "y": 280, "n": 8 }, { "id": "cache", "kind": "cache", "x": 560, "y": 140, "n": 2, "hit": 0.9 }, { "id": "db", "kind": "sql", "x": 820, "y": 200, "replicas": 2 }, { "id": "pay", "kind": "ext", "x": 820, "y": 420 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"], ["app", "pay"]] }, { "name": "Provider called directly, three times the servers", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 210, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 370, "y": 280, "n": 24 }, { "id": "cache", "kind": "cache", "x": 560, "y": 140, "n": 2, "hit": 0.9 }, { "id": "db", "kind": "sql", "x": 820, "y": 200, "replicas": 2 }, { "id": "pay", "kind": "ext", "x": 820, "y": 420 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"], ["app", "pay"]] }, { "name": "Breaker that fails fast", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 210, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 370, "y": 280, "n": 8 }, { "id": "cache", "kind": "cache", "x": 560, "y": 140, "n": 2, "hit": 0.9 }, { "id": "db", "kind": "sql", "x": 820, "y": 200, "replicas": 2 }, { "id": "br", "kind": "breaker", "x": 560, "y": 420 }, { "id": "pay", "kind": "ext", "x": 820, "y": 420 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"], ["app", "br"], ["br", "pay"]] }] }, { "id": "service-discovery", "title": "Design how microservices find each other", "level": "medium", "order": 52, "minutes": 30, "experience": ["mid", "senior"], "topics": ["Service discovery", "Health checks", "Microservices"], "concepts": ["service discovery", "health checks", "microservices"], "lessons": ["concept:service-discovery", "concept:microservices", "concept:fault-tolerance", "concept:regions-zones"], "brief": "A shop has been split into services. The Orders service takes 4,000 requests a second and asks the Inventory service about stock on every one of them. Inventory runs on six servers today, but servers come and go: they crash, get replaced, and autoscaling adds more at lunchtime. Right now Orders has Inventory's six addresses written in a config file, and when one Inventory server died last week, a sixth of all orders failed until someone edited the file. Design how Orders finds healthy Inventory servers.", "functional": ["Orders calls Inventory on every request.", "Servers of either service can appear and disappear without anyone editing a config file."], "nonfunctional": ["99.9% of requests succeed on a normal day, p95 under 200 ms.", "97% of requests succeed when a server of every group dies, or a whole availability zone."], "limits": `A dead server keeps getting its share of calls from anyone who still believes it is alive. A service wired to a registry stops calling a dead server once it has missed its health check (the registry's "dead after" setting); one without a registry never stops. The simulator's load balancer notices a dead server at once, where a real one takes a few failed health checks, so an internal load balancer looks slightly better here than it is. The registry's own consensus (how its copies agree) is not modelled.`, "hints": ["If Orders only knows a fixed list of six addresses, what happens to a sixth of its calls when one Inventory server dies?", "Who could keep an up-to-date list of the Inventory servers that are alive? How would it know?", "A server that dies stops sending heartbeats. How long should the registry wait before it calls it dead, and what does each second of waiting cost?", "If the registry lives on a single server in one zone, what happens when that zone fails?"], "traffic": { "rps": 4e3, "peak": 6e3, "spike": 8e3, "reads": 0.8, "storage": "About 70 million orders a day at 1 KB; stock levels for a million products.", "p95": 200, "p99": 500, "availability": "99.9%", "budget": 6e3 }, "check": [{ "id": "normal", "label": "99.9% of requests succeed", "scen": "normal", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Size both services and their stores for 4,000 requests a second." }, { "id": "fast", "label": "p95 under 200 ms", "scen": "normal", "metric": "p95", "op": "<=", "value": 200, "fix": "Keep every group well under full use; waits grow quickly near 100%." }, { "id": "server", "label": "97% succeed when a server of every group dies", "scen": "appfail", "metric": "avail", "op": ">=", "value": 97, "fix": "With a fixed address list, a dead Inventory server keeps getting a sixth of the calls for the whole test. Register the servers in a service registry with a short health check, or put a load balancer in front of Inventory." }, { "id": "zone", "label": "97% succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 97, "fix": "A zone takes a third of every group with it. The registry must notice quickly, and it must itself run in more than one zone." }, { "id": "budget", "label": "Costs no more than $6,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 6e3, "fix": "Discovery is a small part; adding servers does not stop calls going to dead ones." }], "reference": { "summary": "Every Orders and Inventory server sends a heartbeat each second to a service registry of three nodes, one per zone. Orders asks the registry for Inventory's live servers and calls only those; a server that misses three seconds of heartbeats is dropped from the list.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 260, "label": "Shoppers" }, { "id": "lb", "kind": "lb", "x": 210, "y": 260, "n": 2 }, { "id": "ord", "kind": "app", "x": 380, "y": 260, "n": 8, "label": "Orders service" }, { "id": "odb", "kind": "nosql", "x": 380, "y": 440, "n": 3, "label": "Orders" }, { "id": "inv", "kind": "app", "x": 620, "y": 260, "n": 6, "label": "Inventory service" }, { "id": "kv", "kind": "nosql", "x": 840, "y": 260, "n": 3, "label": "Stock" }, { "id": "reg", "kind": "registry", "x": 500, "y": 100, "n": 3, "ttl": 3, "label": "Service registry" }], "edges": [["users", "lb"], ["lb", "ord"], ["ord", "odb"], ["ord", "inv"], ["inv", "kv"], ["ord", "reg"], ["inv", "reg"]], "decisions": ["Every server registers itself when it starts and sends a heartbeat each second, so autoscaled servers are found without editing anything.", "A server that misses three seconds of heartbeats is dropped: a dead Inventory server costs about three seconds of its share, not the whole outage.", "Three registry nodes, one per zone: losing a zone leaves two that still agree on the list.", "Orders caches the list and calls Inventory directly, so the registry is not on the path of every request."], "tradeoffs": ["A shorter health check finds dead servers sooner but also drops servers that were only slow for a moment (a long garbage collection pause).", "An internal load balancer in front of Inventory does the same job without a registry, at the price of an extra hop and one more thing to run per service.", "A service mesh moves discovery, retries and breakers into a sidecar next to every server; powerful, and a lot to operate for a small team."], "flow": [{ "node": "inv", "say": "Each Inventory server registers itself and sends a heartbeat every second." }, { "node": "reg", "say": "The registry keeps the list of Inventory servers that are alive." }, { "node": "ord", "say": "Orders asks for the list and spreads its calls over those servers." }, { "node": "inv", "say": "One Inventory server dies and its heartbeats stop." }, { "node": "reg", "say": "Three seconds later it is dropped, and Orders stops calling it." }] }, "alt": [{ "name": "Internal load balancer", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 260 }, { "id": "lb", "kind": "lb", "x": 210, "y": 260, "n": 2 }, { "id": "ord", "kind": "app", "x": 380, "y": 260, "n": 8 }, { "id": "odb", "kind": "nosql", "x": 380, "y": 440, "n": 3 }, { "id": "ilb", "kind": "lb", "x": 500, "y": 260, "n": 2 }, { "id": "inv", "kind": "app", "x": 620, "y": 260, "n": 6 }, { "id": "kv", "kind": "nosql", "x": 840, "y": 260, "n": 3 }], "edges": [["users", "lb"], ["lb", "ord"], ["ord", "odb"], ["ord", "ilb"], ["ilb", "inv"], ["inv", "kv"]] }], "bad": [{ "name": "Addresses in a config file", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 260 }, { "id": "lb", "kind": "lb", "x": 210, "y": 260, "n": 2 }, { "id": "ord", "kind": "app", "x": 380, "y": 260, "n": 8 }, { "id": "odb", "kind": "nosql", "x": 380, "y": 440, "n": 3 }, { "id": "inv", "kind": "app", "x": 620, "y": 260, "n": 6 }, { "id": "kv", "kind": "nosql", "x": 840, "y": 260, "n": 3 }], "edges": [["users", "lb"], ["lb", "ord"], ["ord", "odb"], ["ord", "inv"], ["inv", "kv"]] }, { "name": "Registry with a slow health check", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 260 }, { "id": "lb", "kind": "lb", "x": 210, "y": 260, "n": 2 }, { "id": "ord", "kind": "app", "x": 380, "y": 260, "n": 8 }, { "id": "odb", "kind": "nosql", "x": 380, "y": 440, "n": 3 }, { "id": "inv", "kind": "app", "x": 620, "y": 260, "n": 6 }, { "id": "kv", "kind": "nosql", "x": 840, "y": 260, "n": 3 }, { "id": "reg", "kind": "registry", "x": 500, "y": 100, "n": 3, "ttl": 10 }], "edges": [["users", "lb"], ["lb", "ord"], ["ord", "odb"], ["ord", "inv"], ["inv", "kv"], ["ord", "reg"], ["inv", "reg"]] }, { "name": "A single registry node", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 260 }, { "id": "lb", "kind": "lb", "x": 210, "y": 260, "n": 2 }, { "id": "ord", "kind": "app", "x": 380, "y": 260, "n": 8 }, { "id": "odb", "kind": "nosql", "x": 380, "y": 440, "n": 3 }, { "id": "inv", "kind": "app", "x": 620, "y": 260, "n": 6 }, { "id": "kv", "kind": "nosql", "x": 840, "y": 260, "n": 3 }, { "id": "reg", "kind": "registry", "x": 500, "y": 100, "n": 1, "ttl": 3 }], "edges": [["users", "lb"], ["lb", "ord"], ["ord", "odb"], ["ord", "inv"], ["inv", "kv"], ["ord", "reg"], ["inv", "reg"]] }] }, { "id": "listing-search-sync", "title": "Design keeping a search index in step with the database", "level": "medium", "order": 53, "minutes": 35, "experience": ["mid", "senior"], "topics": ["Change data capture", "Dual writes", "Search indexing"], "concepts": ["change data capture", "outbox pattern", "search index"], "lessons": ["concept:outbox-cdc", "concept:search", "concept:delivery-guarantees", "concept:queues"], "brief": "A second-hand marketplace has 3,000 requests a second: 1,800 searches and 1,200 sellers creating or editing listings. Listings live in a database; searches go to a search index. Today every edit is written to the database and then to the index inside the seller's request. When the index went down for twenty seconds last month, sellers could not save anything, and some edits reached the database but never the index. Design it so the database is the one place an edit has to reach, and the index catches up on its own.", "functional": ["Sellers create and edit listings; every saved edit shows up in search.", "Buyers search listings."], "nonfunctional": ["99.9% of requests succeed on a normal day, p95 under 250 ms.", "While the index is down, only searches fail: every edit is still saved.", "Within 35 seconds of the index coming back, it has caught up with every edit.", "Losing a server of every group, or an availability zone, costs almost nothing."], "limits": "In the outage test the index is down from 5 s to 25 s and the test runs to 60 s. Searches fail while it is down in every design; what differs is whether edits fail with it and how fast the index catches up. A part wired to a database that has change data capture leaves the indexing to the change feed instead of writing to the index itself. Consumers of a queue or log pause while the index they write to is down, so changes wait there. Exactly-once indexing is not modelled; the reference explains why replaying an edit twice is harmless.", "hints": ["If the seller's request writes to the database and then to the index, what happens to the request when the index is down? And if the second write fails after the first succeeded?", "The database already records every committed change in its log. Who could read that log and pass each change on?", "Where do changes wait while the index is down, so none is lost?", "After twenty seconds down, how many edits are waiting? How fast must the indexers work to clear them within 35 seconds while new edits keep coming?"], "traffic": { "rps": 3e3, "peak": 4500, "spike": 6e3, "reads": 0.6, "storage": "About 100 million edits a day at 2 KB: 200 GB a day; 300 million live listings.", "p95": 250, "p99": 600, "availability": "99.9%", "budget": 6e3 }, "check": [{ "id": "normal", "label": "99.9% of requests succeed", "scen": "normal", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Size the API, database and index for 3,000 requests a second." }, { "id": "fast", "label": "p95 under 250 ms", "scen": "normal", "metric": "p95", "op": "<=", "value": 250, "fix": "Keep every group well under full use." }, { "id": "edits", "label": "Only searches fail while the index is down (79% of all requests succeed)", "scen": "indexfail", "metric": "avail", "op": ">=", "value": 79, "fix": "Searches (60% of traffic) fail for 20 of the 60 seconds whatever you do; that is 20%. If edits fail too, the seller's request is writing to the index. Write only to the database and let change data capture feed the index." }, { "id": "catchup", "label": "Every held-back edit is indexed within 35 s of the index returning", "scen": "indexfail", "metric": "drain_s", "op": "<=", "value": 0, "fix": "Twenty seconds of edits (about 24,000) wait in the log, and only the indexers' spare speed above the 1,200 new edits a second clears them. Add indexers." }, { "id": "zone", "label": "97% of requests succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 97, "fix": "Every group needs instances in more than one zone, the index included." }, { "id": "server", "label": "99.9% succeed when a server of every group dies", "scen": "appfail", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Leave room for one server less in every group." }, { "id": "budget", "label": "Costs no more than $6,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 6e3, "fix": "The change feed, a log and a few indexers are small; the index and database are the big costs." }], "reference": { "summary": "The listings API writes each edit only to the database. Change data capture reads the database's commit log and publishes every committed edit to Kafka; indexers apply them to the search index. When the index is down, edits wait in Kafka and are applied when it returns.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 260, "label": "Buyers and sellers" }, { "id": "lb", "kind": "lb", "x": 210, "y": 260, "n": 2 }, { "id": "app", "kind": "app", "x": 370, "y": 260, "n": 6, "label": "Listings API" }, { "id": "db", "kind": "nosql", "x": 560, "y": 420, "n": 3, "label": "Listings" }, { "id": "cdc", "kind": "cdc", "x": 720, "y": 420, "n": 2, "label": "Change feed" }, { "id": "log", "kind": "kafka", "x": 860, "y": 420, "n": 2, "label": "Listing changes" }, { "id": "ix", "kind": "worker", "x": 860, "y": 260, "n": 8, "label": "Indexers" }, { "id": "idx", "kind": "search", "x": 600, "y": 120, "n": 3, "shards": 2, "label": "Listing search" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "db"], ["app", "idx"], ["db", "cdc"], ["cdc", "log"], ["log", "ix"], ["ix", "idx"]], "decisions": ["The seller's request writes to one place, the database. It cannot half-succeed, and an index outage does not touch it.", "Change data capture reads the commit log, so every committed edit is published exactly in commit order, and nothing that was rolled back is.", "Kafka keeps the changes while the index is down: twenty seconds of edits is about 24,000 events.", "Eight indexers handle 2,400 edits a second, twice the edit rate, so the backlog clears in about 20 seconds."], "tradeoffs": ["Search is a second or so behind the database. A seller who edits and searches at once may see the old text; showing their own edit from the database covers that.", "Indexing an edit twice must be harmless (the index stores the latest version by listing id and version number), because a crashed indexer replays from its last checkpoint.", "The outbox pattern does the same without reading the commit log: the request writes the edit and an outbox row in one transaction, and a relay publishes the outbox."], "flow": [{ "node": "users", "say": "A seller changes a listing's price." }, { "node": "app", "say": "The API writes the change to the database and answers." }, { "node": "cdc", "say": "The change feed reads the committed write from the commit log." }, { "node": "log", "say": "The change waits in Kafka until an indexer takes it." }, { "node": "ix", "say": "An indexer updates the listing in the search index." }, { "node": "idx", "say": "Buyers' searches now show the new price." }] }, "alt": [{ "name": "Change feed into a queue", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 260 }, { "id": "lb", "kind": "lb", "x": 210, "y": 260, "n": 2 }, { "id": "app", "kind": "app", "x": 370, "y": 260, "n": 6 }, { "id": "db", "kind": "nosql", "x": 560, "y": 420, "n": 3 }, { "id": "cdc", "kind": "cdc", "x": 720, "y": 420, "n": 2 }, { "id": "q", "kind": "queue", "x": 860, "y": 420, "n": 2 }, { "id": "ix", "kind": "worker", "x": 860, "y": 260, "n": 9 }, { "id": "idx", "kind": "search", "x": 600, "y": 120, "n": 3, "shards": 2 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "db"], ["app", "idx"], ["db", "cdc"], ["cdc", "q"], ["q", "ix"], ["ix", "idx"]] }], "bad": [{ "name": "Dual write in the request", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 260 }, { "id": "lb", "kind": "lb", "x": 210, "y": 260, "n": 2 }, { "id": "app", "kind": "app", "x": 370, "y": 260, "n": 6 }, { "id": "db", "kind": "nosql", "x": 560, "y": 420, "n": 3 }, { "id": "idx", "kind": "search", "x": 600, "y": 120, "n": 3, "shards": 2 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "db"], ["app", "idx"]] }, { "name": "Too few indexers", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 260 }, { "id": "lb", "kind": "lb", "x": 210, "y": 260, "n": 2 }, { "id": "app", "kind": "app", "x": 370, "y": 260, "n": 6 }, { "id": "db", "kind": "nosql", "x": 560, "y": 420, "n": 3 }, { "id": "cdc", "kind": "cdc", "x": 720, "y": 420, "n": 2 }, { "id": "log", "kind": "kafka", "x": 860, "y": 420, "n": 2 }, { "id": "ix", "kind": "worker", "x": 860, "y": 260, "n": 5 }, { "id": "idx", "kind": "search", "x": 600, "y": 120, "n": 3, "shards": 2 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "db"], ["app", "idx"], ["db", "cdc"], ["cdc", "log"], ["log", "ix"], ["ix", "idx"]] }] }, { "id": "nearby-food", "title": 'Design "restaurants near me"', "level": "medium", "order": 54, "minutes": 35, "experience": ["entry", "mid"], "topics": ["Geospatial indexing", "Geohash", "Read-heavy"], "concepts": ["geohash", "spatial index", "read-heavy scaling"], "lessons": ["concept:geospatial", "concept:indexing", "problem:local-reviews"], "brief": 'A food app shows the restaurants within 1 km of wherever the person is standing. At dinner time it gets 8,000 requests a second, 95% of them "what is near me?" searches; the rest are restaurants opening, closing and updating their details. In the cities where most users live there are about 500 restaurants per square kilometre. A database index on latitude, or on longitude, cannot answer "near this point" without scanning a whole strip of the map. Design the search, and pick how finely to cut the map.', "functional": ["Show the restaurants within 1 km of a point.", "Restaurants add and update their listings."], "nonfunctional": ["99.9% of requests succeed at dinner time, p95 under 150 ms.", "97% still succeed when an availability zone is lost.", "Costs no more than $12,000 a month."], "limits": "The challenge fixes the radius at 1 km and the density at 500 restaurants per km². The geo index reads every cell that overlaps the search circle (a square of them) and checks every restaurant in those cells; reading a cell costs one unit and checking 100 restaurants costs another. The simulator does not model a plain database answering nearby queries at all, so a check requires the searches to reach a geo index; the reference explains why a latitude index alone scans a strip.", "hints": ["Cut the map into square cells and give each restaurant its cell's code. A 1 km search reads every cell the circle touches. How many cells is that if a cell is 39 km wide? 150 m wide?", "Big cells mean few cells to read but thousands of restaurants to check. Tiny cells mean the reverse. Where is the cheapest point between them for a 1 km search?", "With the best cell size, how many searches a second does one geo index instance answer? How many instances for 7,600 a second, and for two thirds of them after a zone fails?"], "traffic": { "rps": 8e3, "peak": 12e3, "spike": 16e3, "reads": 0.95, "radius": 1, "density": 500, "storage": "About 5 million restaurants at 2 KB each: 10 GB, small enough for every geo index instance to hold all of it.", "p95": 150, "p99": 400, "availability": "99.9%", "budget": 12e3 }, "check": [{ "id": "normal", "label": "99.9% of requests succeed at dinner time", "scen": "normal", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Each instance answers a fixed amount of work. Pick the cell size that makes a 1 km search cheapest, then add instances for 7,600 searches a second." }, { "id": "fast", "label": "p95 under 150 ms", "scen": "normal", "metric": "p95", "op": "<=", "value": 150, "fix": "Checking thousands of restaurants a search takes time. Smaller cells mean fewer to check." }, { "id": "geo", "label": "Nearby searches are answered by a geo index", "scen": "normal", "metric": "reach:geo", "op": ">=", "value": 7e3, "fix": "An index on latitude finds a strip of the whole map, then checks every restaurant in it. Add a geo index, which finds the few cells around the point." }, { "id": "cells", "label": "The geo index is under 80% busy", "scen": "normal", "metric": "util:geo", "op": "<=", "value": 0.8, "fix": "Look at Searches each instance on the geo index. Try other cell sizes: the cheapest one is neither the biggest nor the smallest." }, { "id": "zone", "label": "97% succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 97, "fix": "A zone takes a third of the geo index instances. The other two thirds must carry all the searches." }, { "id": "server", "label": "99.9% succeed when a server of every group dies", "scen": "appfail", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Leave room for one API server less." }, { "id": "budget", "label": "Costs no more than $12,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 12e3, "fix": "The wrong cell size can need three or six times the instances. Fix the cell size before adding instances." }], "reference": { "summary": `App servers send each "near me" search to a geo index cut into 1.2 km cells (geohash 6). A 1 km search reads a 3×3 square of cells, about 6,500 restaurants, and keeps those within 1 km. 45 instances each hold the whole index; restaurants' details live in a NoSQL store.`, "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 260, "label": "Hungry people" }, { "id": "lb", "kind": "lb", "x": 210, "y": 260, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 260, "n": 14, "label": "Search API" }, { "id": "geo", "kind": "geo", "x": 600, "y": 140, "n": 45, "cell": 2, "label": "Restaurants by cell" }, { "id": "db", "kind": "nosql", "x": 600, "y": 400, "n": 3, "label": "Restaurant details" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "geo"], ["app", "db"]], "decisions": ["Geohash 6 (1.2 km cells): a 1 km search reads 9 cells and checks about 6,500 restaurants, 74 units of work. 39 km cells check 760,000 restaurants; 150 m cells read 225 cells.", "At 20,000 units a second, one instance answers about 270 searches a second; 45 instances give 12,000, so two thirds still carry 7,600 after a zone fails.", "Every instance holds the whole index (10 GB), so a search never has to ask more than one machine.", "Updates are rare (400 a second): each one is written to the details store and to the index."], "tradeoffs": ["A city centre with 5,000 restaurants per km² would want smaller cells than a suburb; real systems pick the cell size per area or use a quadtree that splits busy cells.", "Full copies are simple and fast to read but every instance takes every update; at much larger sizes the index would be sharded by region.", "Geohash cells are squares near the equator and narrower near the poles; S2 or H3 cells keep areas more even."], "flow": [{ "node": "users", "say": "Someone opens the app at a street corner." }, { "node": "app", "say": "The search API turns the point into its geohash cell and its eight neighbours." }, { "node": "geo", "say": "The geo index reads those nine cells and keeps the restaurants within 1 km." }, { "node": "db", "say": "Details for the top results come from the restaurant store." }] }, "alt": [{ "name": "More instances, SQL details", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 260 }, { "id": "lb", "kind": "lb", "x": 210, "y": 260, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 260, "n": 14 }, { "id": "geo", "kind": "geo", "x": 600, "y": 140, "n": 47, "cell": 2 }, { "id": "db", "kind": "sql", "x": 600, "y": 400, "replicas": 2 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "geo"], ["app", "db"]] }], "bad": [{ "name": "Database only", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 260 }, { "id": "lb", "kind": "lb", "x": 210, "y": 260, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 260, "n": 14 }, { "id": "db", "kind": "nosql", "x": 600, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "db"]] }, { "name": "39 km cells", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 260 }, { "id": "lb", "kind": "lb", "x": 210, "y": 260, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 260, "n": 14 }, { "id": "geo", "kind": "geo", "x": 600, "y": 140, "n": 45, "cell": 0 }, { "id": "db", "kind": "nosql", "x": 600, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "geo"], ["app", "db"]] }, { "name": "150 m cells", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 260 }, { "id": "lb", "kind": "lb", "x": 210, "y": 260, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 260, "n": 14 }, { "id": "geo", "kind": "geo", "x": 600, "y": 140, "n": 45, "cell": 3 }, { "id": "db", "kind": "nosql", "x": 600, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "geo"], ["app", "db"]] }, { "name": "Too few instances for a zone loss", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 260 }, { "id": "lb", "kind": "lb", "x": 210, "y": 260, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 260, "n": 14 }, { "id": "geo", "kind": "geo", "x": 600, "y": 140, "n": 36, "cell": 2 }, { "id": "db", "kind": "nosql", "x": 600, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "geo"], ["app", "db"]] }] }, { "id": "sales-reports", "title": "Design sales dashboards that don't slow the shop", "level": "medium", "order": 55, "minutes": 35, "experience": ["mid", "senior"], "topics": ["Data warehouse", "OLTP and OLAP", "Partitioning"], "concepts": ["data warehouse", "partitioning", "change data capture"], "lessons": ["concept:databases", "concept:outbox-cdc", "concept:replication", "problem:ad-clicks"], "brief": "A shop serves 5,000 requests a second from its production database. The business team has built sales dashboards on the same database: about 1.6 dashboard queries a second at busy times, each adding up a week of orders. The orders table holds a year of history, 400 GB, and the dashboards' queries read all of it to find the week they want. Since the dashboards went live, checkouts time out every afternoon. Keep the dashboards fresh to within a minute and the shop fast.", "functional": ["The shop takes and shows orders.", "Dashboards add up sales over the last seven days, fresh to within a minute."], "nonfunctional": ["99.9% of shop requests succeed, p95 under 200 ms, with the dashboards running.", "The dashboards are answered with room to spare (whatever answers them under 80% busy).", "A server of every group can die without losing requests."], "limits": "A dashboard query on the production database reads the whole 400 GB table on one instance at 0.5 GB a second (rows, not columns: assumed), so each one holds an instance for over 13 minutes. A warehouse scans columns on all its nodes in parallel at 4 GB a second each (assumed); partitioned by day, a seven-day query reads only those seven days. The simulator does not model query plans, indexes on dates or pre-aggregated tables; the reference discusses them.", "hints": ["How long does one instance take to read 400 GB at 0.5 GB a second? How many of those can run each second?", "Would a read replica help, given that every dashboard query still reads 400 GB?", "A warehouse with six nodes reads 24 GB a second. How long is one dashboard query if it reads everything? And if it reads only the last seven days?", "How do new orders get into the warehouse within a minute, without the shop writing to two places?"], "traffic": { "rps": 5e3, "peak": 7500, "spike": 1e4, "reads": 0.8, "olap": 4e-4, "scan": 400, "days": 7, "keep": 365, "storage": "About 100 million orders a day at 4 KB: 400 GB a year in the orders table.", "p95": 200, "p99": 500, "availability": "99.9%", "budget": 12e3 }, "check": [{ "id": "shop", "label": "99.9% of requests succeed with the dashboards running", "scen": "normal", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Each dashboard query holds a database instance for over 13 minutes. Move the dashboards off the production database." }, { "id": "fast", "label": "Shop p95 under 200 ms", "scen": "normal", "metric": "p95", "op": "<=", "value": 200, "fix": "Long scans make every other query wait. Keep the production database for the shop's own queries." }, { "id": "dash", "label": "The warehouse answers the dashboards under 80% busy", "scen": "normal", "metric": "util:dwh", "op": "<=", "value": 0.8, "fix": "A query that reads the whole year is 52 times more work than one that reads a week. Partition the warehouse by day, then size it." }, { "id": "fresh", "label": "Every new order reaches the warehouse (1,000 a second)", "scen": "normal", "metric": "reach:dwh", "op": ">=", "value": 1e3, "fix": "A warehouse nobody loads only shows old data. Feed it every committed order: change data capture into Kafka, and loaders that append to it." }, { "id": "peak", "label": "99.9% succeed at the daily peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Size the shop for 7,500 requests a second." }, { "id": "server", "label": "99.9% succeed when a server of every group dies", "scen": "appfail", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Leave room for one server less in every group." }, { "id": "budget", "label": "Costs no more than $12,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 12e3, "fix": "Warehouse nodes are expensive. Reading less data per query is far cheaper than adding nodes to read everything faster." }], "reference": { "summary": "The shop writes orders only to its production database. Change data capture streams every committed order through Kafka to loaders that append it to a warehouse partitioned by day. Dashboards query the warehouse through the API, so a seven-day query reads about 8 GB on six nodes in a third of a second.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 260, "label": "Shoppers and analysts" }, { "id": "lb", "kind": "lb", "x": 210, "y": 260, "n": 2 }, { "id": "app", "kind": "app", "x": 370, "y": 260, "n": 8, "label": "Shop API" }, { "id": "cache", "kind": "cache", "x": 560, "y": 120, "n": 2, "hit": 0.8, "label": "Products" }, { "id": "db", "kind": "sql", "x": 560, "y": 400, "replicas": 2, "shards": 2, "label": "Orders" }, { "id": "cdc", "kind": "cdc", "x": 720, "y": 400, "n": 2, "label": "Change feed" }, { "id": "log", "kind": "kafka", "x": 860, "y": 400, "n": 2, "label": "Order events" }, { "id": "ld", "kind": "worker", "x": 860, "y": 240, "n": 4, "label": "Loaders" }, { "id": "dwh", "kind": "dwh", "x": 760, "y": 100, "n": 6, "part": true, "label": "Sales warehouse" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"], ["app", "dwh"], ["db", "cdc"], ["cdc", "log"], ["log", "ld"], ["ld", "dwh"]], "decisions": ["Dashboards never touch the production database: the shop's queries keep its full capacity.", "The warehouse is split by day, so a seven-day dashboard reads 7/365 of the table, about 8 GB, instead of 400 GB.", "Six nodes read 24 GB a second together: a dashboard takes a third of a second, and three a second keep them under 80% busy.", "Change data capture feeds the warehouse from the commit log in seconds; the shop writes to one place only."], "tradeoffs": ["The warehouse is a few seconds behind the shop. Fine for sales dashboards; not for showing a customer their own order.", "Pre-aggregated tables (sales per product per hour) make dashboards even cheaper, at the cost of a pipeline that maintains them.", "A nightly batch export is simpler than a change feed but leaves the dashboards a day old."], "flow": [{ "node": "users", "say": "An analyst opens the sales dashboard." }, { "node": "app", "say": "The API sends the dashboard's query to the warehouse, not the shop's database." }, { "node": "dwh", "say": "Each of the six nodes reads its part of the last seven days' columns, in parallel." }, { "node": "db", "say": "Meanwhile every new order is committed in the shop's database." }, { "node": "cdc", "say": "The change feed publishes the order, and loaders append it to today's partition." }] }, "alt": [{ "name": "Eight-node warehouse fed through a queue", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 260 }, { "id": "lb", "kind": "lb", "x": 210, "y": 260, "n": 2 }, { "id": "app", "kind": "app", "x": 370, "y": 260, "n": 8 }, { "id": "cache", "kind": "cache", "x": 560, "y": 120, "n": 2, "hit": 0.8 }, { "id": "db", "kind": "sql", "x": 560, "y": 400, "replicas": 2, "shards": 2 }, { "id": "cdc", "kind": "cdc", "x": 720, "y": 400, "n": 2 }, { "id": "q", "kind": "queue", "x": 860, "y": 400, "n": 2 }, { "id": "ld", "kind": "worker", "x": 860, "y": 240, "n": 4 }, { "id": "dwh", "kind": "dwh", "x": 760, "y": 100, "n": 8, "part": true }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"], ["app", "dwh"], ["db", "cdc"], ["cdc", "q"], ["q", "ld"], ["ld", "dwh"]] }], "bad": [{ "name": "Dashboards on the production database", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 260 }, { "id": "lb", "kind": "lb", "x": 210, "y": 260, "n": 2 }, { "id": "app", "kind": "app", "x": 370, "y": 260, "n": 8 }, { "id": "cache", "kind": "cache", "x": 560, "y": 120, "n": 2, "hit": 0.8 }, { "id": "db", "kind": "sql", "x": 560, "y": 400, "replicas": 6, "shards": 2 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"]] }, { "name": "Warehouse with nothing loading it", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 260 }, { "id": "lb", "kind": "lb", "x": 210, "y": 260, "n": 2 }, { "id": "app", "kind": "app", "x": 370, "y": 260, "n": 8 }, { "id": "cache", "kind": "cache", "x": 560, "y": 120, "n": 2, "hit": 0.8 }, { "id": "db", "kind": "sql", "x": 560, "y": 400, "replicas": 2, "shards": 2 }, { "id": "dwh", "kind": "dwh", "x": 760, "y": 100, "n": 6, "part": true }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"], ["app", "dwh"]] }, { "name": "Warehouse not partitioned", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 260 }, { "id": "lb", "kind": "lb", "x": 210, "y": 260, "n": 2 }, { "id": "app", "kind": "app", "x": 370, "y": 260, "n": 8 }, { "id": "cache", "kind": "cache", "x": 560, "y": 120, "n": 2, "hit": 0.8 }, { "id": "db", "kind": "sql", "x": 560, "y": 400, "replicas": 2, "shards": 2 }, { "id": "cdc", "kind": "cdc", "x": 720, "y": 400, "n": 2 }, { "id": "log", "kind": "kafka", "x": 860, "y": 400, "n": 2 }, { "id": "ld", "kind": "worker", "x": 860, "y": 240, "n": 4 }, { "id": "dwh", "kind": "dwh", "x": 760, "y": 100, "n": 6 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"], ["app", "dwh"], ["db", "cdc"], ["cdc", "log"], ["log", "ld"], ["ld", "dwh"]] }, { "name": "Partitioned, but too few nodes", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 260 }, { "id": "lb", "kind": "lb", "x": 210, "y": 260, "n": 2 }, { "id": "app", "kind": "app", "x": 370, "y": 260, "n": 8 }, { "id": "cache", "kind": "cache", "x": 560, "y": 120, "n": 2, "hit": 0.8 }, { "id": "db", "kind": "sql", "x": 560, "y": 400, "replicas": 2, "shards": 2 }, { "id": "cdc", "kind": "cdc", "x": 720, "y": 400, "n": 2 }, { "id": "log", "kind": "kafka", "x": 860, "y": 400, "n": 2 }, { "id": "ld", "kind": "worker", "x": 860, "y": 240, "n": 4 }, { "id": "dwh", "kind": "dwh", "x": 760, "y": 100, "n": 2, "part": true }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"], ["app", "dwh"], ["db", "cdc"], ["cdc", "log"], ["log", "ld"], ["ld", "dwh"]] }] }, { "id": "docs-assistant", "title": "Answer questions from company documents", "level": "medium", "order": 59, "minutes": 35, "experience": ["mid", "senior"], "topics": ["Retrieval-augmented generation", "Vector search", "AI serving"], "concepts": ["retrieval-augmented generation", "embeddings", "GPU capacity planning"], "lessons": ["problem:rag-chat", "concept:rag-path", "concept:vector-stores", "concept:tokens-cost", "concept:ai-capacity"], "brief": "A large firm wants an assistant that answers staff questions from its own documents: 100 million passages of policies, wikis and tickets. Each question is embedded, the nearest passages are found, and the best of them are pasted into the prompt, so the 8B model reads about 4,000 tokens of prompt to write a 250-token answer. Staff send 30 requests a second on an ordinary day, 45 on Monday mornings and 60 after a company-wide announcement. A small share of requests are people rating answers.", "functional": ["Embed each question, find the closest passages among 100 million, and answer with the 8B model from them.", "Store each rating against the answer it rates."], "nonfunctional": ["The first token arrives within 1 second at p95.", "99% of questions are answered after an announcement and when a zone is lost.", "The model servers are no more than 60% busy on Monday mornings, leaving room for an announcement.", "Costs no more than $76,000 a month."], "limits": "The model is fixed at 8B, the smallest that passed the firm's answer-quality evals. The prompt is fixed at 4,000 tokens (question plus retrieved passages) and the answer at 250; the vector count at 100 million. The simulator does not judge answer quality; the reference explains how retrieval and answers are evaluated.", "hints": ["A 4,000-token prompt is four times the reading of a plain chat. Click the model server: how many answers a second does one 8B copy finish now?", "After an announcement 59 questions a second arrive. How many copies keep the GPUs under 100%, and how many after a zone takes a third?", "100 million vectors of 768 numbers at 32 bits do not fit in one machine. What do 8-bit numbers do to the vector store's size and price?", "The GPUs are most of the bill. Is there money left for a spare copy?"], "traffic": { "rps": 30, "peak": 45, "spike": 60, "reads": 0.98, "model": "8b", "prompt": 4e3, "output": 250, "vectors": 1e8, "storage": "100 million passages: about 100 GB of text, plus 77 GB of 8-bit vectors (or 307 GB at 32 bits) and the index graph.", "p95": 1e3, "p99": 2500, "availability": "99%", "budget": 76e3 }, "check": [{ "id": "first", "label": "First token within 1 second at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 1e3, "fix": "Reading a 4,000-token prompt takes time even on an idle GPU. Keep the model servers out of the red so prompts do not also wait for a slot." }, { "id": "announce", "label": "99% answered after an announcement", "scen": "spike", "metric": "avail", "op": ">=", "value": 99, "fix": "Each copy finishes about 7.2 long-prompt answers a second. Divide 59 questions a second by that, then add copies: every queued prompt waits behind a 190 ms read, so near full some wait past the 2 s timeout." }, { "id": "zone", "label": "99% answered when a zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99, "fix": "Run at least two copies of the encoder and the vector store, and enough model copies that two thirds of them still carry an ordinary day." }, { "id": "monday", "label": "Model servers no more than 60% busy on Monday mornings", "scen": "peak", "metric": "util:gpu", "op": "<=", "value": 0.6, "fix": "Long prompts make the wait for room in the batch grow fast as the GPUs fill. Leave room for the announcement on top of Monday." }, { "id": "budget", "label": "Costs no more than $76,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 75e3, "fix": "Store the vectors as 8-bit numbers to shrink the vector store, and count GPU copies carefully: each H100 is about $5,000 a month." }], "reference": { "summary": "The assistant API embeds each question on two encoders, searches two copies of a 100 million vector index stored at 8 bits, and sends the question with its passages to fourteen copies of the 8B model. Each copy finishes about 7.2 answers a second with 4,000-token prompts.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Staff" }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3, "label": "Assistant API" }, { "id": "enc", "kind": "embed", "x": 580, "y": 100, "n": 2, "label": "Encoder" }, { "id": "vec", "kind": "vector", "x": 580, "y": 220, "n": 2, "bits": 8, "label": "Passage vectors" }, { "id": "llm", "kind": "gpu", "x": 580, "y": 340, "n": 14, "model": "8b", "gpu": "h100", "label": "8B model" }, { "id": "db", "kind": "nosql", "x": 580, "y": 460, "n": 3, "label": "Passages and ratings" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "enc"], ["app", "vec"], ["app", "llm"], ["app", "db"]], "decisions": ["With a 4,000-token prompt one 8B copy finishes about 7.2 answers a second instead of 24.6: reading the passages costs four times the compute of a plain chat.", "Nine copies would carry 59 questions a second at 90% busy, but every waiting prompt sits behind 190 ms prompt reads, so that close to full some wait past the 2 s timeout. Fourteen run at 58% after an announcement and 44% on Monday; after a zone failure nine carry the ordinary 29 at 45%.", "8-bit vectors cut the index from about 307 GB to 77 GB, so a copy costs about $940 a month instead of $2,190, and searches get a little faster.", "Passage text and ratings live in a key-value store; the vector store holds only ids and vectors."], "tradeoffs": ["Retrieving fewer, better passages (a reranker) shortens the prompt and lets fewer GPUs do the same work, at the risk of leaving out the passage that mattered.", "8-bit vectors lose a little recall. Measure it on real questions, and keep the 32-bit vectors on disk to rescore the top results if needed.", "A hosted model priced per token would avoid owning fourteen GPUs; at a steady 30 questions a second owning them is usually cheaper."], "flow": [{ "node": "users", "say": "A member of staff asks how many days of parental leave they get." }, { "node": "enc", "say": "The encoder turns the question into a vector." }, { "node": "vec", "say": "The vector store finds the closest passages among 100 million." }, { "node": "db", "say": "The API fetches the passage text." }, { "node": "llm", "say": "The 8B model reads the question and passages, 4,000 tokens, and writes an answer citing them." }] }, "alt": [{ "name": "Small encoder, shorter vectors", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "enc", "kind": "embed", "x": 580, "y": 100, "n": 2, "model": "small" }, { "id": "vec", "kind": "vector", "x": 580, "y": 220, "n": 2, "bits": 8, "dims": 384 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 340, "n": 14, "model": "8b", "gpu": "h100" }, { "id": "db", "kind": "nosql", "x": 580, "y": 460, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "enc"], ["app", "vec"], ["app", "llm"], ["app", "db"]] }], "bad": [{ "name": "Sized for short prompts", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "enc", "kind": "embed", "x": 580, "y": 100, "n": 2 }, { "id": "vec", "kind": "vector", "x": 580, "y": 220, "n": 2, "bits": 8 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 340, "n": 4, "model": "8b", "gpu": "h100" }, { "id": "db", "kind": "nosql", "x": 580, "y": 460, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "enc"], ["app", "vec"], ["app", "llm"], ["app", "db"]] }, { "name": "Full-size vectors", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "enc", "kind": "embed", "x": 580, "y": 100, "n": 2 }, { "id": "vec", "kind": "vector", "x": 580, "y": 220, "n": 2 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 340, "n": 14, "model": "8b", "gpu": "h100" }, { "id": "db", "kind": "nosql", "x": 580, "y": 460, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "enc"], ["app", "vec"], ["app", "llm"], ["app", "db"]] }] }, { "id": "faq-cache", "title": "Cut the GPU bill of a busy help bot", "level": "medium", "order": 60, "minutes": 30, "experience": ["mid", "senior"], "topics": ["Semantic caching", "AI cost", "AI serving"], "concepts": ["semantic caching", "GPU capacity planning", "cost per answer"], "lessons": ["concept:semantic-caching", "concept:ai-cost", "concept:ai-capacity", "concept:tokens-cost"], "brief": `A phone company's help bot runs an 8B model on H100s with 1,000-token prompts and 250-token answers. Traffic is 200 requests a second, 300 in the evening and 350 when the network has an outage; 95% are questions and the rest are people rating answers. Logs show that 40% of questions are close enough in meaning to one answered earlier ("how do I reset my router", "router reset steps") that the earlier answer would do. Finance wants the bill under $60,000 a month without making the outage day worse.`, "functional": ["Answer questions with the 8B model, reusing an earlier answer when a new question means the same thing.", "Store answer ratings."], "nonfunctional": ["At least 35% of questions are answered without the model.", "99.9% of requests succeed on outage day and when a zone is lost.", "Answers start within 600 ms at p95.", "Model servers no more than 75% busy in the evening.", "Costs no more than $60,000 a month."], "limits": "The model is fixed at 8B. The share of questions a semantic cache can answer is fixed by the challenge at 40% (it depends on the traffic, not on the cache). The simulator does not model a wrong cached answer; the reference explains how the similarity threshold is chosen and checked.", "hints": ["Without a cache, outage day sends 333 questions a second to the model. How many H100 copies is that, and what do they cost?", "A semantic cache answers 40% of questions before they reach the model. Where does it go in the path, and what is left for the GPUs?", "Every question passes through the semantic cache first. What happens if it has one instance and its zone fails?", "Count again with 60% of the questions reaching the model. Does the fleet fit the budget now, with room for a zone failure?"], "traffic": { "rps": 200, "peak": 300, "spike": 350, "reads": 0.95, "model": "8b", "prompt": 1e3, "output": 250, "repeat": 0.4, "storage": "About 17 million questions a day; cached answers with their prompt embeddings take a few GB.", "p95": 600, "p99": 1500, "availability": "99.9%", "budget": 6e4 }, "check": [{ "id": "reuse", "label": "At least 35% of questions answered without the model", "scen": "normal", "metric": "reads_cached", "op": ">=", "value": 0.35, "fix": "Put a semantic cache between the API and the model servers, so a question close to an earlier one gets the stored answer." }, { "id": "outage", "label": "99.9% succeed on outage day", "scen": "spike", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Even with the cache, about 200 questions a second reach the model on outage day. Size the GPUs for that." }, { "id": "zone", "label": "99.9% succeed when a zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Every question passes through the semantic cache, so it needs at least two instances. Check the model servers left after a third go too." }, { "id": "first", "label": "Answers start within 600 ms at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 600, "fix": "A cache hit takes a couple of milliseconds; a miss waits for the model. Keep the model servers from running hot." }, { "id": "evening", "label": "Model servers no more than 75% busy in the evening", "scen": "peak", "metric": "util:gpu", "op": "<=", "value": 0.75, "fix": "Leave room above the evening for outage day. With the cache, size for the 60% of questions that miss it." }, { "id": "budget", "label": "Costs no more than $60,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 6e4, "fix": "Each H100 copy is about $5,000 a month. Let the semantic cache take the repeated questions so fewer copies are needed." }], "reference": { "summary": "The help API sends each question to a semantic cache of two instances. The 40% that match an earlier question get the stored answer in a couple of milliseconds; the rest go on to eleven copies of the 8B model. Without the cache the same traffic would need about sixteen copies.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Customers" }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3, "label": "Help API" }, { "id": "sem", "kind": "semcache", "x": 560, "y": 180, "n": 2, "label": "Semantic cache" }, { "id": "llm", "kind": "gpu", "x": 740, "y": 180, "n": 11, "model": "8b", "gpu": "h100", "label": "8B model" }, { "id": "db", "kind": "nosql", "x": 560, "y": 400, "n": 3, "label": "Ratings" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "sem"], ["sem", "llm"], ["app", "db"]], "decisions": ["The semantic cache embeds each question and looks for a stored question within the similarity threshold; 40% match, so only 200 of outage day's 333 questions a second reach the model.", "Eleven 8B copies finish about 270 answers a second: outage day runs at 74% busy and the evening at 63%. Without the cache, outage day would need about sixteen copies, over $80,000 a month.", "Two cache instances, because every question passes through it: after a zone failure one is left, and seven model copies carry the ordinary 114 misses a second."], "tradeoffs": ["A loose similarity threshold answers more questions from the cache and sometimes gives the answer to a different question; a tight one saves less. Check it on pairs of real questions labelled same or different.", "Cached answers go stale when prices or policies change: expire them, or clear the entries that cite a changed document.", "Answers that depend on the customer (their bill, their plan) must not be cached across customers, which lowers the real hit rate."], "flow": [{ "node": "users", "say": "A customer asks: router reset steps?" }, { "node": "sem", "say": "The semantic cache finds a stored question that means the same and returns its answer." }, { "node": "llm", "say": "A question with no close match goes on to the 8B model, and its answer is stored for next time." }, { "node": "db", "say": "A rating is stored against the answer it rates." }] }, "alt": [{ "name": "Eight-bit weights, three cache instances", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "sem", "kind": "semcache", "x": 560, "y": 180, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 740, "y": 180, "n": 11, "model": "8b", "gpu": "h100", "tp": 1, "bits": 8 }, { "id": "db", "kind": "nosql", "x": 560, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "sem"], ["sem", "llm"], ["app", "db"]] }], "bad": [{ "name": "No cache, same GPUs", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 740, "y": 180, "n": 11, "model": "8b", "gpu": "h100" }, { "id": "db", "kind": "nosql", "x": 560, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }, { "name": "No cache, more GPUs", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 740, "y": 180, "n": 16, "model": "8b", "gpu": "h100" }, { "id": "db", "kind": "nosql", "x": 560, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }, { "name": "One cache instance", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "sem", "kind": "semcache", "x": 560, "y": 180, "n": 1 }, { "id": "llm", "kind": "gpu", "x": 740, "y": 180, "n": 11, "model": "8b", "gpu": "h100" }, { "id": "db", "kind": "nosql", "x": 560, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "sem"], ["sem", "llm"], ["app", "db"]] }] }, { "id": "contract-qa", "title": "Answer questions about long contracts", "level": "medium", "order": 61, "minutes": 30, "experience": ["mid", "senior"], "topics": ["Long context", "Tensor parallelism", "Time to first token"], "concepts": ["context length", "model parallelism", "time to first token"], "lessons": ["concept:model-parallelism", "concept:gpu-memory", "concept:streaming-tokens", "concept:tokens-cost"], "brief": "A legal team's tool lets lawyers ask questions about a whole contract at once: the 8B model reads about 16,000 tokens of contract and question, then writes a 250-token answer. Lawyers ask 6 questions a second during the day, 8 at quarter end, and 10 when a big deal is closing. They will wait for a long answer, but they want to see it start within a second. Most requests are questions; a few save a note on a contract.", "functional": ["Answer each question from the full 16,000-token contract with the 8B model, streaming the answer.", "Save lawyers' notes against the contract."], "nonfunctional": ["The answer starts within 1 second at p95.", "99.5% of questions are answered on a closing day and 99% when a zone is lost.", "Model servers no more than 50% busy at quarter end.", "Costs no more than $55,000 a month."], "limits": "The model is fixed at 8B, the prompt at 16,000 tokens and the answer at 250. Splitting one copy across 2, 4 or 8 GPUs (tensor parallelism) is modelled as adding their compute and memory bandwidth with no communication cost, which flatters 8-way splits a little.", "hints": ["Click the model server and compare the first token with a 16,000-token prompt to the 1,000-token chat you may know. Why is it so much slower?", "Reading a prompt is compute-bound. What does splitting one copy across two GPUs do to the time to the first token?", "Two-GPU copies cost twice as much each. How many do you need for 9.5 questions a second on a closing day, and after a zone failure?", "Is a four-GPU copy worth it, or does it blow the budget?"], "traffic": { "rps": 6, "peak": 8, "spike": 10, "reads": 0.95, "model": "8b", "prompt": 16e3, "output": 250, "storage": "About 500,000 questions a day plus the contracts themselves; small next to the GPUs.", "p95": 1e3, "p99": 2e3, "availability": "99.9%", "budget": 55e3 }, "check": [{ "id": "start", "label": "The answer starts within 1 second at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 1e3, "fix": "On one H100 the 16,000-token prompt takes about 575 ms to read before any queueing. Split each copy across GPUs to read it faster." }, { "id": "closing", "label": "99.5% answered on a closing day", "scen": "spike", "metric": "avail", "op": ">=", "value": 99.5, "fix": "Long prompts mean few answers a second per copy. Divide 9.5 questions a second by what one copy finishes and keep it well under full." }, { "id": "zone", "label": "99% answered when a zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99, "fix": "A zone takes a third of the copies, rounded up. With only a few big copies, that is a big share: check what is left." }, { "id": "quarter", "label": "Model servers no more than 50% busy at quarter end", "scen": "peak", "metric": "util:gpu", "op": "<=", "value": 0.5, "fix": "A queued prompt waits behind other long prompt reads, so the wait grows fast as the GPUs fill. Leave room for a closing day." }, { "id": "budget", "label": "Costs no more than $55,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 55e3, "fix": "A four- or eight-GPU copy reads faster but costs four or eight H100s. Find the smallest split that meets the first-token goal." }], "reference": { "summary": "The contract API sends each question with the whole contract to five copies of the 8B model, each split across two H100s. Two GPUs read the 16,000-token prompt in about 320 ms instead of 575, and five copies carry a closing day at 50% busy.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Lawyers" }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3, "label": "Contract API" }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 5, "model": "8b", "gpu": "h100", "tp": 2, "label": "8B on 2 GPUs" }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3, "label": "Contracts and notes" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]], "decisions": ["Reading a 16,000-token prompt is compute work: about 2 × 8 billion × 16,000 operations. On one H100 that is about 575 ms before the first token; split across two GPUs it is about 320 ms.", "A two-GPU copy finishes about 3.8 answers a second. Five copies finish 19 answers a second: a closing day's 9.5 questions run at 50% busy and quarter end at 40%. Long prompt reads make the queue grow fast, so they need this much room.", "After a zone failure three copies are left: 11.4 answers a second against 5.7 arriving.", "Contracts and notes stay in a relational database with a replica; the model is given the contract text with each question."], "tradeoffs": ["Ten single-GPU copies cost the same and finish the same number of answers, but each first token takes 575 ms plus the queue, which misses the one-second goal.", "Four-GPU copies would start answers in about 200 ms, but three of them cost $60,000 a month.", "Retrieving only the relevant clauses (RAG) would cut the prompt to a few thousand tokens and the fleet with it, at the risk of missing a clause that changes the answer."], "flow": [{ "node": "users", "say": "A lawyer asks whether the contract allows early termination." }, { "node": "db", "say": "The API loads the contract text." }, { "node": "llm", "say": "A two-GPU copy reads all 16,000 tokens, then streams a 250-token answer." }] }, "alt": [{ "name": "Eight-bit two-GPU copies", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 5, "model": "8b", "gpu": "h100", "tp": 2, "bits": 8 }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }], "bad": [{ "name": "Ten single-GPU copies", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 10, "model": "8b", "gpu": "h100" }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }, { "name": "Three four-GPU copies", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 3, "model": "8b", "gpu": "h100", "tp": 4 }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }] }, { "id": "code-complete", "title": "Serve code completions that keep up with typing", "level": "medium", "order": 62, "minutes": 30, "experience": ["mid", "senior"], "topics": ["Model choice", "Latency", "AI serving"], "concepts": ["model size and latency", "queueing", "GPU capacity planning"], "lessons": ["problem:code-assistant", "concept:ai-capacity", "concept:quantization", "concept:model-routing"], "brief": "An editor plug-in suggests the rest of a line while a developer types. Each request sends about 4,000 tokens of surrounding code and gets a 50-token suggestion back. A suggestion that arrives after the developer has typed on is useless, so it must appear within 400 ms. Requests come at 100 a second, 150 in the afternoon and 200 during a company hackathon; a few are reports of accepted suggestions. The team's evals show that both a 1B and an 8B model write good single-line suggestions.", "functional": ["Return a 50-token completion for each 4,000-token code context.", "Record which suggestions developers accept."], "nonfunctional": ["Suggestions appear within 400 ms at p95.", "99.9% of requests succeed during the hackathon and when a zone is lost.", "Model servers no more than 55% busy in the afternoon.", "Costs no more than $35,000 a month."], "limits": "The prompt is fixed at 4,000 tokens and the suggestion at 50. Both model sizes are allowed; the simulator does not model suggestion quality, which the team has already checked.", "hints": ["Click the model server and try the 1B and the 8B model with this 4,000-token prompt. Which can even start within 400 ms?", "Time to the first token is only part of the wait: a busy server also queues the request. How busy can the GPUs be and still answer within 400 ms at p95?", "The hackathon brings 198 requests a second. How many 1B copies keep that well below full?", "Would cheaper L4 GPUs work here? Look at how long they take to read the prompt."], "traffic": { "rps": 100, "peak": 150, "spike": 200, "reads": 0.99, "prompt": 4e3, "output": 50, "storage": "About 8 million suggestions a day; only the accept events (a few hundred bytes each) are kept.", "p95": 400, "p99": 1e3, "availability": "99.9%", "budget": 35e3 }, "check": [{ "id": "typing", "label": "Suggestions within 400 ms at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 400, "fix": "The 8B model needs about 410 ms just to read 4,000 tokens on an H100. Use the smaller model, and keep the GPUs lightly loaded so requests do not queue." }, { "id": "hackathon", "label": "99.9% succeed during the hackathon", "scen": "spike", "metric": "avail", "op": ">=", "value": 99.9, "fix": "198 requests a second must fit with room to spare. Count copies of the model you chose." }, { "id": "zone", "label": "99.9% succeed when a zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99.9, "fix": "A third of the copies go with the zone. The rest must still carry 99 requests a second." }, { "id": "afternoon", "label": "Model servers no more than 55% busy in the afternoon", "scen": "peak", "metric": "util:gpu", "op": "<=", "value": 0.55, "fix": "For a 400 ms goal the queue must stay short: at 55% busy the average wait is already longer than reading the prompt." }, { "id": "budget", "label": "Costs no more than $35,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 35e3, "fix": "A small model on a fast GPU finishes many short suggestions a second. Do not pay for a big model that cannot meet the latency anyway." }], "reference": { "summary": "The completion API sends each code context to six copies of a 1B model on H100s. A copy reads 4,000 tokens in about 124 ms and finishes about 49 suggestions a second, so six run at a third busy on an ordinary day and two thirds during the hackathon.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Developers" }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3, "label": "Completion API" }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 6, "model": "1b", "gpu": "h100", "label": "1B model" }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3, "label": "Accept events" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]], "decisions": ["The 8B model needs about 410 ms to read 4,000 tokens on an H100, over the goal before any queueing; the 1B model needs about 124 ms.", "A 1B copy finishes about 49 suggestions a second. Six copies run at 34% on an ordinary day, 50% in the afternoon and 67% during the hackathon.", "The queue matters as much as the model: a request's average wait grows like 1 / (1 − busy), so the GPUs are kept lightly loaded for a 400 ms goal.", "After a zone failure four copies are left: 197 suggestions a second against 99 arriving."], "tradeoffs": ["Keeping GPUs a third busy means paying for idle capacity; that is the price of a strict latency goal.", "Caching the prefix of each file (prefix reuse) would let the model skip re-reading code it saw a moment ago, cutting the first-token time further.", "L4 GPUs cost a ninth as much, but take about 640 ms to read the prompt even with the 1B model."], "flow": [{ "node": "users", "say": "A developer pauses typing; the editor sends the code around the cursor." }, { "node": "app", "say": "The completion API builds a 4,000-token prompt." }, { "node": "llm", "say": "A 1B copy reads it in about 124 ms and writes a 50-token suggestion." }, { "node": "db", "say": "If the developer accepts it, an accept event is stored." }] }, "alt": [{ "name": "Three two-GPU copies", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 3, "model": "1b", "gpu": "h100", "tp": 2 }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }], "bad": [{ "name": "The bigger model", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 6, "model": "8b", "gpu": "h100" }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }, { "name": "Cheap L4 GPUs", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 50, "model": "1b", "gpu": "l4" }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }, { "name": "Run hot", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 4, "model": "1b", "gpu": "h100" }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }] }, { "id": "small-team-assistant", "title": "Run a private assistant on a small budget", "level": "medium", "order": 63, "minutes": 25, "experience": ["entry", "mid"], "topics": ["Quantization", "GPU choice", "AI cost"], "concepts": ["quantization", "GPU memory", "cost per answer"], "lessons": ["concept:quantization", "concept:gpu-memory", "concept:ai-cost", "concept:ai-capacity"], "brief": "A 300-person company wants its own chat assistant so that nothing leaves its cloud account. It must run the 8B model with 1,000-token prompts and 250-token answers. Usage is light: 2 requests a second on an ordinary day, 3 at the end of the month and 4 when everyone tries a new feature at once. A few requests save a conversation. The whole thing has to cost less than $4,500 a month, and it must keep working if a zone fails.", "functional": ["Answer chat messages with the 8B model inside the company's own account.", "Save conversations."], "nonfunctional": ["Answers start within 1.5 seconds at p95.", "99.9% of requests succeed on the busiest day and when a zone is lost.", "Model servers no more than 50% busy at the end of the month.", "Costs no more than $4,500 a month."], "limits": "The model is fixed at 8B with 1,000-token prompts and 250-token answers. The simulator does not model answer quality; 8-bit weights are generally close to 16-bit on evals, and 4-bit loses more, which the team would measure before choosing.", "hints": ["One H100 copy is far more than 4 requests a second need. What does the zone test require, and what would two H100s cost?", "An L4 has 24 GB of memory. Click the model server: how much room do 16-bit 8B weights leave for the batch, and what changes at 8 bits?", "L4s take longer to read a prompt, so keep them well below full. How many 8-bit L4 copies carry 3.8 requests a second at under half busy?", "A zone takes a third of the copies, rounded up. How many must you start with so that the rest still carry an ordinary day?"], "traffic": { "rps": 2, "peak": 3, "spike": 4, "reads": 0.95, "model": "8b", "prompt": 1e3, "output": 250, "storage": "About 170,000 messages a day: a few GB a year.", "p95": 1500, "p99": 3e3, "availability": "99.9%", "budget": 4500 }, "check": [{ "id": "first", "label": "Answers start within 1.5 seconds at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 1500, "fix": "An L4 reads a 1,000-token prompt in about 390 ms; a busy one adds a queue on top. Keep the GPUs lightly loaded." }, { "id": "busy-day", "label": "99.9% succeed on the busiest day", "scen": "spike", "metric": "avail", "op": ">=", "value": 99.9, "fix": "3.8 messages a second must fit with room to spare on the GPUs you chose." }, { "id": "zone", "label": "99.9% succeed when a zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99.9, "fix": "One copy of anything is lost with its zone. Several small GPUs survive a zone failure more cheaply than two big ones." }, { "id": "month-end", "label": "Model servers no more than 50% busy at the end of the month", "scen": "peak", "metric": "util:gpu", "op": "<=", "value": 0.5, "fix": "Slow prompt reads make queues grow fast. Add a copy, or store the weights in 8 bits to fit a bigger batch on each L4." }, { "id": "budget", "label": "Costs no more than $4,500 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 4500, "fix": "Two H100s cost about $10,000 a month. L4s cost about $590 each; quantized weights let each one do almost twice the work." }], "reference": { "summary": "Four L4 GPUs each run the 8B model with 8-bit weights. At 8 bits the weights take 8 GB of the L4's 24 GB, leaving room for a batch big enough to finish about 3 answers a second per GPU; four copies carry the busiest day at about a third busy and survive a zone failure, for about $3,900 a month.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Staff" }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3, "label": "Assistant API" }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 4, "model": "8b", "gpu": "l4", "bits": 8, "label": "8B, 8-bit, on L4" }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3, "label": "Conversations" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]], "decisions": ["At 16 bits the 8B weights take 16 GB of the L4's 24 GB, leaving little room for the KV cache, so a copy finishes about 1.65 answers a second. At 8 bits they take 8 GB and a copy finishes about 3 a second.", "Four 8-bit copies finish about 12 answers a second: the end of the month runs at 24% busy and the busiest day at 32%, so prompts rarely queue behind a 390 ms prompt read.", "A zone failure takes two of the four; the two left carry the ordinary 1.9 messages a second at 32%.", "Two H100s would also survive a zone failure, but cost about $10,000 a month for capacity the company would never use."], "tradeoffs": ["8-bit weights are usually very close to 16-bit in quality, but that has to be checked on the company's own evals before switching.", "First tokens take about 390 ms on an L4 against 74 ms on an H100: fine for chat, too slow for code completion.", "If usage grows tenfold the sums change: a few H100s become cheaper per answer than dozens of L4s."], "flow": [{ "node": "users", "say": "Someone asks the assistant to rewrite an email." }, { "node": "app", "say": "The API builds a 1,000-token prompt from the conversation." }, { "node": "llm", "say": "One of four L4s runs the 8-bit 8B model and streams a 250-token answer." }, { "node": "db", "say": "The conversation is saved." }] }, "alt": [{ "name": "Five 4-bit copies", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 5, "model": "8b", "gpu": "l4", "bits": 4 }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }], "bad": [{ "name": "Two H100s", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 2, "model": "8b", "gpu": "h100" }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }, { "name": "Four 16-bit L4s", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 4, "model": "8b", "gpu": "l4" }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }, { "name": "Two 8-bit L4s", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 2, "model": "8b", "gpu": "l4", "bits": 8 }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }] }, { "id": "ticket-booking-build", "title": "Build the ticket booking system", "level": "medium", "order": 102, "source": "lesson", "minutes": 40, "experience": ["mid", "senior"], "topics": ["Contention", "Consistency", "Failover"], "concepts": ["caching", "replication", "rate limiting", "transactions"], "lessons": ["problem:ticket-booking", "concept:transactions", "concept:replication"], "brief": "You saw event ticket booking in the lesson. Now build it yourself. On an ordinary day people browse events and seat maps at 1,500 requests a second. When a big tour goes on sale, 30,000 a second arrive at once. Nineteen requests in twenty look at seat maps; the rest try to hold or buy a seat. Unlike a flash sale, a booking must be confirmed inside the request: the buyer needs to know now that seat F12 is theirs, so bookings cannot wait in a queue.", "functional": ["Browse events and see which seats are free.", "Hold and buy a specific seat, confirmed before the response.", "Two buyers can never get the same seat."], "nonfunctional": ["Seat maps load fast: p95 under 150 ms on a normal day.", "Bookings are written to the database in the request, never queued.", "During an on-sale spike the app servers are never overloaded and admitted buyers get answers in under 400 ms at p95.", "The booking database keeps headroom during the spike (under 85% busy).", "If the database primary dies, at least 92% of requests in the next 40 seconds still succeed."], "limits": "The simulator checks capacity, latency, routing, failover and cost. It does not model seat locks or the transaction that makes a hold atomic; the reference explains the conditional update that prevents double booking.", "hints": ["Seat maps are read far more than seats are bought. Where can a seat map be answered without the database?", "30,000 a second is more than any reasonable app tier. Admit a pace your servers and database can handle and turn the rest away quickly.", "Bookings must reach the database in the request, so do not put a queue on the write path.", "A database primary is a single point of failure for every booking. What lets reads continue and gives you a standby to promote?"], "traffic": { "rps": 1500, "peak": 4e3, "spike": 3e4, "reads": 0.95, "storage": "About 50 million seats a year across events, at roughly 200 bytes per seat and booking: about 10 GB a year.", "p95": 150, "p99": 400, "availability": "99.9% for browsing and booking; during an on-sale spike, admitted requests are served in time", "budget": 4e3 }, "check": [{ "id": "fast", "label": "Seat maps answer in 150 ms or less at p95 on a normal day", "scen": "normal", "metric": "p95", "op": "<=", "value": 150, "fix": "Keep seat-map reads off the database: a cache in front answers most of them in under a millisecond." }, { "id": "peak-avail", "label": "99.9% of requests succeed at the 4,000 a second evening peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Size the app tier and any admission limit for the evening peak." }, { "id": "sync", "label": "Bookings are written in the request, not queued", "scen": "normal", "metric": "writes_queued", "op": "<=", "value": 0.01, "fix": "Remove the queue from the booking path: the buyer must get a confirmed seat before the answer." }, { "id": "stored", "label": "Every booking reaches the database", "scen": "normal", "metric": "writes_stored", "op": ">=", "value": 0.999, "fix": "Wire the app servers to a database. A cache alone loses bookings on restart." }, { "id": "spike-app", "label": "App servers are never overloaded during an on-sale spike", "scen": "spike", "metric": "util:app", "op": "<=", "value": 1, "fix": "Admit only what the app tier can serve: a rate limiter in front turns the excess away in under a millisecond." }, { "id": "spike-p95", "label": "Admitted requests answer within 400 ms at p95 during the spike", "scen": "spike", "metric": "p95", "op": "<=", "value": 400, "fix": "Waiting time explodes near 100% busy. Keep the allowance below what the app servers and database can serve." }, { "id": "spike-db", "label": "The booking database stays under 85% busy during the spike", "scen": "spike", "metric": "util:sql", "op": "<=", "value": 0.85, "fix": "Serve seat maps from a cache so only bookings and misses reach the database." }, { "id": "db-fail", "label": "92% of requests succeed when the database primary dies", "scen": "dbfail", "metric": "avail", "op": ">=", "value": 92, "fix": "Add a read replica: it is promoted after 15 seconds, and the cache keeps answering seat maps meanwhile." }, { "id": "budget", "label": "Costs no more than $4,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 4e3, "fix": "The admission limit means you size for the admitted rate, not the crowd." }], "reference": { "summary": "A rate limiter at the front admits what the app tier can serve. App servers read seat maps from Redis and write each hold or booking straight to Postgres with a conditional update, so two buyers cannot take the same seat. A read replica stands by for failover.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Fans" }, { "id": "rl", "kind": "ratelimit", "x": 240, "y": 280, "cap": 6e3 }, { "id": "lb", "kind": "lb", "x": 390, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 560, "y": 280, "n": 6 }, { "id": "cache", "kind": "cache", "x": 740, "y": 160, "hit": 0.9 }, { "id": "db", "kind": "sql", "x": 900, "y": 300, "replicas": 1 }], "edges": [["users", "rl"], ["rl", "lb"], ["lb", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]], "decisions": ["Admit 6,000 a second: six app servers serve 7,200, so admitted fans get fast answers while the rest are told to retry in a fraction of a millisecond.", "Seat maps from Redis: at a 90% hit rate the database sees about 570 seat-map reads a second at the admitted rate, plus about 300 bookings.", "Bookings go straight to Postgres in the request, using UPDATE seats SET holder = ? WHERE id = ? AND holder IS NULL. Only one buyer's update succeeds.", "A read replica: if the primary dies, it is promoted after about 15 seconds, while Redis keeps answering most seat-map reads."], "tradeoffs": ["Short seat holds (a few minutes) let a buyer finish payment without losing the seat, but abandoned holds must expire and return seats to the map.", "The cached seat map can be a second stale, so a fan may click a seat that was just taken. The conditional update catches it and the page refreshes.", "A real waiting room hands out places in line; the simulator only models the admission rate."], "flow": [{ "node": "users", "say": "A fan opens the seat map for the tour's opening night." }, { "node": "rl", "say": "Within the admission rate: through. Over it: told to retry, at once." }, { "node": "app", "say": "The app server asks Redis for the seat map." }, { "node": "cache", "say": "Hit: the map comes back from memory. A miss falls through to Postgres." }, { "node": "app", "say": "The fan clicks F12. The app writes the hold directly." }, { "node": "db", "say": "Postgres applies the conditional update; only the first buyer's succeeds. The answer confirms the seat." }] }, "alt": [{ "name": "Gateway with a limiter and a sharded store", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "gw", "kind": "gateway", "x": 240, "y": 280 }, { "id": "rl", "kind": "ratelimit", "x": 390, "y": 280, "cap": 6e3 }, { "id": "app", "kind": "app", "x": 560, "y": 280, "n": 7 }, { "id": "cache", "kind": "cache", "x": 740, "y": 160, "hit": 0.9 }, { "id": "db", "kind": "sql", "x": 900, "y": 300, "replicas": 1, "shards": 2 }], "edges": [["users", "gw"], ["gw", "rl"], ["rl", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]] }], "bad": [{ "name": "Queue the bookings", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "rl", "kind": "ratelimit", "x": 240, "y": 280, "cap": 6e3 }, { "id": "lb", "kind": "lb", "x": 390, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 560, "y": 280, "n": 6 }, { "id": "cache", "kind": "cache", "x": 740, "y": 160, "hit": 0.9 }, { "id": "q", "kind": "queue", "x": 740, "y": 400 }, { "id": "wk", "kind": "worker", "x": 880, "y": 400, "n": 2 }, { "id": "db", "kind": "sql", "x": 900, "y": 220, "replicas": 1 }], "edges": [["users", "rl"], ["rl", "lb"], ["lb", "app"], ["app", "cache"], ["app", "q"], ["cache", "db"], ["q", "wk"], ["wk", "db"]] }, { "name": "No admission limit", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 300, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 560, "y": 280, "n": 6 }, { "id": "cache", "kind": "cache", "x": 740, "y": 160, "hit": 0.9 }, { "id": "db", "kind": "sql", "x": 900, "y": 300, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]] }, { "name": "No replica to fail over to", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "rl", "kind": "ratelimit", "x": 240, "y": 280, "cap": 6e3 }, { "id": "lb", "kind": "lb", "x": 390, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 560, "y": 280, "n": 6 }, { "id": "cache", "kind": "cache", "x": 740, "y": 160, "hit": 0.9 }, { "id": "db", "kind": "sql", "x": 900, "y": 300 }], "edges": [["users", "rl"], ["rl", "lb"], ["lb", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]] }] }, { "id": "local-reviews-build", "title": "Build nearby places and reviews", "level": "medium", "order": 104, "source": "lesson", "minutes": 40, "experience": ["entry", "mid"], "topics": ["Read-heavy APIs", "Cache warm-up", "Zone failure"], "concepts": ["caching", "replication", "geospatial", "fault tolerance"], "lessons": ["problem:local-reviews", "concept:caching", "concept:geospatial"], "brief": "You walked through nearby places and reviews in the lesson. Now build it yourself. People search for places near them and read reviews: 8,000 requests a second normally, 20,000 at lunchtime. Only three requests in a hundred write anything (a review or a rating). The cache does most of the work, which raises the question the lesson asked: what happens on the morning the cache restarts empty, or when a whole availability zone goes dark?", "functional": ["Search for places near a location.", "Read a place's details, rating and reviews.", "Post a review and a rating."], "nonfunctional": ["Searches and pages are fast: p95 under 120 ms.", "The lunchtime peak of 20,000 a second is served.", "When the cache restarts empty, at least 99% of requests still succeed while it warms up.", "Losing an availability zone costs no more than 5% of requests, including the 15 seconds a database failover takes.", "Every review is stored durably."], "limits": "The simulator checks capacity, cache warm-up, zone loss, latency and cost. It does not model the geohash index itself or rating aggregation; see the Geospatial lesson for how nearby search works.", "hints": ["Ninety-seven requests in a hundred are reads of data that changes rarely. Where should they be answered?", "Now imagine the cache empty: every read reaches the database for a while. How much read capacity would the database need then?", "Read replicas multiply read capacity, and they double as standbys.", "A zone failure takes a third of every group. A group of one or two loses everything or half."], "traffic": { "rps": 8e3, "peak": 2e4, "spike": 3e4, "reads": 0.97, "storage": "About 50 million places and 500 million reviews at about 1 KB each: around 500 GB.", "p95": 120, "p99": 350, "availability": "99.9%", "budget": 6e3 }, "check": [{ "id": "fast", "label": "Searches and pages answer in 120 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 120, "fix": "Answer reads from a cache, and keep every tier on the path under about 80% busy." }, { "id": "peak-avail", "label": "99.9% of requests succeed at the 20,000 a second lunchtime peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Size every tier for lunchtime, not for the average." }, { "id": "cached", "label": "At least 85% of reads are answered by a cache", "scen": "normal", "metric": "reads_cached", "op": ">=", "value": 0.85, "fix": "Put a cache in front of the database on the read path, with a high hit rate for hot places." }, { "id": "cold", "label": "99% of requests succeed while an empty cache warms up", "scen": "cold", "metric": "avail", "op": ">=", "value": 99, "fix": "With a cold cache every read reaches the database. Give it enough read capacity, with replicas, to survive the warm-up." }, { "id": "zone", "label": "95% of requests succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 95, "fix": "Run three or more instances in every group and keep spare capacity, so losing a third still carries the load." }, { "id": "stored", "label": "Every review is stored in a database", "scen": "normal", "metric": "writes_stored", "op": ">=", "value": 0.999, "fix": "Wire the app servers to a database for writes." }, { "id": "budget", "label": "Costs no more than $6,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 6e3, "fix": "Many idle instances cost money; check which tiers sit at low utilisation." }], "reference": { "summary": "A load balancer spreads requests over app servers that answer place pages and nearby searches from a three-node Redis cluster. Postgres stores places and reviews, with read replicas sized so the database survives a cold cache on its own.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "People nearby" }, { "id": "lb", "kind": "lb", "x": 240, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 420, "y": 280, "n": 27 }, { "id": "cache", "kind": "cache", "x": 620, "y": 160, "n": 3, "hit": 0.92 }, { "id": "db", "kind": "sql", "x": 820, "y": 300, "replicas": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]], "decisions": ["Redis answers about 92% of reads: places and reviews change rarely, so a five-minute expiry keeps pages fresh enough.", "Three read replicas give the database 16,000 reads a second: enough to carry normal traffic alone while the cache warms up after a restart.", "Twenty-seven app servers carry the 20,000 lunchtime peak, and still carry normal traffic with a third of them lost to a zone failure.", "Three Redis nodes: a zone failure costs one, and the other two keep serving."], "tradeoffs": ["More replicas cost more every day to protect a rare event. Warming the cache before sending traffic (replaying hot keys) is the cheaper alternative, but needs care.", "A longer cache expiry raises the hit rate and lowers cost, but new reviews take longer to appear.", "Sharding by region would scale writes further; at 240 writes a second one primary is plenty."], "flow": [{ "node": "users", "say": "Someone searches for coffee near them." }, { "node": "lb", "say": "The load balancer picks an app server." }, { "node": "app", "say": "The app server turns the location into a geohash cell and asks Redis for that cell's places." }, { "node": "cache", "say": "Hit for a busy area. A miss falls through to Postgres." }, { "node": "db", "say": "A replica answers the miss, and the result is put back into Redis." }] }, "alt": [{ "name": "A NoSQL store behind the cache", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 240, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 420, "y": 280, "n": 27 }, { "id": "cache", "kind": "cache", "x": 620, "y": 160, "n": 3, "hit": 0.9 }, { "id": "db", "kind": "nosql", "x": 820, "y": 300, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]] }], "bad": [{ "name": "Cache in front of a lone primary", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 240, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 420, "y": 280, "n": 27 }, { "id": "cache", "kind": "cache", "x": 620, "y": 160, "n": 3, "hit": 0.92 }, { "id": "db", "kind": "sql", "x": 820, "y": 300 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]] }, { "name": "Just enough servers", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 240, "y": 280 }, { "id": "app", "kind": "app", "x": 420, "y": 280, "n": 18 }, { "id": "cache", "kind": "cache", "x": 620, "y": 160, "hit": 0.92 }, { "id": "db", "kind": "sql", "x": 820, "y": 300, "replicas": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]] }, { "name": "Replicas instead of a cache", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 240, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 420, "y": 280, "n": 27 }, { "id": "db", "kind": "sql", "x": 820, "y": 300, "replicas": 6 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "db"]] }] }, { "id": "news-feed", "title": "Design a social news feed", "level": "hard", "order": 21, "minutes": 50, "experience": ["senior"], "topics": ["Fan-out on write", "Timeline cache", "Async workers"], "concepts": ["fan-out", "caching", "queues"], "lessons": ["problem:news-feed", "concept:queues", "concept:caching", "concept:pubsub"], "brief": "People open a social app and see a feed of recent posts from the friends and pages they follow. Feeds are read 50,000 times a second, 100,000 at the evening peak. About 3% of requests are new posts, and each post must appear in the feeds of everyone who follows its author: 200 followers on average. Design the system that builds and serves these feeds. A post may take a few seconds to reach every follower, but opening the feed must stay fast, and a burst of posting (a big game ends, everyone posts at once) must not take the feed down.", "functional": ["Publish a post.", "Show a user the newest posts from everyone they follow, newest first.", "A new post reaches every follower's feed within about a minute, even during a burst."], "nonfunctional": ["Opening the feed is fast: p95 under 150 ms.", "The 100,000 a second peak is served.", "A posting burst to 150,000 requests a second loses almost nothing, and the copies catch up within a minute.", "Every post is written to a durable log before it is copied anywhere.", "Losing an availability zone costs no more than 3% of requests."], "limits": "The simulator multiplies every write a server sends to a database or cache by the average fan-out (200). It does not model individual follower counts, so a celebrity with 50 million followers is not simulated here: the reference explains the hybrid model for them, and the Twitter-style timeline challenge tests it with hot keys. The model also does not make a fan-out job slower than a single write.", "hints": ["Each post becomes 200 timeline writes. At the peak that is 3,000 posts a second, so how many writes a second reach wherever timelines live?", "If the app servers copy every post themselves, a burst of posts turns straight into a burst of timeline writes. What can stand between them so the copying happens at a steady pace?", "Workers that take posts from a log write at most their own capacity × 200 timeline entries a second. Size the timeline store for that, not for the burst.", "Feeds are read far more than they are written. Where should a feed read be answered from?"], "traffic": { "rps": 5e4, "peak": 1e5, "spike": 15e4, "reads": 0.97, "fanout": 200, "storage": "About 500 million users. Each timeline keeps the newest 800 post ids with a short summary of each, about 3 TB in memory across a cluster. Posts are kept in the log for 30 days and archived after that.", "p95": 150, "p99": 400, "availability": "99.95%", "budget": 22e3 }, "reported": [{ "company": "Meta", "asked": "Design a social network's home feed (the question named Facebook's).", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports", "url": "https://igotanoffer.com/blogs/tech/meta-system-design-interview", "date": "", "confidence": "high" }, { "company": "Meta", "asked": "Design the home feed of a photo app (the question named Instagram's).", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports", "url": "https://igotanoffer.com/blogs/tech/meta-system-design-interview", "date": "", "confidence": "medium" }], "check": [{ "id": "fast", "label": "The feed opens in 150 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 150, "fix": "Answer feed reads from precomputed timelines in memory, and keep that cluster well under its limit even with the fan-out writes." }, { "id": "logged", "label": "Every post goes through a durable log before it is copied", "scen": "normal", "metric": "writes_queued", "op": ">=", "value": 0.99, "fix": "Send posts from the app servers to a queue or Kafka log, and let workers do the copying into timelines." }, { "id": "peak", "label": "99.95% of requests succeed at the 100,000 a second peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.95, "fix": "At the peak, 3,000 posts a second become 600,000 timeline writes. The timeline cluster must hold that plus the reads." }, { "id": "burst", "label": "99.5% of requests succeed during a posting burst", "scen": "spike", "metric": "avail", "op": ">=", "value": 99.5, "fix": "If servers copy posts themselves, the burst becomes a storm of timeline writes. Put a log between them so workers copy at their own pace." }, { "id": "catchup", "label": "Copies left after the burst are written within 60 seconds", "scen": "spike", "metric": "drain_s", "op": "<=", "value": 60, "fix": "Workers must copy faster than posts arrive normally, with enough spare to clear the pile the burst left." }, { "id": "zone", "label": "97% of requests succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 97, "fix": "Three or more of every part, with spare capacity for a third of them to be gone." }, { "id": "budget", "label": "Costs no more than $22,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 22e3, "fix": "Size workers for the posting rate, not the reading rate, and keep the timeline cluster no bigger than the copies need." }], "reference": { "summary": "Fan-out on write. App servers read feeds from a Redis timeline cluster and put new posts on a Kafka log. Workers take posts from the log and copy each post id into every follower's timeline, at a pace the cluster can take.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Members" }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 130 }, { "id": "tl", "kind": "cache", "x": 620, "y": 140, "n": 10, "hit": 0.97, "label": "Timelines" }, { "id": "log", "kind": "kafka", "x": 620, "y": 420, "n": 3, "label": "New posts" }, { "id": "fan", "kind": "worker", "x": 840, "y": 420, "n": 12, "label": "Fan-out workers" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "tl"], ["app", "log"], ["log", "fan"], ["fan", "tl"]], "decisions": ["Timelines are precomputed: opening the feed is one read from memory. If a Redis node is lost, its timelines are rebuilt from the post log as members come back.", "Posts go to a Kafka log first. The author gets an answer once the post is in the log; copying it to 200 followers happens after.", "Twelve fan-out workers copy at most 3,600 posts a second, so the timeline cluster never sees more than 720,000 copy writes a second, however hard people post. A burst waits in the log for a few seconds instead.", "Ten Redis nodes: room for the capped copies plus the reads at the burst, and for normal traffic with a third of them gone."], "tradeoffs": ["Fan-out on write makes reads cheap and writes expensive: 200 copies of every post. Fan-out on read (gather posts when the feed opens) is the opposite, and wins for accounts with millions of followers.", "Most real systems are hybrid: copy posts from ordinary accounts, and merge posts from celebrities at read time, so one celebrity post does not create 50 million writes.", "Timelines in memory are fast but costly. Keeping only the newest 800 ids per user bounds the memory; older posts are fetched from the store on scroll."], "flow": [{ "node": "users", "say": "A member opens the app." }, { "node": "app", "say": "An app server reads that member's timeline: a list of post ids." }, { "node": "tl", "say": "Redis returns the newest posts in under a millisecond." }, { "node": "log", "say": "Another member posts. The app server appends it to the log and answers." }, { "node": "fan", "say": "A worker reads the post and writes its id into each of the author's 200 followers' timelines." }] }, "alt": [{ "name": "A plain queue instead of Kafka", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 130 }, { "id": "tl", "kind": "cache", "x": 620, "y": 140, "n": 10, "hit": 0.97 }, { "id": "q", "kind": "queue", "x": 620, "y": 420, "n": 3 }, { "id": "fan", "kind": "worker", "x": 840, "y": 420, "n": 12 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "tl"], ["app", "q"], ["q", "fan"], ["fan", "tl"]] }], "bad": [{ "name": "App servers copy every post themselves", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 130 }, { "id": "tl", "kind": "cache", "x": 620, "y": 140, "n": 10, "hit": 0.97 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "tl"]] }, { "name": "Too few fan-out workers", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 130 }, { "id": "tl", "kind": "cache", "x": 620, "y": 140, "n": 10, "hit": 0.97 }, { "id": "log", "kind": "kafka", "x": 620, "y": 420, "n": 3 }, { "id": "fan", "kind": "worker", "x": 840, "y": 420, "n": 6 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "tl"], ["app", "log"], ["log", "fan"], ["fan", "tl"]] }] }, { "id": "viral-tweets", "title": "Design the read path for viral posts", "level": "hard", "order": 22, "minutes": 50, "experience": ["senior"], "topics": ["Hot keys", "Edge caching", "Sharded caches"], "concepts": ["hot keys", "cdn", "consistent hashing"], "lessons": ["concept:cdn", "concept:consistent-hashing", "concept:caching", "concept:sharding"], "brief": "A short-post social network serves 300,000 requests a second, 500,000 at the peak; 99% are people reading posts and 1% are new posts, replies and likes. Posts are public. Most of the time traffic is spread over millions of posts, and the single most-read post takes 2% of it. Then a head of state posts something, and for half a minute 40% of all requests are for that one post. Design the read path so the network stays up when that happens.", "functional": ["Read a post by id, with its reply and like counts.", "Publish a post, reply or like.", "A post that suddenly gets a huge share of all reads stays readable."], "nonfunctional": ["Reading a post is fast: p95 under 200 ms.", "The 500,000 a second peak is served.", "When one post takes 40% of all traffic for 30 seconds, 99.5% of requests still succeed.", "The cache cluster stays under 90% busy during the viral moment.", "Losing an availability zone costs no more than 3% of requests."], "limits": "The simulator puts the hottest key's share of traffic on the one shard or cache node that holds it, and leaves a CDN unaffected because every edge keeps its own copy. It does not model per-key expiry at the edge or the like counter itself; the reference explains how counts are batched so a viral post's likes do not all write to one row.", "hints": ["A Redis cluster spreads keys over nodes by hashing. Where does every request for the viral post land, however many nodes you add?", "With 40% of 300,000 requests on one key, how many requests a second reach the single node that holds it? Compare with 100,000.", "Public posts can be cached for a few seconds at the edge. A CDN keeps a copy in every location, so no single machine holds the hot key.", "Whatever the edge does not answer still lands on your servers and the cluster behind them. Size those for the misses."], "traffic": { "rps": 3e5, "peak": 5e5, "spike": 6e5, "reads": 0.99, "hot": 0.02, "viral": 0.4, "storage": "About 500 million posts a day at 1 KB: 0.5 TB a day in a sharded key-value store, with recent posts in a Redis cluster.", "p95": 200, "p99": 500, "availability": "99.9%", "budget": 2e4 }, "reported": [{ "company": "Google", "asked": "Design a short-post social network (the question named Twitter).", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/blogs/tech/google-system-design-interview", "date": "2022-11-14", "confidence": "medium" }, { "company": "Meta", "asked": "Design a short-post social network (the question named Twitter).", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports", "url": "https://igotanoffer.com/blogs/tech/meta-system-design-interview", "date": "", "confidence": "medium" }, { "company": "Amazon", "asked": "Design a new short-post social network (the question named Twitter).", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/en/advice/amazon-system-design-interview", "date": "2026-04-30", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Posts load in 200 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 200, "fix": "Answer most reads before they reach your servers, and keep every tier under 80% busy." }, { "id": "peak", "label": "99.9% of requests succeed at the 500,000 a second peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Size servers and the cache cluster for what the edge does not answer at the peak." }, { "id": "viral", "label": "99.5% of requests succeed while one post takes 40% of traffic", "scen": "viral", "metric": "avail", "op": ">=", "value": 99.5, "fix": "The node holding the viral post gets 40% of everything that reaches the cluster. Answer that post before it gets there: at the edge." }, { "id": "hotnode", "label": "The cache cluster stays under 90% busy during the viral moment", "scen": "viral", "metric": "util:cache", "op": "<=", "value": 0.9, "fix": "Adding cache nodes does not split one key. Reduce what reaches the cluster instead." }, { "id": "zone", "label": "97% of requests succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 97, "fix": "Three or more of every part you run yourself, with room for a third of them to be gone." }, { "id": "budget", "label": "Costs no more than $20,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 2e4, "fix": "Every read the edge answers is one your servers do not need capacity for." }], "reference": { "summary": "Public post pages are cached at a CDN for a few seconds, which answers most reads in every location and is not hurt by a hot key. What reaches the origin goes through app servers to a Redis cluster, then a sharded key-value store.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Readers" }, { "id": "cdn", "kind": "cdn", "x": 220, "y": 280, "n": 2, "hit": 0.7 }, { "id": "lb", "kind": "lb", "x": 360, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 520, "y": 280, "n": 150 }, { "id": "cache", "kind": "cache", "x": 700, "y": 160, "n": 6, "hit": 0.9 }, { "id": "store", "kind": "nosql", "x": 880, "y": 300, "n": 6, "label": "Posts" }], "edges": [["users", "cdn"], ["cdn", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "store"]], "decisions": ["A CDN caches each public post page for five seconds. A viral post is the easiest thing in the world for the edge: it is the same bytes for everyone, served from hundreds of locations.", "The Redis cluster holds recent posts. With the edge in front, even 40% of the misses on one node stays far below that node's limit.", "Likes and replies are written through to the key-value store. Counts on a viral post are accumulated in memory and written every second, so one row does not take thousands of writes a second.", "Six Redis nodes and six store nodes: a zone loss leaves four of each, enough for normal traffic."], "tradeoffs": ["Edge caching means a like count can be up to five seconds old. For a public post that is fine; for your own post's notifications it is not, so those bypass the edge.", "An alternative without a CDN is to replicate hot keys: detect them and copy them to every cache node, or keep them in each app server's memory. That needs detection, and the first seconds of a viral moment are the dangerous ones.", "A CDN in front of everything costs money for traffic that would have been cheap anyway. Many sites cache only public pages and send logged-in API calls straight to the origin."], "flow": [{ "node": "users", "say": "A reader opens the viral post." }, { "node": "cdn", "say": "The nearest edge has a copy from two seconds ago and answers." }, { "node": "app", "say": "A miss reaches an app server, which asks Redis." }, { "node": "cache", "say": "The node holding this post answers from memory." }, { "node": "store", "say": "A post that is not in memory is read from its shard." }] }, "alt": [{ "name": "Web servers instead of app servers", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "cdn", "kind": "cdn", "x": 220, "y": 280, "n": 2, "hit": 0.75 }, { "id": "lb", "kind": "lb", "x": 360, "y": 280, "n": 3 }, { "id": "web", "kind": "web", "x": 520, "y": 280, "n": 45 }, { "id": "cache", "kind": "cache", "x": 700, "y": 160, "n": 6, "hit": 0.9 }, { "id": "store", "kind": "nosql", "x": 880, "y": 300, "n": 6 }], "edges": [["users", "cdn"], ["cdn", "lb"], ["lb", "web"], ["web", "cache"], ["cache", "store"]] }], "bad": [{ "name": "A big Redis cluster, no edge", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 240, "y": 280, "n": 12 }, { "id": "app", "kind": "web", "x": 420, "y": 280, "n": 130 }, { "id": "cache", "kind": "cache", "x": 620, "y": 160, "n": 24, "hit": 0.9 }, { "id": "store", "kind": "nosql", "x": 820, "y": 300, "n": 6 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "store"]] }, { "name": "Edge in front, but one cache node", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "cdn", "kind": "cdn", "x": 220, "y": 280, "n": 2, "hit": 0.7 }, { "id": "lb", "kind": "lb", "x": 360, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 520, "y": 280, "n": 150 }, { "id": "cache", "kind": "cache", "x": 700, "y": 160, "hit": 0.9 }, { "id": "store", "kind": "nosql", "x": 880, "y": 300, "n": 6 }], "edges": [["users", "cdn"], ["cdn", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "store"]] }] }, { "id": "search-engine", "title": "Design the query side of a web search engine", "level": "hard", "order": 23, "minutes": 50, "experience": ["senior", "staff"], "topics": ["Scatter-gather", "Tail latency", "Index replicas"], "concepts": ["search", "sharding", "latency"], "lessons": ["problem:product-search", "concept:search", "concept:latency", "concept:sharding", "concept:caching"], "brief": "A web search engine answers 50,000 queries a second, 100,000 at the peak. Its index of billions of pages is far too large for one machine, so it is split into shards by document: each shard indexes a slice of the pages, and every query must ask every shard and merge the answers. Results must come back fast at the slowest end, not only on average, because one slow shard makes the whole query slow. Popular queries repeat a lot. Design the serving side: from the query arriving to the merged results going back.", "functional": ["Answer a text query with the ten best pages, merged from every index shard.", "Repeat queries can be answered from a cache of recent results."], "nonfunctional": ["Queries are fast at the tail: p99 under 150 ms, even while the results cache is empty.", "The 100,000 a second peak is served.", "When the results cache restarts empty, 99% of queries still succeed.", "Losing an availability zone costs no more than 2% of queries."], "limits": "The search index asks one copy of every shard for each query and waits for the slowest, so query capacity grows with copies, not shards, and the tail grows with shards. It does not model ranking, partial results (answering without a slow shard) or hedged requests; the reference explains both as the next step.", "hints": ["Every query visits every shard. Does adding shards add query capacity here? What does?", "A query waits for the slowest of its shards. With 32 shards, how often does at least one of them have a bad moment?", "Fewer, larger shards keep the fan-out small; more copies of the whole index add capacity.", "A query cache cuts the load, but plan for the moment it is empty."], "traffic": { "rps": 5e4, "peak": 1e5, "spike": 12e4, "reads": 0.999, "scatter": true, "storage": "An inverted index of about 50 billion pages: hundreds of terabytes, split into shards by document and copied for capacity.", "p95": 100, "p99": 150, "availability": "99.95%", "budget": 7e4 }, "reported": [{ "company": "Google", "asked": "Design a web search engine.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/blogs/tech/google-system-design-interview", "date": "2022-11-14", "confidence": "medium" }], "check": [{ "id": "tail", "label": "Queries finish in 150 ms or less at p99 while the results cache is empty", "scen": "cold", "metric": "p99", "op": "<=", "value": 150, "fix": "The slowest shard sets every query's time. Keep each index node lightly loaded and the number of shards a query must wait for small." }, { "id": "peak", "label": "99.95% of queries succeed at the 100,000 a second peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.95, "fix": "Every miss asks every shard, so the index needs enough copies to take all the misses at the peak." }, { "id": "cold", "label": "99% of queries succeed while the results cache warms up", "scen": "cold", "metric": "avail", "op": ">=", "value": 99, "fix": "With an empty cache, every query reaches the index. Give it room for that, not only for the misses." }, { "id": "index", "label": "The index stays under 70% busy at the peak", "scen": "peak", "metric": "util:search", "op": "<=", "value": 0.7, "fix": "Above about 70% busy, waiting time climbs fast, and the slowest of many shards climbs faster. Add copies of the index." }, { "id": "zone", "label": "98% of queries succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 98, "fix": "Spread copies of every shard across zones, with room for a third of them to be gone." }, { "id": "budget", "label": "Costs no more than $70,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 7e4, "fix": "Index copies are the expensive part. Size them for the empty-cache case, and keep shards few so you need fewer copies for the tail." }], "reference": { "summary": "A query cache answers repeat queries. Misses go from the query servers to a search index split into 4 shards, with 48 copies of each shard so that even with the cache empty every machine stays near 50% busy, so the slowest of four is still quick.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Searchers" }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 140, "label": "Query servers" }, { "id": "qc", "kind": "cache", "x": 600, "y": 160, "n": 6, "hit": 0.6, "label": "Results cache" }, { "id": "idx", "kind": "search", "x": 800, "y": 300, "n": 48, "shards": 4, "label": "Index" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "qc"], ["qc", "idx"]], "decisions": ["Four shards, not more: every query waits for the slowest of them, so fewer shards means a shorter tail. Each shard is large, which is why each machine holds one shard of the index on fast disks.", "48 copies of every shard, 192 index machines in all: each query asks all four shards, so query capacity comes from copies, not from more shards.", "A results cache with a 60% hit rate removes most of the load from the index, but the index is sized to survive the cache being empty.", "Index machines run well below 70% at the peak. Waiting time grows as 1 ÷ (1 − busy), and the slowest of four samples from that grows faster."], "tradeoffs": ["Sharding by document makes adding pages easy (any shard can take them) but makes every query visit every shard. Sharding by term makes a query visit only the shards for its words, but popular words become hot shards.", "Real engines cut the tail with hedged requests (ask a second copy if the first is slow) and partial results (answer without a shard that is late). Both trade a little quality or extra load for a much shorter tail.", "More copies cost money every hour of the day to keep the tail short at the peak."], "flow": [{ "node": "users", "say": 'Someone searches "rain boots".' }, { "node": "app", "say": "A query server checks the results cache." }, { "node": "qc", "say": "A popular query is answered from the cache." }, { "node": "idx", "say": "A miss goes to all four shards; each returns its best pages, and the query server merges them once the slowest has answered." }] }, "alt": [{ "name": "More copies, more headroom", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 140 }, { "id": "qc", "kind": "cache", "x": 600, "y": 160, "n": 6, "hit": 0.5 }, { "id": "idx", "kind": "search", "x": 800, "y": 300, "n": 56, "shards": 4 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "qc"], ["qc", "idx"]] }], "bad": [{ "name": "Many small shards, few copies", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 140 }, { "id": "qc", "kind": "cache", "x": 600, "y": 160, "n": 6, "hit": 0.6 }, { "id": "idx", "kind": "search", "x": 800, "y": 300, "n": 20, "shards": 16 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "qc"], ["qc", "idx"]] }, { "name": "Sized for the misses only", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 140 }, { "id": "qc", "kind": "cache", "x": 600, "y": 160, "n": 6, "hit": 0.6 }, { "id": "idx", "kind": "search", "x": 800, "y": 300, "n": 30, "shards": 4 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "qc"], ["qc", "idx"]] }] }, { "id": "kv-store", "title": "Design a distributed key-value store", "level": "hard", "order": 24, "minutes": 55, "experience": ["senior", "staff"], "topics": ["Partitioning", "Key skew", "Node failure"], "concepts": ["consistent hashing", "replication", "hot keys"], "lessons": ["concept:consistent-hashing", "concept:sharding", "concept:replication", "concept:cap"], "brief": "Build the key-value store that other teams at a large company keep their data in: get a value by key, put a value by key. It takes 100,000 requests a second, 200,000 at the peak; one in five is a write. Keys are not equally popular: normally the busiest key gets 5% of all traffic, and when a product goes viral one key can take 25% for half a minute. Machines die every day, so losing a node, or a whole zone, must not lose data or stop the service.", "functional": ["get(key) returns the latest value written for that key.", "put(key, value) stores a value durably before it is acknowledged.", "Keys are spread over the nodes so the cluster can grow."], "nonfunctional": ["Gets and puts are fast: p95 under 60 ms, including the trip from the caller.", "The 200,000 a second peak is served.", "When one key takes 25% of traffic, 99.9% of requests still succeed and the store stays under 85% busy.", "Losing a node or an availability zone costs almost nothing."], "limits": "The simulator spreads keys over a NoSQL cluster's nodes by hash and puts the hottest key's share on one node. It does not model replication factor, quorum reads and writes, or hinted handoff; the reference explains how N = 3, W = 2, R = 2 keeps data safe when a node dies, and the interview answer should cover it.", "hints": ["With 20 nodes and an even spread, each node gets 5% of the traffic. What does the node holding a key with 25% of all traffic get?", "Adding nodes shrinks everyone else's share, not the hot key's. Work out the most traffic the cluster can take when one key has 25%.", "Reads of a hot key are the easiest thing to cache: the same value, asked for again and again. A cache node can take far more than a store node.", "Writes cannot be cached away. Leave room for them on the hottest node."], "traffic": { "rps": 1e5, "peak": 2e5, "spike": 24e4, "reads": 0.8, "hot": 0.05, "viral": 0.25, "storage": "About 20 TB of values, three copies of each on different nodes in different zones.", "p95": 60, "p99": 150, "availability": "99.99%", "budget": 16e3 }, "reported": [{ "company": "Meta", "asked": "Build a database that stores values by key.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports", "url": "https://igotanoffer.com/blogs/tech/meta-system-design-interview", "date": "", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Gets and puts take 60 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 60, "fix": "Keep the hottest node well below its limit: waiting time there sets the tail for everyone whose key it holds." }, { "id": "peak", "label": "99.99% of requests succeed at the 200,000 a second peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.99, "fix": "At the peak the node holding the busiest key gets 5% of everything plus its even share. Size for that node, not the average." }, { "id": "viral", "label": "99.9% of requests succeed while one key takes 25% of traffic", "scen": "viral", "metric": "avail", "op": ">=", "value": 99.9, "fix": "More store nodes cannot split one key. Answer that key's reads from memory in front of the store." }, { "id": "hot", "label": "The store stays under 85% busy while one key takes 25% of traffic", "scen": "viral", "metric": "util:nosql", "op": "<=", "value": 0.85, "fix": "Writes to the hot key still reach its node. Leave room for them after the reads are cached." }, { "id": "node", "label": "99.9% of requests succeed when a store node dies", "scen": "dbfail", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Run three or more nodes so a dead one only takes its share, and keep enough spare on the rest." }, { "id": "zone", "label": "99% of requests succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99, "fix": "A zone takes a third of every group with it. Plan the cluster so two thirds of it can carry normal traffic." }, { "id": "budget", "label": "Costs no more than $16,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 16e3, "fix": "Store nodes are the expensive part, and past a point they do not help with a hot key at all." }], "reference": { "summary": "Clients go through stateless request routers to a 12-node store, with a Redis cluster in front that answers repeated gets. The cache takes the hot key's reads, so the hottest store node only carries its writes and a fair share of the rest.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Services" }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 5 }, { "id": "router", "kind": "web", "x": 400, "y": 280, "n": 75, "label": "Routers" }, { "id": "cache", "kind": "cache", "x": 600, "y": 160, "n": 6, "hit": 0.85, "label": "Read cache" }, { "id": "store", "kind": "nosql", "x": 800, "y": 300, "n": 12, "label": "Store nodes" }], "edges": [["users", "lb"], ["lb", "router"], ["router", "cache"], ["cache", "store"]], "decisions": ["Consistent hashing with virtual nodes places keys on a ring, so adding a node moves only a twelfth of the keys.", "Each value is copied to three nodes in three zones. A put is acknowledged after two copies are written, a get reads two and takes the newer, so a single dead node loses nothing.", "A Redis cluster answers 85% of gets. The viral key's reads stop there, which is why the hottest store node survives the viral moment.", "Twelve store nodes: at 25% on one key, the cluster can take about 48,000 a second, and after the cache it gets less than 40,000."], "tradeoffs": ["A read cache means a get can return a value up to its expiry old. Teams that need read-your-writes bypass it, or the router invalidates the key on every put.", "Quorums (W + R > N) give consistent reads at the cost of slower writes. W = 1 is faster but can lose the newest write if that node dies.", "Splitting one hot key (appending a random suffix to it, then reading every suffix) spreads its writes too, but every read of it then costs several lookups."], "flow": [{ "node": "users", "say": 'A service calls get("cart:42").' }, { "node": "router", "say": "A router hashes the key to find its place on the ring." }, { "node": "cache", "say": "If the value was read recently, the cache returns it." }, { "node": "store", "say": "Otherwise two of the three nodes holding the key answer, and the router returns the newer value." }] }, "alt": [{ "name": "Fewer routers, smaller cache", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 5 }, { "id": "router", "kind": "web", "x": 400, "y": 280, "n": 60 }, { "id": "cache", "kind": "cache", "x": 600, "y": 160, "n": 4, "hit": 0.8 }, { "id": "store", "kind": "nosql", "x": 800, "y": 300, "n": 9 }], "edges": [["users", "lb"], ["lb", "router"], ["router", "cache"], ["cache", "store"]] }], "bad": [{ "name": "Thirty store nodes, no cache", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 5 }, { "id": "router", "kind": "web", "x": 400, "y": 280, "n": 75 }, { "id": "store", "kind": "nosql", "x": 800, "y": 300, "n": 30 }], "edges": [["users", "lb"], ["lb", "router"], ["router", "store"]] }, { "name": "Cache in front of a small cluster", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 5 }, { "id": "router", "kind": "web", "x": 400, "y": 280, "n": 75 }, { "id": "cache", "kind": "cache", "x": 600, "y": 160, "n": 6, "hit": 0.85 }, { "id": "store", "kind": "nosql", "x": 800, "y": 300, "n": 3 }], "edges": [["users", "lb"], ["lb", "router"], ["router", "cache"], ["cache", "store"]] }] }, { "id": "messenger", "title": "Design a messaging app", "level": "hard", "order": 25, "minutes": 55, "experience": ["senior"], "topics": ["Write-heavy storage", "Inbox fan-out", "Durability"], "concepts": ["queues", "sharding", "fault tolerance"], "lessons": ["concept:queues", "concept:sharding", "concept:realtime", "problem:chat"], "brief": "A messaging app carries 40,000 requests a second, 80,000 in the evening. Half of them are messages being sent; the other half are phones syncing: fetching what arrived while they were away. A message goes to everyone in its conversation, four people on average including groups, so it is written into four inboxes. Once the sender sees the tick, the message must never be lost: not when a server dies, not when a database node dies, not when a zone goes down.", "functional": ["Send a message to a one-to-one or group conversation.", "Each member's devices fetch the messages they have not seen yet.", "The sender sees a tick once the message is stored safely."], "nonfunctional": ["Sending and syncing are fast: p95 under 150 ms.", "Every message passes through a durable log before it is copied into inboxes.", "A slow inbox store for 30 seconds delays delivery but loses nothing, and catches up within a minute.", "Losing an app server, a database node or a whole zone costs almost nothing."], "limits": "The simulator multiplies each message by four inbox writes and checks capacity, buffering and failures. The live connection that pushes a message to an online phone is the subject of the live message delivery challenge, which uses the WebSocket gateway. This one does not model message order within a conversation or end-to-end encryption; the reference explains both, and they belong in the interview answer.", "hints": ["Half the traffic is sends, and each send becomes four inbox writes. How many writes a second does the inbox store take at the evening peak?", "What must be true before the sender sees the tick? Where is the message safe at that moment?", "If the copying into inboxes runs behind for 30 seconds, where do the messages wait, and how fast must the copying be to catch up in a minute?", "Phones syncing read recent messages again and again. What can answer those reads before the store?"], "traffic": { "rps": 4e4, "peak": 8e4, "spike": 1e5, "reads": 0.5, "fanout": 4, "storage": "About 1.7 billion messages a day at 200 bytes, four inbox copies each: about 1.4 TB a day, kept on the server until every device has fetched it.", "p95": 150, "p99": 400, "availability": "99.99% of messages delivered", "budget": 2e4 }, "reported": [{ "company": "Meta", "asked": "Design a messaging app (the question named Facebook Messenger and WhatsApp).", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports", "url": "https://igotanoffer.com/blogs/tech/meta-system-design-interview", "date": "", "confidence": "high" }, { "company": "Meta", "asked": "Design one-to-one chat inside a social network (the question named Facebook Chat).", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports", "url": "https://igotanoffer.com/blogs/tech/meta-system-design-interview", "date": "", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Sends and syncs take 150 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 150, "fix": "Acknowledge a send once it is in the log, and answer syncs from memory where you can." }, { "id": "logged", "label": "Every message goes through a durable log before it is copied", "scen": "normal", "metric": "writes_queued", "op": ">=", "value": 0.99, "fix": "Put sends on a replicated log and acknowledge from there; workers copy messages into inboxes." }, { "id": "behind", "label": "After the inbox copying slows for 30 seconds, it catches up within 60 seconds", "scen": "backlog", "metric": "drain_s", "op": "<=", "value": 60, "fix": "Copy workers need real spare capacity above the normal send rate, or a pile never shrinks." }, { "id": "server", "label": "99.99% of requests succeed when an app server dies", "scen": "appfail", "metric": "avail", "op": ">=", "value": 99.99, "fix": "Run enough app servers and workers that losing one of each leaves room." }, { "id": "node", "label": "99.9% of requests succeed when a store node dies", "scen": "dbfail", "metric": "avail", "op": ">=", "value": 99.9, "fix": "A store of three or more nodes loses only one; it needs spare capacity for the four inbox copies of every message." }, { "id": "zone", "label": "99% of requests succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99, "fix": "A third of every group goes with the zone. Size the store, the log and the workers for two thirds." }, { "id": "budget", "label": "Costs no more than $20,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 2e4, "fix": "The inbox store does four writes per message; everything else is sized for one." }], "reference": { "summary": "App servers append each message to a Kafka log and acknowledge. Copy workers read the log and write the message into each member's inbox in a sharded store. Phones sync through a cache of recent inbox entries.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Phones" }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 4 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 60 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 3, "hit": 0.8, "label": "Recent messages" }, { "id": "log", "kind": "kafka", "x": 600, "y": 420, "n": 3, "label": "Message log" }, { "id": "copy", "kind": "worker", "x": 780, "y": 420, "n": 110, "label": "Copy workers" }, { "id": "inbox", "kind": "nosql", "x": 900, "y": 260, "n": 9, "label": "Inboxes" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "log"], ["cache", "inbox"], ["log", "copy"], ["copy", "inbox"]], "decisions": ['The tick means "in the log": Kafka keeps three copies in three zones, so a message acknowledged is a message that survives any single failure.', "Inboxes are sharded by user id, so one phone's sync reads one shard. Each message is written once per member.", "110 copy workers can take 33,000 messages a second against 20,000 normally, so after a slow spell they clear the pile in seconds, and two thirds of them still keep up after a zone loss.", "A small cache of recent inbox entries answers most syncs: phones ask for the last few minutes, which is exactly what was just written."], "tradeoffs": ["Writing a message into every member's inbox makes sync a single read, but a group of 1,000 makes 1,000 writes. Large groups are better stored once per conversation and read by members.", "Online recipients get the message pushed over their open connection straight from the log; the inbox is for devices that were offline. That push path is not in this model.", "Kafka partitions by conversation id keep messages in order within a conversation, at the cost of one busy conversation being limited to one partition's speed."], "flow": [{ "node": "users", "say": 'Ana sends "on my way" to a group of four.' }, { "node": "app", "say": "An app server appends it to the message log." }, { "node": "log", "say": "Three copies are written; Ana sees the tick." }, { "node": "copy", "say": "A copy worker writes it into all four members' inboxes." }, { "node": "cache", "say": "Ben's phone syncs and finds it among the recent messages." }] }, "alt": [{ "name": "A queue and fewer, busier workers", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 4 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 60 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 3, "hit": 0.7 }, { "id": "q", "kind": "queue", "x": 600, "y": 420, "n": 3 }, { "id": "copy", "kind": "worker", "x": 780, "y": 420, "n": 100 }, { "id": "inbox", "kind": "nosql", "x": 900, "y": 260, "n": 9 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "q"], ["cache", "inbox"], ["q", "copy"], ["copy", "inbox"]] }], "bad": [{ "name": "App servers write inboxes directly", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 4 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 60 }, { "id": "inbox", "kind": "nosql", "x": 900, "y": 260, "n": 9 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "inbox"]] }, { "name": "Copy workers sized for normal traffic", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 4 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 60 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 3, "hit": 0.8 }, { "id": "log", "kind": "kafka", "x": 600, "y": 420, "n": 3 }, { "id": "copy", "kind": "worker", "x": 780, "y": 420, "n": 70 }, { "id": "inbox", "kind": "nosql", "x": 900, "y": 260, "n": 9 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "log"], ["cache", "inbox"], ["log", "copy"], ["copy", "inbox"]] }] }, { "id": "cloud-drive", "title": "Design a cloud drive for files and sharing", "level": "hard", "order": 26, "minutes": 55, "experience": ["senior"], "topics": ["Metadata vs file bytes", "Signed URLs", "Sharded metadata"], "concepts": ["object storage", "sharding", "replication"], "lessons": ["problem:file-sync", "concept:object-storage", "concept:sharding", "concept:replication"], "brief": "People keep their files in a cloud drive and sync them between laptop, phone and the web. The service takes 60,000 requests a second, 120,000 on weekday mornings. Half of them are about metadata: listing folders, checking what changed, renaming, sharing. The other half move file contents up or down. Three in ten requests change something. Files must never be lost, metadata must stay correct when a database dies, and the servers that run your code should not have to carry gigabytes of file contents.", "functional": ["Upload and download files of any size.", "List folders, rename, move and share; see what changed since the last sync.", "A change made on one device shows up on the others."], "nonfunctional": ["Metadata calls are fast: p95 under 200 ms.", "The 120,000 a second morning peak is served.", "Every change reaches durable storage.", "File contents do not pass through the app servers.", "When database primaries fail or a zone is lost, only metadata writes wait for the 15-second failover: at least 92% of all requests still succeed."], "limits": "The simulator splits traffic evenly between the wires that leave Users, so a design with one wire to the API and one to object storage sends half of the requests each way, matching this brief. It does not model chunking, deduplication or sync conflicts; the reference explains 4 MB chunks with content hashes, and how conflicts are kept as two copies.", "hints": ["If uploads go through your app servers, every byte of every file passes through machines that cost $70 each. What can the client talk to directly, once it has permission?", "A signed URL lets a phone upload straight to object storage for a few minutes. Your servers only hand out the URL and record the metadata.", "Three in ten metadata calls are writes. How many writes a second does the metadata database take at the peak, and how much can one primary take?", "Metadata belongs to a user, so it splits cleanly by user id. Each shard then needs its own replica for failover."], "traffic": { "rps": 6e4, "peak": 12e4, "spike": 15e4, "reads": 0.7, "storage": "About 500 million users, 2 PB of files in object storage, 4 MB chunks deduplicated by hash. Metadata is about 20 TB in a sharded SQL database.", "p95": 200, "p99": 500, "availability": "99.95%", "budget": 18e3 }, "reported": [{ "company": "Google", "asked": "Design a cloud drive for storing and sharing files (the question named Google Drive).", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/blogs/tech/google-system-design-interview", "date": "2022-11-14", "confidence": "medium" }, { "company": "Amazon", "asked": "Design a cloud file storage and sync service (the question named Dropbox).", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/en/advice/amazon-system-design-interview", "date": "2026-04-30", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Requests take 200 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 200, "fix": "Answer metadata reads from memory and keep the database shards well under their limit." }, { "id": "peak", "label": "99.95% of requests succeed at the 120,000 a second peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.95, "fix": "At the peak, metadata writes alone are 18,000 a second. One SQL primary takes 4,000." }, { "id": "stored", "label": "Every change reaches durable storage", "scen": "normal", "metric": "writes_stored", "op": ">=", "value": 0.999, "fix": "File contents belong in object storage and metadata changes in a database. Nothing should stop at a cache or a server." }, { "id": "bypass", "label": "No more than 40,000 requests a second reach the app servers", "scen": "normal", "metric": "reach:app", "op": "<=", "value": 4e4, "fix": "Let devices move file contents straight to and from object storage with signed URLs; the app servers only handle metadata." }, { "id": "dbfail", "label": "92% of requests succeed when the database primaries fail", "scen": "dbfail", "metric": "avail", "op": ">=", "value": 92, "fix": "Every shard needs a replica to promote, and reads answered from the cache keep working during the switch." }, { "id": "zone", "label": "92% of requests succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 92, "fix": "A zone takes a third of every group and may hold a primary. Size for two thirds and rely on the cache during failover." }, { "id": "budget", "label": "Costs no more than $18,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 18e3, "fix": "Object storage is cheap per request; app servers carrying file contents are not." }], "reference": { "summary": "Devices move file contents straight to and from object storage using short-lived signed URLs. App servers handle only metadata: reads through a Redis cache, writes to SQL sharded by user id with a replica per shard.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Devices" }, { "id": "files", "kind": "blob", "x": 300, "y": 460, "n": 2, "label": "File chunks" }, { "id": "lb", "kind": "lb", "x": 240, "y": 200, "n": 3 }, { "id": "app", "kind": "app", "x": 420, "y": 200, "n": 60, "label": "Metadata API" }, { "id": "cache", "kind": "cache", "x": 620, "y": 120, "n": 3, "hit": 0.9 }, { "id": "meta", "kind": "sql", "x": 820, "y": 240, "shards": 6, "replicas": 1, "label": "Metadata" }], "edges": [["users", "lb"], ["users", "files"], ["lb", "app"], ["app", "cache"], ["app", "meta"], ["cache", "meta"]], "decisions": ["File contents never touch the app servers: the API hands out a signed URL valid for 15 minutes, and the device uploads or downloads the chunks itself.", "Files are split into 4 MB chunks named by their content hash. Identical chunks are stored once, and a small edit re-uploads one chunk, not the file.", "Metadata is sharded six ways by user id, so a user's folders live together and a listing is one query. Six primaries take 24,000 writes a second against 18,000 at the peak.", "Each shard has a replica in another zone, promoted when its primary dies; meanwhile the cache keeps answering most reads."], "tradeoffs": ["Shared folders cross users, and so cross shards. Keeping a share's metadata with its owner means other members' listings sometimes ask two shards.", "Signed URLs move load to object storage but make the client do more: retries, chunking and resumption all live in the app.", "Strongly consistent metadata in SQL is simpler to reason about than a NoSQL store, but resharding later is real work. Consistent hashing over many small logical shards makes it easier."], "flow": [{ "node": "users", "say": "A laptop saves a changed file and asks the API where to upload." }, { "node": "app", "say": "The API finds the one changed chunk and returns a signed URL for it." }, { "node": "files", "say": "The laptop uploads 4 MB straight to object storage." }, { "node": "meta", "say": "The API records the new version in the user's shard." }, { "node": "cache", "say": "The phone's next sync check reads the new version from the cache." }] }, "alt": [{ "name": "Downloads through a CDN", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "cdn", "kind": "cdn", "x": 200, "y": 460, "n": 2, "hit": 0.3 }, { "id": "files", "kind": "blob", "x": 380, "y": 460, "n": 2 }, { "id": "lb", "kind": "lb", "x": 240, "y": 200, "n": 3 }, { "id": "app", "kind": "app", "x": 420, "y": 200, "n": 60 }, { "id": "cache", "kind": "cache", "x": 620, "y": 120, "n": 3, "hit": 0.9 }, { "id": "meta", "kind": "sql", "x": 820, "y": 240, "shards": 8, "replicas": 1 }], "edges": [["users", "lb"], ["users", "cdn"], ["cdn", "files"], ["lb", "app"], ["app", "cache"], ["app", "meta"], ["cache", "meta"]] }], "bad": [{ "name": "File contents through the app servers", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 240, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 420, "y": 280, "n": 120 }, { "id": "cache", "kind": "cache", "x": 620, "y": 160, "n": 3, "hit": 0.9 }, { "id": "meta", "kind": "sql", "x": 820, "y": 240, "shards": 6, "replicas": 1 }, { "id": "files", "kind": "blob", "x": 820, "y": 440, "n": 2 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "meta"], ["app", "files"], ["cache", "meta"]] }, { "name": "One metadata primary with replicas", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "files", "kind": "blob", "x": 300, "y": 460, "n": 2 }, { "id": "lb", "kind": "lb", "x": 240, "y": 200, "n": 3 }, { "id": "app", "kind": "app", "x": 420, "y": 200, "n": 60 }, { "id": "cache", "kind": "cache", "x": 620, "y": 120, "n": 3, "hit": 0.9 }, { "id": "meta", "kind": "sql", "x": 820, "y": 240, "replicas": 3 }], "edges": [["users", "lb"], ["users", "files"], ["lb", "app"], ["app", "cache"], ["app", "meta"], ["cache", "meta"]] }] }, { "id": "video-platform", "title": "Design a video sharing platform", "level": "hard", "order": 27, "minutes": 55, "experience": ["senior"], "topics": ["Edge delivery", "Transcoding pipeline", "Origin protection"], "concepts": ["cdn", "object storage", "queues"], "lessons": ["problem:video-streaming", "concept:cdn", "concept:object-storage", "concept:queues"], "brief": "A video platform serves 200,000 requests a second, 400,000 at the evening peak. Half are video segments (a few seconds of video each) and half go to the API: watch pages, search, comments and new uploads. Two in a hundred requests write something, mostly upload chunks and the jobs that follow them, because every uploaded video must be transcoded into several resolutions before it can be watched. Viewers must not notice when the edge network restarts, and a slow transcoding day must not lose uploads.", "functional": ["Watch a video: the player fetches segments in the right resolution.", "Upload a video; it becomes watchable once transcoded.", "Watch pages show the title, channel and counts."], "nonfunctional": ["Watch pages and segments start fast: p95 under 250 ms.", "The 400,000 a second evening peak is served.", "When the edge restarts with empty caches, object storage stays under 90% busy.", "Object storage serves no more than 20,000 requests a second normally.", "After transcoding slows for 30 seconds, the backlog clears within two minutes."], "limits": "The simulator splits traffic evenly between the wires that leave Users, so one wire to the edge and one to the API sends half of the requests each way, matching this brief. A transcode job is modelled as one worker request; real transcoding takes minutes per video, which changes the worker count but not the shape of the design. Adaptive bitrate switching is not modelled; the reference explains it.", "hints": ["Video segments are the same bytes for everyone watching that video. Where should they be served from?", "What reaches object storage when the edge has just restarted and has nothing cached? Size storage for that moment.", "Transcoding is slow, bursty work. Who does it, and where do jobs wait when it falls behind?", "Watch pages are read far more than they change. They can be cached in memory in front of the database."], "traffic": { "rps": 2e5, "peak": 4e5, "spike": 5e5, "reads": 0.98, "storage": "About 500 hours of video uploaded every minute, kept in five resolutions: roughly 1 PB of new video a day in object storage. Metadata is small and lives in SQL.", "p95": 250, "p99": 600, "availability": "99.9%", "budget": 22e3 }, "reported": [{ "company": "Google", "asked": "Design a video sharing platform (the question named YouTube).", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/blogs/tech/google-system-design-interview", "date": "2022-11-14", "confidence": "medium" }, { "company": "Google", "asked": "Decide where to place the servers of a global video platform (the question named YouTube).", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/blogs/tech/google-system-design-interview", "date": "2022-11-14", "confidence": "medium" }, { "company": "Meta", "asked": "Design an app for uploading and sharing videos.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports", "url": "https://igotanoffer.com/blogs/tech/meta-system-design-interview", "date": "", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Requests take 250 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 250, "fix": "Serve segments from the edge and watch pages from memory." }, { "id": "peak", "label": "99.9% of requests succeed at the 400,000 a second peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "At the peak the API half alone is 200,000 a second. Size the servers and the metadata path for it." }, { "id": "cold", "label": "Object storage stays under 90% busy while the edge warms up", "scen": "cold", "metric": "util:blob", "op": "<=", "value": 0.9, "fix": "With an empty edge, every segment request reaches object storage. It needs room for that moment." }, { "id": "origin", "label": "Object storage serves 20,000 requests a second or fewer normally", "scen": "normal", "metric": "reach:blob", "op": "<=", "value": 2e4, "fix": "Put an edge cache in front of the video segments; storage should see only the misses." }, { "id": "behind", "label": "After transcoding slows for 30 seconds, the backlog clears within 120 seconds", "scen": "backlog", "metric": "drain_s", "op": "<=", "value": 120, "fix": "Transcode workers need spare capacity above the upload rate, or a slow spell leaves a pile that never shrinks." }, { "id": "budget", "label": "Costs no more than $22,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 22e3, "fix": "The edge is the cheapest place to serve a segment. App servers are the most expensive." }], "reference": { "summary": "Video segments come from a CDN in front of object storage. The API runs on web servers with a Redis cache over the metadata database. Uploads land in storage; the API queues a transcode job, and a pool of workers writes the results back.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Viewers" }, { "id": "cdn", "kind": "cdn", "x": 240, "y": 460, "n": 2, "hit": 0.95 }, { "id": "store", "kind": "blob", "x": 440, "y": 460, "n": 2, "label": "Video storage" }, { "id": "lb", "kind": "lb", "x": 240, "y": 160, "n": 5 }, { "id": "web", "kind": "web", "x": 420, "y": 160, "n": 75, "label": "API servers" }, { "id": "cache", "kind": "cache", "x": 620, "y": 80, "n": 3, "hit": 0.95 }, { "id": "meta", "kind": "sql", "x": 820, "y": 160, "replicas": 2 }, { "id": "jobs", "kind": "queue", "x": 620, "y": 280, "n": 2, "label": "Transcode jobs" }, { "id": "tx", "kind": "worker", "x": 820, "y": 320, "n": 10, "label": "Transcoders" }], "edges": [["users", "cdn"], ["users", "lb"], ["cdn", "store"], ["lb", "web"], ["web", "cache"], ["web", "jobs"], ["cache", "meta"], ["jobs", "tx"], ["tx", "meta"]], "decisions": ["Segments are cached at the edge with a 95% hit rate, so storage sees one request in twenty. Popular videos are pushed to the edge before they are asked for.", "Two storage instances give 160,000 a second, enough for every segment request while the edge is empty.", "Upload chunks go straight to storage through the edge. The API then queues one transcode job per video, so a burst of uploads waits instead of failing.", "Ten transcoders take 3,000 jobs a second against 2,000 normally; after a slow spell they clear the pile in about fifteen seconds."], "tradeoffs": ["Adaptive bitrate (HLS or DASH) cuts every video into short segments in five resolutions, so the player can switch quality between segments. That multiplies storage by five but keeps playback smooth on bad networks.", "Transcoding only the resolutions people actually watch, on demand, saves a lot of storage for the long tail of unpopular videos, at the cost of a slower first view.", "Running your own edge caches inside internet providers (as the largest platforms do) is cheaper per byte at huge scale but is a business, not a weekend project."], "flow": [{ "node": "users", "say": "A viewer presses play." }, { "node": "web", "say": "The watch page comes from the API, its metadata from the cache." }, { "node": "cdn", "say": "The player fetches 4-second segments from the nearest edge." }, { "node": "store", "say": "A segment the edge has not cached is read from storage once and kept." }, { "node": "jobs", "say": "Elsewhere, a new upload's transcode job waits for a worker." }, { "node": "tx", "say": "A transcoder writes five resolutions and marks the video ready." }] }, "alt": [{ "name": "Kafka for jobs, a lower hit rate, more replicas", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "cdn", "kind": "cdn", "x": 240, "y": 460, "n": 2, "hit": 0.95 }, { "id": "store", "kind": "blob", "x": 440, "y": 460, "n": 2 }, { "id": "lb", "kind": "lb", "x": 240, "y": 160, "n": 5 }, { "id": "web", "kind": "web", "x": 420, "y": 160, "n": 60 }, { "id": "cache", "kind": "cache", "x": 620, "y": 80, "n": 3, "hit": 0.93 }, { "id": "meta", "kind": "sql", "x": 820, "y": 160, "replicas": 3 }, { "id": "jobs", "kind": "kafka", "x": 620, "y": 280, "n": 2 }, { "id": "tx", "kind": "worker", "x": 820, "y": 320, "n": 12 }], "edges": [["users", "cdn"], ["users", "lb"], ["cdn", "store"], ["lb", "web"], ["web", "cache"], ["web", "jobs"], ["cache", "meta"], ["jobs", "tx"], ["tx", "meta"]] }], "bad": [{ "name": "Video straight from storage", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "store", "kind": "blob", "x": 440, "y": 460, "n": 3 }, { "id": "lb", "kind": "lb", "x": 240, "y": 160, "n": 5 }, { "id": "web", "kind": "web", "x": 420, "y": 160, "n": 75 }, { "id": "cache", "kind": "cache", "x": 620, "y": 80, "n": 3, "hit": 0.95 }, { "id": "meta", "kind": "sql", "x": 820, "y": 160, "replicas": 2 }, { "id": "jobs", "kind": "queue", "x": 620, "y": 280, "n": 2 }, { "id": "tx", "kind": "worker", "x": 820, "y": 320, "n": 10 }], "edges": [["users", "store"], ["users", "lb"], ["lb", "web"], ["web", "cache"], ["web", "jobs"], ["cache", "meta"], ["jobs", "tx"], ["tx", "meta"]] }, { "name": "Edge in front of one storage instance, few transcoders", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "cdn", "kind": "cdn", "x": 240, "y": 460, "n": 2, "hit": 0.95 }, { "id": "store", "kind": "blob", "x": 440, "y": 460 }, { "id": "lb", "kind": "lb", "x": 240, "y": 160, "n": 5 }, { "id": "web", "kind": "web", "x": 420, "y": 160, "n": 75 }, { "id": "cache", "kind": "cache", "x": 620, "y": 80, "n": 3, "hit": 0.95 }, { "id": "meta", "kind": "sql", "x": 820, "y": 160, "replicas": 2 }, { "id": "jobs", "kind": "queue", "x": 620, "y": 280, "n": 2 }, { "id": "tx", "kind": "worker", "x": 820, "y": 320, "n": 7 }], "edges": [["users", "cdn"], ["users", "lb"], ["cdn", "store"], ["lb", "web"], ["web", "cache"], ["web", "jobs"], ["cache", "meta"], ["jobs", "tx"], ["tx", "meta"]] }] }, { "id": "email-service", "title": "Design the server side of a large email service", "level": "hard", "order": 28, "minutes": 50, "experience": ["senior"], "topics": ["Abuse protection", "Async filtering", "Observability"], "concepts": ["rate limiting", "queues", "observability"], "lessons": ["problem:email-delivery", "concept:rate-limiting", "concept:queues", "concept:observability", "concept:databases"], "brief": "An email service handles 30,000 requests a second, 60,000 at the busiest hour. Seven in ten are people reading their mail; three in ten are mail arriving or being sent, and every arriving message must be checked for spam and malware before it lands in an inbox. Several times a week a spam campaign or a misbehaving sender floods the service with twice the busiest hour's traffic. Design the servers, the filtering and the storage so that floods are turned away at the door, filtering never blocks a reader, and the operators can see what every server is doing.", "functional": ["Read the inbox and open a message.", "Accept arriving mail and outgoing mail.", "Check every arriving message for spam and malware before it is shown."], "nonfunctional": ["Opening mail is fast: p95 under 200 ms.", "The 60,000 a second busiest hour is served.", "During a flood of 120,000 a second, the app servers stay under 90% busy.", "Every request reaching an app server has passed per-sender limits.", "Every busy server reports metrics and logs.", "After filtering slows for 30 seconds, it catches up within two minutes."], "limits": "The simulator applies a rate limiter as a cap on what passes: requests above its allowance are rejected at once. It does not tell a spammer from a legitimate sender; the reference explains per-sender reputation and limits, which is how real services keep floods out while ordinary mail flows.", "hints": ["A flood is twice the busiest hour. Do you size the app servers for the flood, or stop it before it reaches them?", "A rate limiter's allowance is what it lets through. Set it above the busiest hour and below the flood.", "Spam filtering is slow and can wait a few seconds. Who does it, and where does arriving mail wait?", '"Every busy server" includes the filtering workers. Each needs a wire to a metrics collector.'], "traffic": { "rps": 3e4, "peak": 6e4, "spike": 12e4, "reads": 0.7, "storage": "About 2 billion mailboxes, 15 GB each at most: hundreds of petabytes, mostly attachments in object storage, with message headers and bodies in a sharded store.", "p95": 200, "p99": 500, "availability": "99.9%", "budget": 14e3 }, "reported": [{ "company": "Google", "asked": "Design the servers behind a large web email service (the question named Gmail).", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/blogs/tech/google-system-design-interview", "date": "2022-11-14", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Mail opens in 200 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 200, "fix": "Answer inbox reads from memory and keep filtering off the reading path." }, { "id": "peak", "label": "99.9% of requests succeed at the busiest hour", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Set the rate limiter's allowance above the busiest hour, and size the app servers for that allowance." }, { "id": "flood", "label": "App servers stay under 90% busy during a flood", "scen": "spike", "metric": "util:app", "op": "<=", "value": 0.9, "fix": "Turn the excess away before the app servers: a rate limiter in front, with an allowance below the flood." }, { "id": "guarded", "label": "Every request reaching an app server has passed a rate limiter", "scen": "normal", "metric": "guarded", "op": ">=", "value": 0.99, "fix": "Put a rate limiter on every path into the app servers." }, { "id": "seen", "label": "Every busy server reports to a metrics collector", "scen": "normal", "metric": "telemetry", "op": ">=", "value": 1, "fix": "Wire every server group, the filtering workers included, to a metrics and logs collector." }, { "id": "behind", "label": "After filtering slows for 30 seconds, it catches up within 120 seconds", "scen": "backlog", "metric": "drain_s", "op": "<=", "value": 120, "fix": "Filtering workers need spare capacity above the arrival rate." }, { "id": "budget", "label": "Costs no more than $14,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 14e3, "fix": "Sizing app servers for floods costs every month; a limiter costs $40." }], "reference": { "summary": "Rate limiters with per-sender allowances stand at the door. App servers read mailboxes through a cache, and put arriving mail on a queue for filtering workers, which store clean mail. Every server group reports to a metrics collector.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Senders and readers" }, { "id": "rl", "kind": "ratelimit", "x": 220, "y": 280, "n": 7, "label": "Per-sender limits" }, { "id": "lb", "kind": "lb", "x": 360, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 520, "y": 280, "n": 70 }, { "id": "cache", "kind": "cache", "x": 700, "y": 140, "n": 3, "hit": 0.8 }, { "id": "q", "kind": "queue", "x": 700, "y": 420, "n": 2, "label": "Arriving mail" }, { "id": "filter", "kind": "worker", "x": 860, "y": 420, "n": 45, "label": "Spam filters" }, { "id": "mail", "kind": "nosql", "x": 900, "y": 240, "n": 3, "label": "Mailboxes" }, { "id": "mon", "kind": "monitor", "x": 520, "y": 480 }], "edges": [["users", "rl"], ["rl", "lb"], ["lb", "app"], ["app", "cache"], ["app", "q"], ["cache", "mail"], ["q", "filter"], ["filter", "mail"], ["app", "mon"], ["filter", "mon"]], "decisions": ["Seven rate limiters allow 70,000 a second in all: above the busiest hour, below a flood. In production each sender also has its own allowance based on reputation.", "Arriving mail waits on a queue for spam filtering, so a slow filter delays mail by seconds instead of slowing anyone's inbox.", "45 filtering workers take 13,500 messages a second against 9,000 normally: room to catch up after a slow spell.", "App servers and filtering workers both report to the metrics collector, so a filter falling behind is visible before users notice."], "tradeoffs": ["A flat limit turns away good mail during a flood too. Per-sender reputation (new senders get small allowances, known ones large) aims the rejection at the flood.", "Rejecting at the door returns an error the sending server will retry later, which is how mail is supposed to work; real mail is delayed, not lost.", "Filtering after accepting means a spam message costs storage until it is classified. Filtering before accepting keeps storage clean but holds the sender's connection."], "flow": [{ "node": "users", "say": "A message arrives from another mail server." }, { "node": "rl", "say": "The sender is within its allowance, so it passes." }, { "node": "app", "say": "An app server puts it on the arriving-mail queue and accepts it." }, { "node": "filter", "say": "A filtering worker scans it and stores it in the right inbox." }, { "node": "cache", "say": "The reader opens their inbox; recent messages come from memory." }, { "node": "mon", "say": "Both steps report timings, so the operators see a slowdown at once." }] }, "alt": [{ "name": "A Kafka log and more filtering workers", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "rl", "kind": "ratelimit", "x": 220, "y": 280, "n": 7 }, { "id": "lb", "kind": "lb", "x": 360, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 520, "y": 280, "n": 75 }, { "id": "cache", "kind": "cache", "x": 700, "y": 140, "n": 3, "hit": 0.85 }, { "id": "log", "kind": "kafka", "x": 700, "y": 420 }, { "id": "filter", "kind": "worker", "x": 860, "y": 420, "n": 50 }, { "id": "mail", "kind": "nosql", "x": 900, "y": 240, "n": 3 }, { "id": "mon", "kind": "monitor", "x": 520, "y": 480 }], "edges": [["users", "rl"], ["rl", "lb"], ["lb", "app"], ["app", "cache"], ["app", "log"], ["cache", "mail"], ["log", "filter"], ["filter", "mail"], ["app", "mon"], ["filter", "mon"]] }], "bad": [{ "name": "No limits, sized for the flood", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 360, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 520, "y": 280, "n": 100 }, { "id": "cache", "kind": "cache", "x": 700, "y": 140, "n": 3, "hit": 0.8 }, { "id": "q", "kind": "queue", "x": 700, "y": 420, "n": 2 }, { "id": "filter", "kind": "worker", "x": 860, "y": 420, "n": 45 }, { "id": "mail", "kind": "nosql", "x": 900, "y": 240, "n": 3 }, { "id": "mon", "kind": "monitor", "x": 520, "y": 480 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "q"], ["cache", "mail"], ["q", "filter"], ["filter", "mail"], ["app", "mon"], ["filter", "mon"]] }, { "name": "Filtering workers not monitored", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "rl", "kind": "ratelimit", "x": 220, "y": 280, "n": 7 }, { "id": "lb", "kind": "lb", "x": 360, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 520, "y": 280, "n": 70 }, { "id": "cache", "kind": "cache", "x": 700, "y": 140, "n": 3, "hit": 0.8 }, { "id": "q", "kind": "queue", "x": 700, "y": 420, "n": 2 }, { "id": "filter", "kind": "worker", "x": 860, "y": 420, "n": 45 }, { "id": "mail", "kind": "nosql", "x": 900, "y": 240, "n": 3 }, { "id": "mon", "kind": "monitor", "x": 520, "y": 480 }], "edges": [["users", "rl"], ["rl", "lb"], ["lb", "app"], ["app", "cache"], ["app", "q"], ["cache", "mail"], ["q", "filter"], ["filter", "mail"], ["app", "mon"]] }] }, { "id": "search-ads", "title": "Design ads next to search results", "level": "hard", "order": 29, "minutes": 50, "experience": ["senior", "staff"], "topics": ["Strict latency budget", "Async logging", "Slow dependencies"], "concepts": ["latency", "caching", "stream processing"], "lessons": ["problem:ad-clicks", "concept:latency", "concept:caching", "concept:stream-processing"], "brief": "A search engine shows a few ads beside its results, chosen by the words searched. The ad service gets 100,000 requests a second, 200,000 at the peak, and it has a hard budget: the results page will not wait, so ads that are not ready in time are simply not shown, and that is lost revenue. Nine in ten requests pick ads; one in ten records that an ad was shown or clicked, which the advertiser is billed for. The ad index sometimes has a slow day, and the slow end of the latency curve is what matters here, not the average.", "functional": ["Given the search words, return the best ads for them.", "Record every impression and click so advertisers can be billed."], "nonfunctional": ["Ads are chosen fast at the slow end: p99 under 85 ms, counting the 35 ms trip from the search front end.", "When the ad index gets five times slower, p99 still stays under 85 ms.", "The 200,000 a second peak is served.", "Impressions and clicks go through a durable log, never written inline.", "Losing an availability zone costs no more than 1% of requests."], "limits": "The simulator checks latency percentiles, a slow dependency, capacity and logging. It does not model the auction itself, budgets or click fraud; the reference explains how impressions are deduplicated before billing, and how a timeout returns no ads rather than a slow page.", "hints": ["p99 means one request in a hundred. At 100,000 a second that is 1,000 slow requests every second. Which part sets them?", 'Popular search words repeat all day. What can answer "ads for running shoes" without touching the index?', "When the index gets five times slower, only the requests that reach it get slower. How few can you make that?", "Billing events can be a few seconds late but must not be lost. Do they need to be written before the ads are returned?"], "traffic": { "rps": 1e5, "peak": 2e5, "spike": 24e4, "reads": 0.9, "storage": "About 10 million active ads with their keywords and bids: tens of gigabytes, small enough to keep the hot part in memory. Billing events: about 1 TB a day.", "p95": 70, "p99": 85, "availability": "99.99%", "budget": 24e3 }, "reported": [{ "company": "Google", "asked": "Design a system that picks ads by keyword and shows them beside search results.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/blogs/tech/google-system-design-interview", "date": "2022-11-14", "confidence": "medium" }], "check": [{ "id": "tail", "label": "Ads are chosen in 85 ms or less at p99", "scen": "normal", "metric": "p99", "op": "<=", "value": 85, "fix": "Answer repeat keywords from memory and keep every tier lightly loaded: the tail is where queues show first." }, { "id": "slowidx", "label": "p99 stays under 85 ms when the ad index gets five times slower", "scen": "slowdep", "metric": "p99", "op": "<=", "value": 85, "fix": "Only requests that reach the index feel it slow down. A higher cache hit rate keeps the slow ones under one in a hundred." }, { "id": "peak", "label": "99.99% of requests succeed at the 200,000 a second peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.99, "fix": "Size the ad servers and cache for the peak; billing events can wait in the log." }, { "id": "logged", "label": "Impressions and clicks go through a durable log", "scen": "normal", "metric": "writes_queued", "op": ">=", "value": 0.99, "fix": "Ad servers should append billing events to a log and return the ads at once; workers write them to the billing store." }, { "id": "zone", "label": "99% of requests succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99, "fix": "Three or more of every part, with room for a third of them to be gone." }, { "id": "budget", "label": "Costs no more than $24,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 24e3, "fix": "Logging workers need to keep up with the average, not the peak: the log absorbs the rest." }], "reference": { "summary": "Ad servers look up candidate ads for the search words in a Redis cache that answers almost every repeat keyword, falling back to the ad index. Impressions and clicks are appended to Kafka and written to the billing store by workers.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Search front ends" }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 5 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 240, "label": "Ad servers" }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 3, "hit": 0.99, "label": "Ads by keyword" }, { "id": "idx", "kind": "nosql", "x": 800, "y": 140, "n": 3, "label": "Ad index" }, { "id": "log", "kind": "kafka", "x": 600, "y": 420, "n": 3, "label": "Billing events" }, { "id": "bill", "kind": "worker", "x": 760, "y": 420, "n": 40 }, { "id": "billdb", "kind": "nosql", "x": 900, "y": 340, "n": 3, "label": "Billing store" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "log"], ["cache", "idx"], ["log", "bill"], ["bill", "billdb"]], "decisions": ["Ads for a keyword change only when advertisers change bids, so they are cached with a short expiry. A 99% hit rate means only one request in 100 reaches the index, so even a slow index barely touches p99.", "Ad servers run near 35% busy at normal traffic: the slow end of the curve rises long before the average does.", "Billing events are appended to Kafka and the ads are returned at once. Forty workers write them to the billing store at their own pace.", "The ad server stops waiting after its deadline and returns no ads: a page without ads is better than a slow results page."], "tradeoffs": ["A long cache expiry means a new bid takes longer to show. Advertisers accept a minute; they would not accept a slow page.", "Billing events can be delivered twice when a worker retries. Each carries a unique id, and the billing store ignores ids it has seen.", "Keeping the whole ad index in each ad server's memory removes the network hop entirely, but every bid change must reach thousands of servers."], "flow": [{ "node": "users", "say": 'Someone searches "running shoes"; the results page asks for ads.' }, { "node": "app", "say": "An ad server looks up candidate ads for those words." }, { "node": "cache", "say": "The candidates are in memory; the ad server ranks them and answers." }, { "node": "log", "say": 'It appends "ad 31 shown" to the billing log.' }, { "node": "bill", "say": "A worker writes the event to the billing store." }] }, "alt": [{ "name": "Web servers, a bigger index", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 5 }, { "id": "web", "kind": "web", "x": 400, "y": 280, "n": 75 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 3, "hit": 0.99 }, { "id": "idx", "kind": "nosql", "x": 800, "y": 140, "n": 6 }, { "id": "log", "kind": "kafka", "x": 600, "y": 420, "n": 3 }, { "id": "bill", "kind": "worker", "x": 760, "y": 420, "n": 40 }, { "id": "billdb", "kind": "nosql", "x": 900, "y": 340, "n": 3 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["web", "log"], ["cache", "idx"], ["log", "bill"], ["bill", "billdb"]] }], "bad": [{ "name": "A modest cache hit rate", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 5 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 240 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 3, "hit": 0.9 }, { "id": "idx", "kind": "nosql", "x": 800, "y": 140, "n": 3 }, { "id": "log", "kind": "kafka", "x": 600, "y": 420, "n": 3 }, { "id": "bill", "kind": "worker", "x": 760, "y": 420, "n": 40 }, { "id": "billdb", "kind": "nosql", "x": 900, "y": 340, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "log"], ["cache", "idx"], ["log", "bill"], ["bill", "billdb"]] }, { "name": "Billing written inline", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 5 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 240 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 3, "hit": 0.99 }, { "id": "idx", "kind": "nosql", "x": 800, "y": 140, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "idx"]] }] }, { "id": "task-scheduler", "title": "Design a distributed task scheduler", "level": "hard", "order": 30, "minutes": 50, "experience": ["senior"], "topics": ["Top-of-the-hour bursts", "Catch-up time", "At-least-once execution"], "concepts": ["queues", "idempotency", "fault tolerance"], "lessons": ["problem:job-scheduler", "concept:queues", "concept:idempotency", "concept:distributed-locks"], "brief": "Teams across a company schedule jobs: send this report at 9:00, rebuild that index every hour, retry this payment in five minutes. The scheduler handles 5,000 requests a second: four in ten are people creating jobs or checking on them, six in ten are jobs becoming due and being run. People love round times, so at the top of every hour four times as many jobs fall due at once. Every due job must run, at least once, soon after its time; a job that runs a minute late is fine, a job that never runs is an incident.", "functional": ["Create, cancel and list scheduled jobs, one-off or repeating.", "Run each job when it falls due, and record the result.", "Retry a job whose worker died."], "nonfunctional": ["Creating and checking jobs is fast: p95 under 200 ms.", "At the top of the hour, when four times as many jobs fall due, none are lost.", "The pile left by the top of the hour is cleared within 90 seconds.", "Every due job is put on a durable queue before it runs.", "Losing a server or a worker costs nothing: its jobs are handed out again."], "limits": "The simulator checks dispatch, buffering, catch-up time and failures. It does not model the clock itself or leader election for the dispatcher; the reference explains how due jobs are claimed with a lease so two dispatchers never hand out the same job, and why workers must be idempotent anyway.", "hints": ["At the top of the hour 12,000 jobs a second fall due for half a minute. Do you need workers for all of them at once, or can some wait?", "A job that waits 40 seconds in a queue is still on time by this brief. A job that fails because a worker was busy is not.", "Workers sized for the burst sit idle 59 minutes in 60. Size them for the average plus enough spare to clear the pile in time.", "Every finished job writes its result. How many writes a second can one SQL primary take?"], "traffic": { "rps": 5e3, "peak": 8e3, "spike": 2e4, "reads": 0.4, "storage": "About 200 million scheduled jobs (1 KB each, 200 GB) in SQL, with results kept for 30 days.", "p95": 200, "p99": 500, "availability": "99.99% of due jobs run", "budget": 5e3 }, "reported": [{ "company": "Google", "asked": "Design a system that schedules tasks.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/blogs/tech/google-system-design-interview", "date": "2022-11-14", "confidence": "medium" }, { "company": "Amazon", "asked": "Design a service that runs jobs.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/en/advice/amazon-system-design-interview", "date": "2026-04-30", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Creating and checking jobs takes 200 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 200, "fix": "Answer status checks from memory and hand due jobs to a queue rather than running them inline." }, { "id": "queued", "label": "Every due job goes through a durable queue", "scen": "normal", "metric": "writes_queued", "op": ">=", "value": 0.99, "fix": "The dispatcher should put due jobs on a queue; workers take them from there and record results." }, { "id": "burst", "label": "99.9% of requests succeed at the top of the hour", "scen": "spike", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Let due jobs wait in a queue instead of failing when every worker is busy." }, { "id": "catchup", "label": "The top-of-the-hour pile is cleared within 90 seconds", "scen": "spike", "metric": "drain_s", "op": "<=", "value": 90, "fix": "Workers need spare capacity above the normal rate. Work out the pile (extra jobs a second × 30 seconds) and the spare needed to clear it." }, { "id": "server", "label": "99.99% of requests succeed when a server dies", "scen": "appfail", "metric": "avail", "op": ">=", "value": 99.99, "fix": "Run enough app servers and workers that losing one of each leaves room." }, { "id": "budget", "label": "Costs no more than $5,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 5e3, "fix": "Workers sized for the top of the hour are idle the rest of it. Let the queue carry the burst." }], "reference": { "summary": "App servers take API calls and, as dispatchers, put due jobs on a queue. Twenty workers run jobs and write results to SQL sharded by job id, with a replica per shard. Status checks are answered from a cache.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Teams and the clock" }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 20, "label": "API and dispatch" }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 2, "hit": 0.8 }, { "id": "q", "kind": "queue", "x": 600, "y": 420, "n": 2, "label": "Due jobs" }, { "id": "w", "kind": "worker", "x": 760, "y": 420, "n": 20, "label": "Workers" }, { "id": "db", "kind": "sql", "x": 900, "y": 260, "shards": 2, "replicas": 1, "label": "Jobs" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "q"], ["cache", "db"], ["q", "w"], ["w", "db"]], "decisions": ["Due jobs go on a queue. At the top of the hour the queue grows for half a minute and shrinks again; nothing fails.", "Twenty workers run 6,000 jobs a second against 3,000 normally, so the top-of-the-hour pile clears in about a minute.", "Results go to SQL sharded two ways by job id, so 6,000 result writes a second fit; each shard has a replica for failover.", "A worker takes a job with a lease. If it dies, the lease expires and the job is handed out again, so a job may run twice: every job must be safe to repeat."], "tradeoffs": ['Adding random jitter to round times ("about 9:00") flattens the burst at the source and is often the cheapest fix of all.', "At-least-once is easy; exactly-once is not. Most schedulers promise at-least-once and ask jobs to be idempotent.", "Workers sized for the average save money but make the top-of-the-hour jobs run up to a minute late. Priorities let urgent jobs jump the queue."], "flow": [{ "node": "users", "say": "The clock reaches 9:00; thousands of jobs fall due." }, { "node": "app", "say": "The dispatcher claims due jobs and puts them on the queue." }, { "node": "q", "say": "The queue grows for half a minute while workers are busy." }, { "node": "w", "say": "A worker takes a job with a lease and runs it." }, { "node": "db", "say": "The result is written to the job's shard." }] }, "alt": [{ "name": "A Kafka log and two fewer workers", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 20 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 2, "hit": 0.8 }, { "id": "log", "kind": "kafka", "x": 600, "y": 420 }, { "id": "w", "kind": "worker", "x": 760, "y": 420, "n": 18 }, { "id": "db", "kind": "sql", "x": 900, "y": 260, "shards": 2, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "log"], ["cache", "db"], ["log", "w"], ["w", "db"]] }], "bad": [{ "name": "Run jobs inline on the app servers", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 20 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 2, "hit": 0.8 }, { "id": "db", "kind": "sql", "x": 900, "y": 260, "shards": 2, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]] }, { "name": "Workers sized for the average only", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 20 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 2, "hit": 0.8 }, { "id": "q", "kind": "queue", "x": 600, "y": 420, "n": 2 }, { "id": "w", "kind": "worker", "x": 760, "y": 420, "n": 12 }, { "id": "db", "kind": "sql", "x": 900, "y": 260, "shards": 2, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "q"], ["cache", "db"], ["q", "w"], ["w", "db"]] }] }, { "id": "fleet-updates", "title": "Design a global software update system for a fleet", "level": "hard", "order": 31, "minutes": 45, "experience": ["senior", "staff"], "topics": ["Thundering herd", "Staged rollout", "Package delivery"], "concepts": ["rate limiting", "cdn", "fault tolerance"], "lessons": ["problem:feature-flags", "concept:rate-limiting", "concept:cdn", "concept:object-storage", "concept:fault-tolerance"], "brief": 'A company runs millions of machines in data centres around the world, and every one of them must be upgraded when a new release ships. Machines check in every few minutes: 20,000 requests a second normally, 40,000 during the daily maintenance window. Half the requests ask "is there anything new for me?" and half download package files. When a release is announced, machines everywhere react at once and traffic jumps to 100,000 a second. The update system must survive its own success: the herd must not knock over the servers that decide who gets what.', "functional": ["A machine checks in and learns which version it should run.", "A machine downloads the package files for that version.", "A release rolls out in stages: a few machines first, then more."], "nonfunctional": ["Check-ins are fast: p95 under 300 ms.", "The 40,000 a second maintenance window is served in full.", "When a release triggers a herd of 100,000 a second, the rollout servers stay under 90% busy.", "Every check-in reaching the rollout servers has passed a rate limiter.", "Package storage stays under 90% busy even when the edge has just restarted."], "limits": "The simulator splits traffic evenly between the wires that leave Users, matching the half check-ins, half downloads in this brief. It does not model staged rollout itself, back-off on the machines or package signing; the reference explains each. A rejected check-in counts as a failed request here, while a real machine would simply try again a little later.", "hints": ['A release makes every machine check in at once. Should the rollout servers be sized for that moment, or should most machines be told "try again later"?', "A rate limiter's allowance should sit above the maintenance window and below the herd.", "A package file is the same bytes for every machine on that version. Where should those bytes come from?", "When the edge restarts empty, every download reaches package storage at once. How much can one storage instance take?"], "traffic": { "rps": 2e4, "peak": 4e4, "spike": 1e5, "reads": 0.95, "storage": "About 50 GB of packages per release, kept for the last 20 releases (1 TB) in object storage. The rollout state is small and lives in SQL.", "p95": 300, "p99": 800, "availability": "99.9%", "budget": 5e3 }, "reported": [{ "company": "Google", "asked": "Build a worldwide system that rolls out software upgrades to a fleet of machines.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/blogs/tech/google-system-design-interview", "date": "2022-11-14", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Check-ins take 300 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 300, "fix": 'Keep the rollout servers lightly loaded and answer "what version for this group?" from memory.' }, { "id": "window", "label": "99.9% of requests succeed during the maintenance window", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "The limiter's allowance and the servers behind it must cover the 40,000 a second window." }, { "id": "herd", "label": "Rollout servers stay under 90% busy when a release triggers a herd", "scen": "spike", "metric": "util:app", "op": "<=", "value": 0.9, "fix": 'Turn most of the herd away with "try again in a few minutes" before it reaches the rollout servers.' }, { "id": "guarded", "label": "Every check-in reaching the rollout servers has passed a rate limiter", "scen": "normal", "metric": "guarded", "op": ">=", "value": 0.99, "fix": "Put a rate limiter on the path into the rollout servers." }, { "id": "cold", "label": "Package storage stays under 90% busy while the edge warms up", "scen": "cold", "metric": "util:blob", "op": "<=", "value": 0.9, "fix": "Serve packages from an edge cache, and give storage room for the moment that cache is empty." }, { "id": "budget", "label": "Costs no more than $5,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 5e3, "fix": "Servers sized for the herd are idle the rest of the year. A limiter costs $40." }], "reference": { "summary": "Check-ins pass a rate limiter, then rollout servers that read the plan from a cache over SQL. Packages come from a CDN in front of object storage. During a herd most machines are told to retry later, with jitter, which spreads the herd over minutes.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Machines" }, { "id": "cdn", "kind": "cdn", "x": 240, "y": 460, "hit": 0.9 }, { "id": "pkg", "kind": "blob", "x": 440, "y": 460, "label": "Packages" }, { "id": "rl", "kind": "ratelimit", "x": 220, "y": 160, "n": 3, "label": "Check-in limits" }, { "id": "lb", "kind": "lb", "x": 360, "y": 160 }, { "id": "app", "kind": "app", "x": 520, "y": 160, "n": 30, "label": "Rollout servers" }, { "id": "cache", "kind": "cache", "x": 700, "y": 80, "n": 2, "hit": 0.95 }, { "id": "plan", "kind": "sql", "x": 880, "y": 160, "replicas": 1, "label": "Rollout plan" }], "edges": [["users", "cdn"], ["users", "rl"], ["cdn", "pkg"], ["rl", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "plan"]], "decisions": ["Three rate limiters allow 30,000 check-ins a second: above the window's 20,000, far below a herd's 50,000. Machines turned away retry after a random delay.", "Thirty rollout servers take 36,000 a second, so even the allowance leaves them under 90% busy.", "Packages come from the edge: they are identical for every machine on a version. Storage only sees misses, and one instance can take everything if the edge is empty.", "The rollout plan says which groups get the new version: 1% first, then 10%, then everyone, stopping at once if health checks fail."], "tradeoffs": ["Rejecting check-ins delays some upgrades by minutes. That is the point: a rollout that takes an hour is safer than one that takes a minute.", "Pushing updates to machines would avoid the herd but needs a connection to every machine; pulling with jittered retries is simpler and self-limiting.", "Peer-to-peer distribution inside each data centre cuts the bytes leaving storage, at the cost of a more complex client."], "flow": [{ "node": "users", "say": 'A machine checks in: "I run version 41".' }, { "node": "rl", "say": "Its check-in fits the allowance and passes." }, { "node": "app", "say": "The rollout server looks up the plan: this machine's group gets 42 today." }, { "node": "cdn", "say": "The machine downloads version 42 from the nearest edge." }, { "node": "pkg", "say": "The edge fetched it from package storage once, for everyone." }] }, "alt": [{ "name": "Fewer rollout servers, a warmer edge", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "cdn", "kind": "cdn", "x": 240, "y": 460, "hit": 0.95 }, { "id": "pkg", "kind": "blob", "x": 440, "y": 460 }, { "id": "rl", "kind": "ratelimit", "x": 220, "y": 160, "n": 3 }, { "id": "lb", "kind": "lb", "x": 360, "y": 160 }, { "id": "app", "kind": "app", "x": 520, "y": 160, "n": 28 }, { "id": "cache", "kind": "cache", "x": 700, "y": 80, "n": 2, "hit": 0.9 }, { "id": "plan", "kind": "sql", "x": 880, "y": 160, "replicas": 1 }], "edges": [["users", "cdn"], ["users", "rl"], ["cdn", "pkg"], ["rl", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "plan"]] }], "bad": [{ "name": "No limit on check-ins", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "cdn", "kind": "cdn", "x": 240, "y": 460, "hit": 0.9 }, { "id": "pkg", "kind": "blob", "x": 440, "y": 460 }, { "id": "lb", "kind": "lb", "x": 360, "y": 160 }, { "id": "app", "kind": "app", "x": 520, "y": 160, "n": 30 }, { "id": "cache", "kind": "cache", "x": 700, "y": 80, "n": 2, "hit": 0.95 }, { "id": "plan", "kind": "sql", "x": 880, "y": 160, "replicas": 1 }], "edges": [["users", "cdn"], ["users", "lb"], ["cdn", "pkg"], ["lb", "app"], ["app", "cache"], ["cache", "plan"]] }, { "name": "Packages from the rollout servers", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "rl", "kind": "ratelimit", "x": 220, "y": 280, "n": 5 }, { "id": "lb", "kind": "lb", "x": 360, "y": 280 }, { "id": "app", "kind": "app", "x": 520, "y": 280, "n": 45 }, { "id": "cache", "kind": "cache", "x": 700, "y": 160, "n": 2, "hit": 0.95 }, { "id": "plan", "kind": "sql", "x": 880, "y": 240, "replicas": 1 }, { "id": "pkg", "kind": "blob", "x": 880, "y": 420 }], "edges": [["users", "rl"], ["rl", "lb"], ["lb", "app"], ["app", "cache"], ["app", "pkg"], ["cache", "plan"]] }] }, { "id": "store-10x", "title": "Scale an online store to 10 times today's traffic", "level": "hard", "order": 32, "minutes": 50, "experience": ["senior", "staff"], "topics": ["Finding the next bottleneck", "Read offload", "Write scaling"], "concepts": ["scaling", "caching", "sharding"], "lessons": ["concept:scaling", "concept:cdn", "concept:caching", "concept:sharding"], "brief": "An online store runs on one database, a cache and a few dozen app servers, and handles 20,000 requests a second on a normal day. Marketing expects ten times that within a year: 200,000 a second at the daily peak, and 250,000 in the first minute of a big sale. Five in a hundred requests change something (carts, orders, reviews), and every one of those must be stored. Design the store for that future, without paying for capacity that the numbers do not need.", "functional": ["Browse and search products, view product pages.", "Add to cart and place orders; every change is stored."], "nonfunctional": ["Pages are fast: p95 under 200 ms.", "The 200,000 a second peak is served.", "The first minute of a sale, 250,000 a second, loses less than 1% of requests.", "The databases stay under 70% busy at the peak.", "When every cache restarts empty, 97% of requests still succeed.", "Every change reaches durable storage."], "limits": "The simulator checks capacity tier by tier, cache warm-up and cost. It does not model search ranking, inventory accuracy or payment; the flash sale lesson challenge covers inventory under contention.", "hints": ["Multiply every tier's load by ten and find which one breaks first. Then fix it and look again.", "Product pages are the same for everyone for a minute at a time. What could answer most of them before they reach your servers?", "At 10,000 writes a second, how many SQL primaries do you need, and what decides which primary holds a given cart?", "A cache in front of the database hides it until the cache restarts. Size the database for a cold start, or keep enough of the cache warm another way."], "traffic": { "rps": 2e4, "peak": 2e5, "spike": 25e4, "reads": 0.95, "storage": "About 50 million products, 300 million customers and 20 million orders a day: a few terabytes of hot data, sharded by customer for carts and orders.", "p95": 200, "p99": 500, "availability": "99.9%", "budget": 3e4 }, "reported": [{ "company": "Amazon", "asked": "Take a large online store and make it handle ten times today's traffic.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/en/advice/amazon-system-design-interview", "date": "2026-04-30", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Pages load in 200 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 200, "fix": "Serve as much as you can from the edge and from memory." }, { "id": "peak", "label": "99.9% of requests succeed at the 200,000 a second peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Find the tier that breaks at ten times today's traffic: often the load balancer or the single database primary." }, { "id": "sale", "label": "99% of requests succeed in the first minute of a big sale", "scen": "spike", "metric": "avail", "op": ">=", "value": 99, "fix": "Leave headroom above the peak, or answer more of the sale's reads at the edge." }, { "id": "db", "label": "The databases stay under 70% busy at the peak", "scen": "peak", "metric": "util:sql", "op": "<=", "value": 0.7, "fix": "Writes need more primaries (shards); reads need replicas or fewer misses." }, { "id": "cold", "label": "97% of requests succeed when every cache restarts empty", "scen": "cold", "metric": "avail", "op": ">=", "value": 97, "fix": "With empty caches the database sees every read. Replicas give it room to survive the warm-up." }, { "id": "stored", "label": "Every change reaches durable storage", "scen": "normal", "metric": "writes_stored", "op": ">=", "value": 0.999, "fix": "Carts and orders must end in a database, not only in a cache." }, { "id": "budget", "label": "Costs no more than $30,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 3e4, "fix": "Every page the edge answers is one your app servers do not need to be paid for." }], "reference": { "summary": "A CDN answers most product pages. Behind it, app servers read through a Redis cluster to SQL sharded four ways by customer id, each shard with two read replicas.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Shoppers" }, { "id": "cdn", "kind": "cdn", "x": 220, "y": 280, "hit": 0.6 }, { "id": "lb", "kind": "lb", "x": 360, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 520, "y": 280, "n": 110 }, { "id": "cache", "kind": "cache", "x": 700, "y": 140, "n": 3, "hit": 0.9 }, { "id": "db", "kind": "sql", "x": 880, "y": 300, "shards": 4, "replicas": 2 }], "edges": [["users", "cdn"], ["cdn", "lb"], ["lb", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]], "decisions": ["A CDN caches product and category pages for a minute, answering 60% of reads: the cheapest capacity in the design.", "App servers are sized for what the edge passes on at the sale minute, about 100,000 a second, with headroom.", "Four SQL shards by customer id: 10,000 writes a second at the peak need at least three primaries; four leaves room.", "Two replicas per shard: when the cache restarts, reads fall through to 48,000 a second of replica capacity while the cache refills."], "tradeoffs": ["Caching pages at the edge means a price change takes up to a minute to show. Prices in the cart and at checkout are always read fresh.", `Sharding by customer keeps a customer's cart and orders together, but "all orders for a product" now spans every shard; that report runs on a separate analytics copy.`, "Scaling for ten times now costs money now. Most of this design can grow in steps (more shards, more servers) as traffic arrives."], "flow": [{ "node": "users", "say": "A shopper opens a product page." }, { "node": "cdn", "say": "The edge has it from 20 seconds ago." }, { "node": "app", "say": "The shopper adds it to their cart; that request reaches an app server." }, { "node": "db", "say": "The cart change is written to the shopper's shard." }, { "node": "cache", "say": "Their next cart view is answered from Redis." }] }, "alt": [{ "name": "Web servers and more shards", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "cdn", "kind": "cdn", "x": 220, "y": 280, "hit": 0.5 }, { "id": "lb", "kind": "lb", "x": 360, "y": 280, "n": 3 }, { "id": "web", "kind": "web", "x": 520, "y": 280, "n": 40 }, { "id": "cache", "kind": "cache", "x": 700, "y": 140, "n": 3, "hit": 0.9 }, { "id": "db", "kind": "sql", "x": 880, "y": 300, "shards": 6, "replicas": 1 }], "edges": [["users", "cdn"], ["cdn", "lb"], ["lb", "web"], ["web", "cache"], ["web", "db"], ["cache", "db"]] }], "bad": [{ "name": "Today's design with ten times the servers", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 240, "y": 280, "n": 5 }, { "id": "app", "kind": "app", "x": 420, "y": 280, "n": 220 }, { "id": "cache", "kind": "cache", "x": 620, "y": 140, "n": 3, "hit": 0.9 }, { "id": "db", "kind": "sql", "x": 820, "y": 300, "replicas": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]] }, { "name": "Edge and shards, no replicas", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "cdn", "kind": "cdn", "x": 220, "y": 280, "hit": 0.6 }, { "id": "lb", "kind": "lb", "x": 360, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 520, "y": 280, "n": 110 }, { "id": "cache", "kind": "cache", "x": 700, "y": 140, "n": 3, "hit": 0.9 }, { "id": "db", "kind": "sql", "x": 880, "y": 300, "shards": 4 }], "edges": [["users", "cdn"], ["cdn", "lb"], ["lb", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]] }] }, { "id": "robo-taxi", "title": "Design a ride service for self-driving taxis", "level": "hard", "order": 33, "minutes": 55, "experience": ["senior", "staff"], "topics": ["Location streams", "Hot geographic cells", "In-memory geo index"], "concepts": ["geospatial", "stream processing", "hot keys"], "lessons": ["problem:ride-hailing", "concept:geospatial", "concept:stream-processing", "concept:caching"], "brief": "A company runs a fleet of self-driving taxis in many cities. Every car reports its position every few seconds, and so does every rider's phone while they wait: 100,000 requests a second, seven in ten of them position updates. The rest are riders asking for a car, which means finding the nearest free cars to a point. Positions are kept in an in-memory index split by map cell. Downtown is always busier than the suburbs: the busiest cell gets 5% of the traffic. When a stadium empties, one cell can take 30% of everything for half a minute.", "functional": ["Accept position updates from cars and waiting riders.", "Find the free cars nearest to a rider and dispatch one.", "Every update passes through a durable stream, so trips can be replayed and audited."], "nonfunctional": ["Dispatch lookups are fast: p95 under 200 ms.", "When a stadium empties and one cell takes 30% of traffic, 99.5% of requests still succeed and the index stays under 85% busy.", "After the stream consumers slow for 30 seconds, they catch up within a minute: stale positions send cars to the wrong place.", "Losing an availability zone costs no more than 2% of requests."], "limits": "The simulator puts the busiest map cell's share on the one index node that holds it. It does not model the geometry (geohash or H3 cells, searching neighbouring cells) or the matching itself; the geospatial lesson covers both. Positions in the index are overwritten in place, so the model's write count is the update rate.", "hints": ["A map cell lives on one index node. When a stadium empties, 30% of everything lands on that node. How much can it take?", "A Redis node takes 100,000 operations a second; a NoSQL node 15,000. Which one would you want holding the stadium's cell?", "Trips must be replayable, so updates go through a stream. Something then has to read the stream and apply each update to the index.", "Consumers that run exactly at the update rate never catch up after a slowdown, and stale positions are wrong positions."], "traffic": { "rps": 1e5, "peak": 15e4, "spike": 18e4, "reads": 0.3, "hot": 0.05, "viral": 0.3, "storage": "About 50,000 cars and a few hundred thousand waiting riders at any moment: the live index is small (under 1 GB) and lives in memory. The position stream is kept 7 days for replay, about 3 TB.", "p95": 200, "p99": 500, "availability": "99.9%", "budget": 18e3 }, "reported": [{ "company": "Amazon", "asked": "Design a ride-hailing service whose cars drive themselves (the question named Uber).", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/en/advice/amazon-system-design-interview", "date": "2026-04-30", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Dispatch lookups take 200 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 200, "fix": "Answer nearest-car lookups from an in-memory index and keep it well below its limit." }, { "id": "stream", "label": "Every update goes through a durable stream", "scen": "normal", "metric": "writes_queued", "op": ">=", "value": 0.99, "fix": "Send position updates to a Kafka log; consumers apply them to the index." }, { "id": "stadium", "label": "99.5% of requests succeed when one cell takes 30% of traffic", "scen": "viral", "metric": "avail", "op": ">=", "value": 99.5, "fix": "The node holding the stadium's cell takes 30% of everything. It needs to be a fast in-memory node, with updates arriving at a pace it can take." }, { "id": "hotcell", "label": "The location index stays under 85% busy when one cell takes 30%", "scen": "viral", "metric": "util:cache", "op": "<=", "value": 0.85, "fix": "More nodes do not split one cell, so the node that holds it must be fast enough on its own. A NoSQL node takes 15,000 a second; a Redis node 100,000." }, { "id": "fresh", "label": "After consumers slow for 30 seconds, they catch up within 60 seconds", "scen": "backlog", "metric": "drain_s", "op": "<=", "value": 60, "fix": "Consumers need clear spare capacity above the update rate." }, { "id": "zone", "label": "98% of requests succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 98, "fix": "Three or more of every part, with room for a third to be gone." }, { "id": "budget", "label": "Costs no more than $18,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 18e3, "fix": "The index is small; most of the cost is servers. Use the cheapest kind that can carry each job." }], "reference": { "summary": "API servers append position updates to a Kafka stream and answer dispatch lookups from a Redis geo index. Consumers read the stream and write positions into the index at a pace it can take, even when a stadium empties.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Cars and riders" }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 3 }, { "id": "api", "kind": "web", "x": 400, "y": 280, "n": 40, "label": "API servers" }, { "id": "geo", "kind": "cache", "x": 640, "y": 140, "n": 6, "hit": 0.99, "label": "Geo index" }, { "id": "stream", "kind": "kafka", "x": 640, "y": 420, "n": 3, "label": "Positions" }, { "id": "cons", "kind": "app", "x": 820, "y": 420, "n": 80, "label": "Index writers" }], "edges": [["users", "lb"], ["lb", "api"], ["api", "geo"], ["api", "stream"], ["stream", "cons"], ["cons", "geo"]], "decisions": ["The live index is Redis, split by map cell over six nodes. A node takes 100,000 operations a second, so even the stadium's cell fits on one.", "Updates go to Kafka first, so every position is kept for replay. Eighty index writers apply them; even when 30% of everything is the stadium's cell, its node stays under half busy.", "The writers have a third more capacity than the normal update rate, so after a slow spell positions are fresh again within seconds.", "The stream is kept for 7 days: trips can be replayed for safety investigations and the index rebuilt if a node is lost."], "tradeoffs": ['Smaller cells spread a busy area over more nodes but make "nearest cars" search more cells. Hierarchical cells (H3, S2) let busy areas use finer cells than quiet ones.', "Positions applied a second late are fine for dispatch; a car moving at 15 m/s is 15 m from where the index says. A larger lag is not, which is why catch-up time is a test.", "Writing only positions that moved more than a few metres cuts the update rate a lot for parked cars, at the cost of logic on the car."], "flow": [{ "node": "users", "say": "Car 812 reports its position." }, { "node": "api", "say": "The API server appends it to the position stream and answers." }, { "node": "cons", "say": "An index writer reads it and moves car 812 to its new cell." }, { "node": "users", "say": "A rider outside the stadium asks for a car." }, { "node": "geo", "say": "The index returns the free cars in that cell and the cells around it." }] }, "alt": [{ "name": "App servers in front, a plain queue", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 3 }, { "id": "api", "kind": "app", "x": 400, "y": 280, "n": 130 }, { "id": "geo", "kind": "cache", "x": 640, "y": 140, "n": 9, "hit": 0.99 }, { "id": "q", "kind": "queue", "x": 640, "y": 420, "n": 3 }, { "id": "cons", "kind": "app", "x": 820, "y": 420, "n": 80 }], "edges": [["users", "lb"], ["lb", "api"], ["api", "geo"], ["api", "q"], ["q", "cons"], ["cons", "geo"]] }], "bad": [{ "name": "Positions written to a sharded database", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 3 }, { "id": "api", "kind": "web", "x": 400, "y": 280, "n": 40 }, { "id": "db", "kind": "nosql", "x": 700, "y": 280, "n": 12 }], "edges": [["users", "lb"], ["lb", "api"], ["api", "db"]] }, { "name": "Updates straight into the index", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 3 }, { "id": "api", "kind": "web", "x": 400, "y": 280, "n": 40 }, { "id": "geo", "kind": "cache", "x": 640, "y": 140, "n": 6, "hit": 0.99 }], "edges": [["users", "lb"], ["lb", "api"], ["api", "geo"]] }] }, { "id": "product-ingest", "title": "Design bulk product ingestion with duplicate detection", "level": "hard", "order": 34, "minutes": 45, "experience": ["senior"], "topics": ["Bulk write bursts", "Back-pressure", "Deduplication"], "concepts": ["queues", "idempotency", "stream processing"], "lessons": ["problem:warehouse-tracking", "concept:stream-processing", "concept:idempotency", "concept:queues", "concept:bloom-filters"], "brief": "A marketplace lets sellers add products in bulk: a seller uploads a file of 100,000 products and they are inserted one by one. Normally 20,000 requests a second arrive, nine in ten of them product inserts; the rest are sellers checking on their uploads. Big sellers upload at the same times, so bursts of 100,000 a second last half a minute. Products often arrive more than once (the same item from two feeds, or a retried upload) with no shared id to tell them apart, so each insert must be checked against what is already stored. The catalogue store must never be overwhelmed, and a burst must be finished within five minutes.", "functional": ["Accept a product insert and acknowledge it.", "Detect likely duplicates (same title, brand and attributes) and merge them instead of inserting twice.", "Show a seller how far their upload has got."], "nonfunctional": ["Inserts are acknowledged fast: p95 under 200 ms.", "A burst of 100,000 a second is accepted in full.", "The pile a burst leaves is processed within 300 seconds.", "The catalogue store stays under 80% busy during a burst.", "Every accepted product reaches the catalogue.", "Losing an availability zone costs no more than 1% of requests."], "limits": "The simulator checks buffering, catch-up time, store load and losses. It does not model the duplicate check itself; the reference explains a normalised fingerprint per product, a Bloom filter to skip the check for clearly new products, and a merge step for likely duplicates.", "hints": ["A burst is five times the normal rate for half a minute. Do the inserts have to be processed as fast as they arrive?", "Acknowledge once the insert is safely in a log; process it after. What does that do to the catalogue store during a burst?", "The pile is (arrival rate − processing rate) × 30 seconds. How much spare processing clears it in five minutes?", "Processing that runs exactly at the normal rate never clears a pile."], "traffic": { "rps": 2e4, "peak": 4e4, "spike": 1e5, "reads": 0.1, "storage": "About 500 million products at 5 KB: 2.5 TB in a NoSQL catalogue, plus a fingerprint index of about 50 GB.", "p95": 200, "p99": 500, "availability": "99.95% of inserts accepted", "budget": 6e3 }, "reported": [{ "company": "Amazon", "asked": "Design a way to load millions of products, when duplicates may be impossible to tell apart.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/en/advice/amazon-system-design-interview", "date": "2026-04-30", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Inserts are acknowledged in 200 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 200, "fix": "Acknowledge once the insert is in a log, before the duplicate check." }, { "id": "burst", "label": "A burst of 100,000 a second is accepted in full", "scen": "spike", "metric": "avail", "op": ">=", "value": 99.95, "fix": "Inserts must wait in a log or queue during a burst instead of being processed on arrival." }, { "id": "catchup", "label": "The burst's pile is processed within 300 seconds", "scen": "spike", "metric": "drain_s", "op": "<=", "value": 300, "fix": "Processors need spare capacity above the normal insert rate; work out the pile and the spare needed." }, { "id": "store", "label": "The catalogue stays under 80% busy during a burst", "scen": "spike", "metric": "util:nosql", "op": "<=", "value": 0.8, "fix": "The processors set the write rate the store sees. Size the store for them, not for the burst." }, { "id": "stored", "label": "Every accepted product reaches the catalogue", "scen": "normal", "metric": "writes_stored", "op": ">=", "value": 0.99, "fix": "Processors must write to the catalogue store; nothing should stop at a cache or a server." }, { "id": "zone", "label": "99% of requests succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99, "fix": "Three or more of every part, with room for a third of them to be gone." }, { "id": "budget", "label": "Costs no more than $6,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 6e3, "fix": "Processing sized for the burst sits idle most of the day. Let the log carry the burst." }], "reference": { "summary": "Ingest servers append inserts to Kafka and acknowledge. Twenty-five processors read the log, fingerprint each product, check it against the catalogue and write it, never faster than the store can take. Sellers' progress checks read through a cache.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Sellers" }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 3 }, { "id": "web", "kind": "web", "x": 400, "y": 280, "n": 30, "label": "Ingest API" }, { "id": "cache", "kind": "cache", "x": 620, "y": 140, "n": 2, "hit": 0.8 }, { "id": "log", "kind": "kafka", "x": 620, "y": 420, "n": 2, "label": "Inserts" }, { "id": "proc", "kind": "app", "x": 780, "y": 420, "n": 25, "label": "Dedupe processors" }, { "id": "cat", "kind": "nosql", "x": 900, "y": 240, "n": 3, "label": "Catalogue" }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["web", "log"], ["cache", "cat"], ["log", "proc"], ["proc", "cat"]], "decisions": ["The ingest API only appends to Kafka and acknowledges, so a burst of 100,000 a second costs a few milliseconds per insert.", "Twenty-five processors handle 30,000 inserts a second against 18,000 normally. A burst's pile of about 1.8 million clears in two to three minutes.", "The catalogue sees at most 30,000 writes a second, whatever arrives, so three nodes are enough.", 'Each product gets a fingerprint from its normalised title, brand and key attributes. A Bloom filter of fingerprints says "definitely new" for most products, so only likely duplicates need a lookup and a merge.'], "tradeoffs": ["Acknowledging before deduplication means a seller learns about a merge later, in their upload report, not in the response.", "Fingerprint matching misses duplicates with very different titles and can merge products that only look alike; a review queue for low-confidence matches costs people's time.", "Partitioning the log by fingerprint sends duplicates to the same processor, so two copies arriving together cannot both be inserted."], "flow": [{ "node": "users", "say": "A seller's file is sent as inserts, 100,000 a second at the burst." }, { "node": "web", "say": "The ingest API appends each insert to the log and acknowledges." }, { "node": "log", "say": "The log grows while the burst lasts." }, { "node": "proc", "say": "A processor fingerprints a product; the Bloom filter says it may exist, so it checks and merges." }, { "node": "cat", "say": "The merged product is written to the catalogue." }] }, "alt": [{ "name": "A plain queue, one more processor", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 3 }, { "id": "web", "kind": "web", "x": 400, "y": 280, "n": 30 }, { "id": "cache", "kind": "cache", "x": 620, "y": 140, "n": 2, "hit": 0.8 }, { "id": "q", "kind": "queue", "x": 620, "y": 420, "n": 3 }, { "id": "proc", "kind": "app", "x": 780, "y": 420, "n": 26 }, { "id": "cat", "kind": "nosql", "x": 900, "y": 240, "n": 3 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["web", "q"], ["cache", "cat"], ["q", "proc"], ["proc", "cat"]] }], "bad": [{ "name": "Insert straight into the catalogue", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 3 }, { "id": "web", "kind": "web", "x": 400, "y": 280, "n": 30 }, { "id": "cache", "kind": "cache", "x": 620, "y": 140, "n": 2, "hit": 0.8 }, { "id": "cat", "kind": "nosql", "x": 900, "y": 240, "n": 3 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["web", "cat"], ["cache", "cat"]] }, { "name": "Processors sized for the normal rate", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 3 }, { "id": "web", "kind": "web", "x": 400, "y": 280, "n": 30 }, { "id": "cache", "kind": "cache", "x": 620, "y": 140, "n": 2, "hit": 0.8 }, { "id": "log", "kind": "kafka", "x": 620, "y": 420, "n": 2 }, { "id": "proc", "kind": "app", "x": 780, "y": 420, "n": 16 }, { "id": "cat", "kind": "nosql", "x": 900, "y": 240, "n": 3 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["web", "log"], ["cache", "cat"], ["log", "proc"], ["proc", "cat"]] }] }, { "id": "cashback", "title": "Design a card cashback promotion", "level": "hard", "order": 35, "minutes": 45, "experience": ["senior"], "topics": ["Event-driven money", "Outages as delays", "Idempotent credits"], "concepts": ["stream processing", "idempotency", "transactions"], "lessons": ["concept:stream-processing", "concept:idempotency", "concept:transactions", "concept:replication"], "brief": "A store runs a promotion: pay with a particular credit card and get 10% back. Every card payment at the store arrives as an event, 24,000 a second normally and twice that on the biggest sale day, and each one must be checked against the promotion's rules and, if it qualifies, credited to the customer's cashback balance in a ledger. Customers also check their balance: one request in five. Money must never be credited twice or lost, and when the ledger database has an outage, payments must not fail because of the promotion.", "functional": ["Receive every card payment event and acknowledge it.", "Decide whether it qualifies, and credit 10% to the customer's balance in the ledger.", "Show a customer their cashback balance."], "nonfunctional": ["Events are acknowledged fast: p95 under 150 ms.", "Every event passes through a durable log before it is processed.", "When the ledger's primaries fail, 99% of requests still succeed and the credits waiting are applied within two minutes of the failure.", "After processing slows for 30 seconds, it catches up within two minutes.", "Every credit reaches the ledger."], "limits": "The simulator stops a queue's consumers while every database they write to is down, so events wait in the log instead of failing. It does not model the promotion rules or exactly-once credits; the reference explains the idempotency key that makes a retried credit harmless.", "hints": ["The payment has already happened. Does the store have to wait for the cashback to be credited before it gets an answer?", "If the ledger is down for 15 seconds, what happens to the events that arrive meanwhile, with a log in front and without one?", "After the outage, the processors must clear 15 seconds of events while new ones keep arriving. How much spare do they need?", "At 24,000 credits a second, how many SQL primaries does the ledger need, and what happens to each when it fails?"], "traffic": { "rps": 3e4, "peak": 6e4, "spike": 72e3, "reads": 0.2, "storage": "About 2 billion payment events a month at 300 bytes in the log (kept 30 days), and one ledger row per credit in SQL sharded by customer.", "p95": 150, "p99": 400, "availability": "99.99% of events credited", "budget": 14e3 }, "reported": [{ "company": "Amazon", "asked": "Design a promotion that pays 10% cash back when a customer uses one specific credit card.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/en/advice/amazon-system-design-interview", "date": "2026-04-30", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Events are acknowledged in 150 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 150, "fix": "Acknowledge once the event is in the log; credit it after." }, { "id": "logged", "label": "Every event goes through a durable log", "scen": "normal", "metric": "writes_queued", "op": ">=", "value": 0.99, "fix": "Append payment events to a log or queue; processors read from there and write the ledger." }, { "id": "outage", "label": "99% of requests succeed when the ledger's primaries fail", "scen": "dbfail", "metric": "avail", "op": ">=", "value": 99, "fix": "With a log in front, an outage only makes events wait. Written straight to the ledger, they fail." }, { "id": "recover", "label": "Credits held up by the outage are applied within 120 seconds", "scen": "dbfail", "metric": "drain_s", "op": "<=", "value": 120, "fix": "Every shard needs a replica to promote, or the events wait forever; processors need spare capacity to clear the pile." }, { "id": "behind", "label": "After processing slows for 30 seconds, it catches up within 120 seconds", "scen": "backlog", "metric": "drain_s", "op": "<=", "value": 120, "fix": "Processors need clear spare capacity above the normal event rate." }, { "id": "stored", "label": "Every credit reaches the ledger", "scen": "normal", "metric": "writes_stored", "op": ">=", "value": 0.99, "fix": "Processors must write to the ledger database, sharded so its primaries can take every credit." }, { "id": "budget", "label": "Costs no more than $14,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 14e3, "fix": "The ledger's shards and replicas are the expensive part; size them for the credit rate." }], "reference": { "summary": "Payment events are appended to Kafka and acknowledged. Processors apply the promotion's rules and credit the ledger, SQL sharded ten ways by customer with a replica per shard. When the ledger fails over, processors pause and events wait in the log.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Payments and customers" }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "api", "kind": "web", "x": 400, "y": 280, "n": 12, "label": "Events API" }, { "id": "cache", "kind": "cache", "x": 620, "y": 140, "n": 2, "hit": 0.9, "label": "Balances" }, { "id": "log", "kind": "kafka", "x": 620, "y": 420, "n": 2, "label": "Payment events" }, { "id": "proc", "kind": "app", "x": 780, "y": 420, "n": 30, "label": "Promotion processors" }, { "id": "ledger", "kind": "sql", "x": 900, "y": 260, "shards": 10, "replicas": 1, "label": "Ledger" }], "edges": [["users", "lb"], ["lb", "api"], ["api", "cache"], ["api", "log"], ["cache", "ledger"], ["log", "proc"], ["proc", "ledger"]], "decisions": ["Events are acknowledged once they are in Kafka. The card payment never waits for the promotion.", "Thirty processors take 36,000 events a second against 24,000 normally. After a 15-second ledger failover they clear the pile in about 30 seconds.", "Ten ledger shards by customer id take 40,000 writes a second, more than the processors can send even while catching up; each has a replica that is promoted when its primary dies.", "Each credit carries the payment's id as an idempotency key, with a unique constraint in the ledger, so a processor that retries after a crash cannot credit twice."], "tradeoffs": ["Customers see their cashback a few seconds after paying, or a minute after a ledger outage. For a promotion that is fine; for the payment itself it would not be.", "Exactly-once processing end to end is expensive; at-least-once delivery plus an idempotent write gives the same result for money and is far simpler.", "A ledger of credits (append only) rather than a balance column makes audits easy and avoids lost updates; the balance is a sum, cached."], "flow": [{ "node": "users", "say": "A customer pays with the promoted card." }, { "node": "api", "say": "The payment event is appended to the log and acknowledged." }, { "node": "proc", "say": "A processor checks the rules: it qualifies for 10% back." }, { "node": "ledger", "say": "It writes a credit keyed by the payment id; a retry would hit the unique key and do nothing." }, { "node": "cache", "say": "The customer's balance view reads the new total." }] }, "alt": [{ "name": "A queue and more processors", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "api", "kind": "web", "x": 400, "y": 280, "n": 12 }, { "id": "cache", "kind": "cache", "x": 620, "y": 140, "n": 2, "hit": 0.9 }, { "id": "q", "kind": "queue", "x": 620, "y": 420, "n": 2 }, { "id": "proc", "kind": "app", "x": 780, "y": 420, "n": 32 }, { "id": "ledger", "kind": "sql", "x": 900, "y": 260, "shards": 10, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "api"], ["api", "cache"], ["api", "q"], ["cache", "ledger"], ["q", "proc"], ["proc", "ledger"]] }], "bad": [{ "name": "Credit inline, no log", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "api", "kind": "app", "x": 400, "y": 280, "n": 30 }, { "id": "cache", "kind": "cache", "x": 620, "y": 140, "n": 2, "hit": 0.9 }, { "id": "ledger", "kind": "sql", "x": 900, "y": 260, "shards": 10, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "api"], ["api", "cache"], ["api", "ledger"], ["cache", "ledger"]] }, { "name": "A log, but no replicas", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "api", "kind": "web", "x": 400, "y": 280, "n": 12 }, { "id": "cache", "kind": "cache", "x": 620, "y": 140, "n": 2, "hit": 0.9 }, { "id": "log", "kind": "kafka", "x": 620, "y": 420, "n": 2 }, { "id": "proc", "kind": "app", "x": 780, "y": 420, "n": 30 }, { "id": "ledger", "kind": "sql", "x": 900, "y": 260, "shards": 10 }], "edges": [["users", "lb"], ["lb", "api"], ["api", "cache"], ["api", "log"], ["cache", "ledger"], ["log", "proc"], ["proc", "ledger"]] }] }, { "id": "code-judge", "title": "Design an online coding judge", "level": "hard", "order": 36, "minutes": 50, "experience": ["senior"], "topics": ["Contest bursts", "Sandboxed execution", "Result storage"], "concepts": ["queues", "fault tolerance", "scaling"], "lessons": ["problem:online-exam", "concept:queues", "concept:fault-tolerance", "concept:scaling"], "brief": "An online judge runs people's code against hidden tests. It serves 5,000 requests a second normally: seven in ten are people reading problems and results, three in ten are submissions. When a big contest starts, traffic jumps five-fold for the first half minute as thousands submit at once. Running untrusted code is slow and dangerous, so it happens in sandboxes on separate judge machines. A submission may wait a little before it is judged, but it must never be lost, and the contest leaderboard must not fall over while the judges catch up.", "functional": ["Read a problem and submit a solution.", "Run the solution in a sandbox against hidden tests and store the verdict.", "Show a submission's verdict and the contest leaderboard."], "nonfunctional": ["Pages and submission receipts are fast: p95 under 200 ms.", "At the start of a contest, 25,000 requests a second, 99.9% still succeed.", "The contest's backlog of submissions is judged within two minutes.", "Every submission is queued durably before it runs.", "Losing a judge machine or a server costs nothing.", "The results database stays under 80% busy during the contest burst."], "limits": "One judge worker here stands for one judge machine's pool of sandboxes; real runs take seconds each, which changes the number of machines, not the design. The simulator does not model sandbox isolation or time limits; the reference explains both.", "hints": ["Running code takes far longer than answering a page. Should a submission run inside the web request?", "A contest start is five times normal for half a minute. Size judges for that moment, or let submissions wait their turn?", "The pile left by the burst is (submissions − judge capacity) × 30 seconds. How much spare clears it in two minutes?", "Everyone refreshes their verdict and the leaderboard during a contest. What answers those reads so the results database keeps up with the judges' writes?"], "traffic": { "rps": 5e3, "peak": 1e4, "spike": 25e3, "reads": 0.7, "storage": "About 50 million submissions a year at 10 KB with their verdicts: 0.5 TB a year in SQL.", "p95": 200, "p99": 600, "availability": "99.9%", "budget": 3e3 }, "reported": [{ "company": "Meta", "asked": "Design an online coding test platform (the question named HackerRank).", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports", "url": "https://igotanoffer.com/blogs/tech/meta-system-design-interview", "date": "", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Pages and receipts take 200 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 200, "fix": "Return a receipt as soon as the submission is queued, and answer reads from memory." }, { "id": "queued", "label": "Every submission is queued durably before it runs", "scen": "normal", "metric": "writes_queued", "op": ">=", "value": 0.99, "fix": "Put submissions on a queue; judge machines take them from there." }, { "id": "contest", "label": "99.9% of requests succeed at the start of a contest", "scen": "spike", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Submissions should wait in the queue instead of failing, and the web tier needs room for five times normal." }, { "id": "judged", "label": "The contest's backlog is judged within 120 seconds", "scen": "spike", "metric": "drain_s", "op": "<=", "value": 120, "fix": "Judges need spare capacity above the normal submission rate to clear the contest pile." }, { "id": "results", "label": "The results database stays under 80% busy during the contest burst", "scen": "spike", "metric": "util:sql", "op": "<=", "value": 0.8, "fix": "Cache verdicts and the leaderboard, and give the database a replica for reads; the judges' writes are capped by their own speed." }, { "id": "machine", "label": "99.9% of requests succeed when a server or judge machine dies", "scen": "appfail", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Run enough web servers and judges that losing one of each leaves room; a dead judge's submission goes back on the queue." }, { "id": "budget", "label": "Costs no more than $3,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 3e3, "fix": "Judges sized for a contest start sit idle the rest of the week. Let the queue carry the burst." }], "reference": { "summary": "Web servers queue each submission and return a receipt. Ten judge machines run submissions in sandboxes and write verdicts to SQL. Verdict and leaderboard reads come from a cache, with a replica behind it.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Contestants" }, { "id": "lb", "kind": "lb", "x": 230, "y": 280 }, { "id": "web", "kind": "web", "x": 400, "y": 280, "n": 9 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 2, "hit": 0.9, "label": "Verdicts and leaderboard" }, { "id": "q", "kind": "queue", "x": 600, "y": 420, "label": "Submissions" }, { "id": "judge", "kind": "worker", "x": 760, "y": 420, "n": 10, "label": "Judge machines" }, { "id": "db", "kind": "sql", "x": 900, "y": 260, "replicas": 1, "label": "Results" }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["web", "q"], ["cache", "db"], ["q", "judge"], ["judge", "db"]], "decisions": ["A submission is queued and the contestant gets a receipt at once; the verdict arrives seconds later.", "Ten judge machines handle 3,000 submissions a second against 1,500 normally, so the contest's pile is judged in about a minute and a half.", "Each run happens in a fresh sandbox with no network and strict CPU, memory and time limits, so hostile code harms only itself.", "Verdicts and the leaderboard are read through a cache, with a replica behind it, so everyone refreshing does not slow the judges' writes."], "tradeoffs": ["Judges sized for the average make contest verdicts arrive a minute late at the start. Pre-warming extra machines before a scheduled contest is cheap insurance.", "Sandboxes per run (containers or microVMs) are safer but slower to start than reusing a warm process; many judges keep a pool of fresh sandboxes ready.", "The leaderboard can be a sorted set in the cache, updated on each verdict, instead of a query over all results."], "flow": [{ "node": "users", "say": "A contestant submits a solution." }, { "node": "web", "say": "A web server puts it on the queue and returns a receipt." }, { "node": "judge", "say": "A judge machine runs it in a sandbox against the hidden tests." }, { "node": "db", "say": "The verdict is written to the results database." }, { "node": "cache", "say": "The contestant's page refreshes and reads the verdict from the cache." }] }, "alt": [{ "name": "Kafka and one web server fewer", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280 }, { "id": "web", "kind": "web", "x": 400, "y": 280, "n": 8 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 2, "hit": 0.9 }, { "id": "log", "kind": "kafka", "x": 600, "y": 420 }, { "id": "judge", "kind": "worker", "x": 760, "y": 420, "n": 10 }, { "id": "db", "kind": "sql", "x": 900, "y": 260, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["web", "log"], ["cache", "db"], ["log", "judge"], ["judge", "db"]] }], "bad": [{ "name": "Run code inside the web request", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280 }, { "id": "web", "kind": "web", "x": 400, "y": 280, "n": 9 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 2, "hit": 0.9 }, { "id": "db", "kind": "sql", "x": 900, "y": 260, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["web", "db"], ["cache", "db"]] }, { "name": "Judges sized for the average", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280 }, { "id": "web", "kind": "web", "x": 400, "y": 280, "n": 9 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 2, "hit": 0.9 }, { "id": "q", "kind": "queue", "x": 600, "y": 420 }, { "id": "judge", "kind": "worker", "x": 760, "y": 420, "n": 6 }, { "id": "db", "kind": "sql", "x": 900, "y": 260, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["web", "q"], ["cache", "db"], ["q", "judge"], ["judge", "db"]] }] }, { "id": "commerce-db", "title": "Design the database layer for a large online store", "level": "hard", "order": 37, "minutes": 50, "experience": ["senior", "staff"], "topics": ["Shard keys", "Replicas and failover", "Hot products"], "concepts": ["sharding", "replication", "databases"], "lessons": ["concept:databases", "concept:sharding", "concept:replication", "concept:transactions"], "brief": "Design the data layer behind an online store: customers, products and orders. The app servers make 40,000 database requests a second, 80,000 at the peak, and one in ten writes something (an order, a cart change, a stock update). Orders need transactions; product data is read constantly. Most of the time the busiest product gets 2% of all requests, but when a celebrity mentions a product, 20% of everything is about that one product for half a minute. A database primary failing must not take orders down for long.", "functional": ["Store customers, products and orders, with transactions for placing an order.", "Read a product, a customer's cart and a customer's order history.", "Keep stock counts correct as orders are placed."], "nonfunctional": ["Reads and writes are fast: p95 under 150 ms.", "The 80,000 a second peak is served.", "When one product takes 20% of requests, the databases stay under 80% busy.", "When the primaries fail, 90% of requests still succeed while replicas take over: only writes wait.", "Every write is stored durably."], "limits": "The simulator hashes keys to SQL shards and puts the busiest key's share on one shard; read replicas and caches multiply what that shard can serve. It does not model cross-shard transactions or schema design; the reference explains why orders are sharded by customer and how stock for a hot product is handled.", "hints": [`Pick the shard key from the most common queries: "this customer's orders" and "this customer's cart".`, "A product mentioned by a celebrity lives on one shard. Adding shards shrinks everyone else's share, not that product's.", "Reads of one product are the same bytes again and again. Cache them, and give each shard replicas for what gets through.", "When a primary fails, writes to its shard wait for a replica to be promoted. Reads served from a cache or other replicas keep working."], "traffic": { "rps": 4e4, "peak": 8e4, "spike": 1e5, "reads": 0.9, "hot": 0.02, "viral": 0.2, "storage": "About 300 million customers, 50 million products and 10 billion orders: about 20 TB in SQL, sharded by customer id for carts and orders, with the product catalogue replicated.", "p95": 150, "p99": 400, "availability": "99.95%", "budget": 14e3 }, "reported": [{ "company": "Amazon", "asked": "Design the database behind a large online store: customers, orders, products and the rest.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/en/advice/amazon-system-design-interview", "date": "2026-04-30", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Requests take 150 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 150, "fix": "Answer product reads from memory and keep every shard well below its limit." }, { "id": "peak", "label": "99.95% of requests succeed at the 80,000 a second peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.95, "fix": "At the peak there are 8,000 writes a second. One SQL primary takes 4,000." }, { "id": "celebrity", "label": "The databases stay under 80% busy when one product takes 20% of requests", "scen": "viral", "metric": "util:sql", "op": "<=", "value": 0.8, "fix": "The shard holding the product takes 20% of what reaches the databases. Cache product reads, and give each shard replicas." }, { "id": "failover", "label": "90% of requests succeed when the primaries fail", "scen": "dbfail", "metric": "avail", "op": ">=", "value": 90, "fix": "Each shard needs a replica to promote, and reads answered by the cache keep working while it happens." }, { "id": "stored", "label": "Every write is stored durably", "scen": "normal", "metric": "writes_stored", "op": ">=", "value": 0.999, "fix": "Writes must reach a database primary; a cache is not storage." }, { "id": "budget", "label": "Costs no more than $14,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 14e3, "fix": "Every SQL replica costs as much as a primary. A cache in front removes the need for most of them." }], "reference": { "summary": "SQL sharded four ways by customer id, each shard with one replica in another zone. A Redis cache answers product and cart reads, so a celebrity product barely reaches its shard.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "App servers' callers" }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 75 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 3, "hit": 0.9 }, { "id": "db", "kind": "sql", "x": 820, "y": 280, "shards": 4, "replicas": 1, "label": "Shards by customer" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]], "decisions": [`Orders and carts are sharded by customer id: "my orders" and "my cart" are single-shard queries, and an order's transaction stays on one shard.`, "Four primaries take 16,000 writes a second against 8,000 at the peak.", "The cache answers 90% of reads, so only a tenth of a celebrity product's reads reach its shard, which has a replica to share them.", "Each shard's replica sits in another zone and is promoted when its primary dies; until then reads keep coming from the cache."], "tradeoffs": ['Sharding by customer makes "all orders for this product" a query across every shard; reports like that run on an analytics copy, not on the live shards.', "Stock for a hot product is a single row that every order updates. Splitting it into several counters (each holding part of the stock) spreads the writes, at the cost of an occasional rebalance.", "Replicas lag the primary by milliseconds; a customer reading their just-placed order is sent to the primary."], "flow": [{ "node": "users", "say": "A customer places an order." }, { "node": "app", "say": "The app server finds the customer's shard from their id." }, { "node": "db", "say": "One transaction on that shard writes the order and its lines." }, { "node": "cache", "say": "Another customer views the celebrity's product: answered from memory." }] }, "alt": [{ "name": "Six shards and a bigger cache", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 75 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 4, "hit": 0.95 }, { "id": "db", "kind": "sql", "x": 820, "y": 280, "shards": 6, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]] }], "bad": [{ "name": "One primary with many replicas", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 75 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 3, "hit": 0.9 }, { "id": "db", "kind": "sql", "x": 820, "y": 280, "replicas": 4 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]] }, { "name": "Many shards, no cache", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 75 }, { "id": "db", "kind": "sql", "x": 820, "y": 280, "shards": 12, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "db"]] }] }, { "id": "status-search", "title": "Design search over a social network's status posts", "level": "hard", "order": 38, "minutes": 50, "experience": ["senior", "staff"], "topics": ["Real-time indexing", "Scatter-gather", "Index freshness"], "concepts": ["search", "stream processing", "sharding"], "lessons": ["problem:product-search", "concept:search", "concept:stream-processing", "concept:sharding"], "brief": `People search a social network's status posts by keyword: "concert tonight", "power cut". New posts arrive constantly and should be searchable within seconds. The search service gets 30,000 requests a second: seven in ten are searches and three in ten are new posts to index. The index is split by post into shards, so each search asks every shard and merges the best matches, while each new post is written to just one shard. When indexing slows down, search results go stale, which is exactly when people search for breaking news.`, "functional": ["Index a new post so it can be found by its words.", "Search posts by keyword, newest and most relevant first."], "nonfunctional": ["Searches are fast: p95 under 200 ms.", "Every new post passes through a durable stream before it is indexed.", "After indexing slows for 30 seconds, it catches up within 60 seconds.", "The index stays under 75% busy at the peak, searches and indexing together.", "Losing an availability zone costs no more than 2% of requests."], "limits": "The search index asks one copy of every shard for each search and waits for the slowest, while each new post is indexed on every copy of one shard. It does not model ranking or the inverted index itself; the search lesson covers both.", "hints": ["A search asks every shard; a new post goes to one. What does adding shards do to each?", "If posts are indexed inside the request that creates them, what happens to posting when the index is slow?", "Fresh results depend on indexers keeping up. How much spare do they need to catch up within a minute after a slow spell?", "Copies of each shard add search capacity; shards add indexing capacity."], "traffic": { "rps": 3e4, "peak": 6e4, "spike": 72e3, "reads": 0.7, "scatter": true, "storage": "About 1 billion new posts a day, kept searchable for 30 days: an inverted index of a few tens of terabytes, split by post id.", "p95": 200, "p99": 500, "availability": "99.9%", "budget": 6e4 }, "reported": [{ "company": "Meta", "asked": "Design search over people's status posts (the question named Facebook).", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports", "url": "https://igotanoffer.com/blogs/tech/meta-system-design-interview", "date": "", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Searches take 200 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 200, "fix": "Keep the index lightly loaded: each search waits for the slowest shard." }, { "id": "stream", "label": "Every new post goes through a durable stream before indexing", "scen": "normal", "metric": "writes_queued", "op": ">=", "value": 0.99, "fix": "Append new posts to a Kafka log; indexers read it and write to the index." }, { "id": "fresh", "label": "After indexing slows for 30 seconds, it catches up within 60 seconds", "scen": "backlog", "metric": "drain_s", "op": "<=", "value": 60, "fix": "Indexers need clear spare capacity above the posting rate." }, { "id": "index", "label": "The index stays under 75% busy at the peak", "scen": "peak", "metric": "util:search", "op": "<=", "value": 0.75, "fix": "Searches ask every shard, so search capacity comes from copies; every copy of a shard indexes each of its posts, so indexing capacity comes from shards. Balance both." }, { "id": "zone", "label": "98% of requests succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 98, "fix": "Spread copies of every shard over three zones, with room for a third of them to be gone." }, { "id": "budget", "label": "Costs no more than $60,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 6e4, "fix": "Machines are copies × shards: each extra shard is another machine in every copy. Add shards only for indexing, copies only for searches." }], "reference": { "summary": "New posts are appended to Kafka; indexers write each one to its shard. Search servers ask all five shards of the index, each kept on 40 copies, through a small cache of popular searches.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Members" }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "web", "kind": "web", "x": 400, "y": 280, "n": 15, "label": "Search API" }, { "id": "qc", "kind": "cache", "x": 600, "y": 140, "n": 2, "hit": 0.3, "label": "Popular searches" }, { "id": "log", "kind": "kafka", "x": 600, "y": 420, "n": 2, "label": "New posts" }, { "id": "ix", "kind": "app", "x": 760, "y": 420, "n": 12, "label": "Indexers" }, { "id": "idx", "kind": "search", "x": 900, "y": 260, "n": 40, "shards": 5, "label": "Index" }], "edges": [["users", "lb"], ["lb", "web"], ["web", "qc"], ["web", "log"], ["qc", "idx"], ["log", "ix"], ["ix", "idx"]], "decisions": ["Posts go to Kafka first, so a slow index delays freshness but never fails a post.", "Twelve indexers apply 14,400 posts a second against 9,000 normally: a 30-second slow spell is cleared in under a minute.", "Five shards of the index, each on 40 copies (200 machines): a search asks all five shards, so search capacity comes from the copies; each post is indexed on every copy of one shard, so indexing capacity comes from the shards.", 'A small cache of popular searches ("power cut" during a power cut) answers repeats for a few seconds; anything older would be stale.'], "tradeoffs": ["A short cache expiry keeps results fresh but caches less. Breaking-news searches are exactly the repeats a five-second cache helps with.", "Splitting the index by time (today, this week, older) lets most searches ask only the newest part, at the cost of merging when they need more.", "Indexing every word of every post is costly; many systems drop very common words and index only recent posts for real-time search."], "flow": [{ "node": "users", "say": 'Someone posts "power cut on Elm Street".' }, { "node": "web", "say": "The search API appends it to the posts log." }, { "node": "ix", "say": "An indexer adds its words to the shard that owns this post." }, { "node": "users", "say": 'A neighbour searches "power cut".' }, { "node": "idx", "say": "All five shards return their newest matches; the API merges them." }] }, "alt": [{ "name": "A queue and app servers", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 55 }, { "id": "qc", "kind": "cache", "x": 600, "y": 140, "n": 2, "hit": 0.3 }, { "id": "q", "kind": "queue", "x": 600, "y": 420, "n": 2 }, { "id": "ix", "kind": "app", "x": 760, "y": 420, "n": 12 }, { "id": "idx", "kind": "search", "x": 900, "y": 260, "n": 36, "shards": 6 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "qc"], ["app", "q"], ["qc", "idx"], ["q", "ix"], ["ix", "idx"]] }], "bad": [{ "name": "Index inside the posting request", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "web", "kind": "web", "x": 400, "y": 280, "n": 15 }, { "id": "qc", "kind": "cache", "x": 600, "y": 140, "n": 2, "hit": 0.3 }, { "id": "idx", "kind": "search", "x": 900, "y": 260, "n": 40, "shards": 5 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "qc"], ["web", "idx"], ["qc", "idx"]] }, { "name": "Many shards, few copies", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "web", "kind": "web", "x": 400, "y": 280, "n": 15 }, { "id": "qc", "kind": "cache", "x": 600, "y": 140, "n": 2, "hit": 0.3 }, { "id": "log", "kind": "kafka", "x": 600, "y": 420, "n": 2 }, { "id": "ix", "kind": "app", "x": 760, "y": 420, "n": 12 }, { "id": "idx", "kind": "search", "x": 900, "y": 260, "n": 12, "shards": 16 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "qc"], ["web", "log"], ["qc", "idx"], ["log", "ix"], ["ix", "idx"]] }] }, { "id": "photo-feed", "title": "Design a photo app: uploads and a feed", "level": "hard", "order": 39, "minutes": 55, "experience": ["senior"], "topics": ["Media at the edge", "Feed fan-out", "Two read paths"], "concepts": ["cdn", "fan-out", "object storage"], "lessons": ["problem:photo-sharing", "concept:cdn", "concept:object-storage", "concept:queues"], "brief": "A photo app serves 100,000 requests a second, 200,000 in the evening. Half are image downloads (each photo in a few sizes) and half go to the API: opening the feed, liking, following, and posting. Three in a hundred requests write something, mostly new posts, and each new post must appear in the feeds of everyone following its author, 100 people on average. Images are large and never change once uploaded; feeds change all the time. Design both paths, so that a burst of posting after a big event does not hurt anyone scrolling.", "functional": ["Post a photo; it appears in followers' feeds.", "Open the feed: the newest posts from accounts you follow, with their images.", "Download images in the size the screen needs."], "nonfunctional": ["The feed and images load fast: p95 under 200 ms.", "Losing an availability zone costs no more than 2% of requests.", "Image storage serves no more than 10,000 requests a second normally.", "The 200,000 a second evening peak is served.", "After a posting burst, every feed copy is written within 60 seconds."], "limits": "The simulator splits traffic evenly between the wires that leave Users (half images, half API, as in this brief) and multiplies every write a server sends to a database or cache by the average fan-out of 100. It does not model image resizing or celebrity accounts; the news feed challenge covers fan-out in depth and the viral posts challenge covers hot keys.", "hints": ["Images never change after upload. Where should they be served from, and what does storage see then?", "A post becomes 100 feed writes. Which servers should do that copying, and at what pace?", "A burst of posts should become a pile in a log, not a storm of writes on the feed cluster.", "At the evening peak the feed cluster takes the reads plus every copy the workers write. Size it for both."], "traffic": { "rps": 1e5, "peak": 2e5, "spike": 25e4, "reads": 0.97, "fanout": 100, "storage": "About 100 million photos a day in four sizes, about 1 MB in all: 100 TB a day in object storage. Feeds keep the newest 500 post ids per user in memory.", "p95": 200, "p99": 500, "availability": "99.9%", "budget": 16e3 }, "reported": [{ "company": "Meta", "asked": "Design a photo sharing app (the question named Instagram).", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports", "url": "https://igotanoffer.com/blogs/tech/meta-system-design-interview", "date": "", "confidence": "high" }, { "company": "Amazon", "asked": "Design a photo-centred social network (the question named Facebook and Instagram).", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/en/advice/amazon-system-design-interview", "date": "2026-04-30", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Feeds and images load in 200 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 200, "fix": "Images from the edge, feeds from memory." }, { "id": "zone", "label": "98% of requests succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 98, "fix": "Three or more of every part you run, with room for a third of them to be gone. The edge and storage are managed across zones." }, { "id": "origin", "label": "Image storage serves 10,000 requests a second or fewer normally", "scen": "normal", "metric": "reach:blob", "op": "<=", "value": 1e4, "fix": "Put an edge cache in front of image storage; images never change, so they cache well." }, { "id": "peak", "label": "99.9% of requests succeed at the 200,000 a second evening peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "At the peak the API half is 100,000 a second, and the feed cluster takes the reads plus the copies." }, { "id": "burst", "label": "After a posting burst, feed copies are written within 60 seconds", "scen": "spike", "metric": "drain_s", "op": "<=", "value": 60, "fix": "Workers copying posts need spare capacity above the normal posting rate." }, { "id": "budget", "label": "Costs no more than $16,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 16e3, "fix": "Edge capacity is cheap; app servers carrying images are not." }], "reference": { "summary": "Images come from a CDN in front of object storage. The API reads feeds from a Redis cluster and appends posts to Kafka; fan-out workers copy each post into its author's followers' feeds.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Members" }, { "id": "cdn", "kind": "cdn", "x": 240, "y": 460, "hit": 0.95 }, { "id": "img", "kind": "blob", "x": 440, "y": 460, "n": 2, "label": "Images" }, { "id": "lb", "kind": "lb", "x": 240, "y": 160, "n": 3 }, { "id": "api", "kind": "web", "x": 420, "y": 160, "n": 40, "label": "API" }, { "id": "feeds", "kind": "cache", "x": 640, "y": 80, "n": 6, "hit": 0.99, "label": "Feeds" }, { "id": "log", "kind": "kafka", "x": 640, "y": 300, "label": "New posts" }, { "id": "fan", "kind": "worker", "x": 840, "y": 300, "n": 8, "label": "Fan-out workers" }], "edges": [["users", "cdn"], ["users", "lb"], ["cdn", "img"], ["lb", "api"], ["api", "feeds"], ["api", "log"], ["log", "fan"], ["fan", "feeds"]], "decisions": ["Images are written once and never changed, so the edge keeps them for a long time and answers 95% of image requests.", "Storage sees only the edge's misses, about 2,500 a second, and could take every image request if the edge emptied.", "Posts go to Kafka; eight workers copy at most 2,400 posts a second into feeds, 240,000 feed writes, so a burst never overwhelms the feed cluster.", "Feeds are lists of post ids in Redis; the API reads one list and the posts' metadata, and the images load from the edge."], "tradeoffs": ["Copying posts into feeds makes reading cheap and posting expensive; for accounts with millions of followers, real systems merge their posts at read time instead.", "Storing four sizes of every image costs storage but saves resizing on every request; resizing at the edge on demand is the other choice.", "Feeds only in memory are fast but must be rebuilt from the post log after a node is lost."], "flow": [{ "node": "users", "say": "A member posts a photo." }, { "node": "api", "say": "The API appends the post to the log; the image was already uploaded to storage." }, { "node": "fan", "say": "A worker writes the post's id into 100 followers' feeds." }, { "node": "feeds", "say": "A follower opens the app: their feed is one read from memory." }, { "node": "cdn", "say": "The photo itself loads from the nearest edge." }] }, "alt": [{ "name": "App servers and a plain queue", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "cdn", "kind": "cdn", "x": 240, "y": 460, "hit": 0.95 }, { "id": "img", "kind": "blob", "x": 440, "y": 460, "n": 2 }, { "id": "lb", "kind": "lb", "x": 240, "y": 160, "n": 3 }, { "id": "api", "kind": "app", "x": 420, "y": 160, "n": 120 }, { "id": "feeds", "kind": "cache", "x": 640, "y": 80, "n": 6, "hit": 0.99 }, { "id": "q", "kind": "queue", "x": 640, "y": 300 }, { "id": "fan", "kind": "worker", "x": 840, "y": 300, "n": 9 }], "edges": [["users", "cdn"], ["users", "lb"], ["cdn", "img"], ["lb", "api"], ["api", "feeds"], ["api", "q"], ["q", "fan"], ["fan", "feeds"]] }], "bad": [{ "name": "Images straight from storage", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "img", "kind": "blob", "x": 440, "y": 460, "n": 2 }, { "id": "lb", "kind": "lb", "x": 240, "y": 160, "n": 3 }, { "id": "api", "kind": "web", "x": 420, "y": 160, "n": 40 }, { "id": "feeds", "kind": "cache", "x": 640, "y": 80, "n": 6, "hit": 0.99 }, { "id": "log", "kind": "kafka", "x": 640, "y": 300 }, { "id": "fan", "kind": "worker", "x": 840, "y": 300, "n": 8 }], "edges": [["users", "img"], ["users", "lb"], ["lb", "api"], ["api", "feeds"], ["api", "log"], ["log", "fan"], ["fan", "feeds"]] }, { "name": "Too few fan-out workers", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "cdn", "kind": "cdn", "x": 240, "y": 460, "hit": 0.95 }, { "id": "img", "kind": "blob", "x": 440, "y": 460, "n": 2 }, { "id": "lb", "kind": "lb", "x": 240, "y": 160, "n": 3 }, { "id": "api", "kind": "web", "x": 420, "y": 160, "n": 40 }, { "id": "feeds", "kind": "cache", "x": 640, "y": 80, "n": 6, "hit": 0.99 }, { "id": "log", "kind": "kafka", "x": 640, "y": 300 }, { "id": "fan", "kind": "worker", "x": 840, "y": 300, "n": 5 }], "edges": [["users", "cdn"], ["users", "lb"], ["cdn", "img"], ["lb", "api"], ["api", "feeds"], ["api", "log"], ["log", "fan"], ["fan", "feeds"]] }] }, { "id": "proximity", "title": "Design a large-scale nearby places service", "level": "hard", "order": 40, "minutes": 50, "experience": ["senior"], "topics": ["Geo sharding", "Dense areas", "Read replicas"], "concepts": ["geospatial", "replication", "hot keys"], "lessons": ["concept:geospatial", "concept:replication", "concept:sharding", "concept:caching"], "brief": "An app shows places near the person using it: restaurants, shops, friends who are sharing their location. It answers 60,000 searches a second, 120,000 in the evening; two in a hundred requests update a place or a location. Places are stored by map cell and the cells are spread over database shards. Every search is from a slightly different spot, so a cache of results helps only a little. City centres are much denser than anywhere else: the busiest cell gets 3% of searches normally, and during a festival one cell gets 25%.", "functional": ["Find places within a radius of a point, nearest first.", "Add or update a place, or share your own location with friends."], "nonfunctional": ["Searches are fast: p95 under 200 ms.", "The 120,000 a second evening peak is served.", "During a festival, when one cell gets 25% of searches, 99.9% of requests succeed and the databases stay under 80% busy.", "Losing a server costs almost nothing."], "limits": "The simulator puts the busiest cell's share on the one shard that holds it, and lets that shard's read replicas share its reads. It does not model the geometry (geohash or quadtree cells, searching neighbouring cells) or ranking; the geospatial lesson covers both.", "hints": ["Each search is from a different point, so cached results rarely match. What does a 40% hit rate leave for the databases?", "The festival's cell lives on one shard. More shards do not split it. What can serve more reads of the same rows?", "Read replicas copy a whole shard, so the festival's cell is on every replica of its shard.", "Writes are rare here: replicas cost little in write load and add a lot of read capacity."], "traffic": { "rps": 6e4, "peak": 12e4, "spike": 15e4, "reads": 0.98, "hot": 0.03, "viral": 0.25, "storage": "About 200 million places at 1 KB and a few hundred million shared locations: under 1 TB, sharded by map cell.", "p95": 200, "p99": 500, "availability": "99.95%", "budget": 24e3 }, "reported": [{ "company": "Meta", "asked": "Design a proximity service that works at large scale.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports", "url": "https://igotanoffer.com/blogs/tech/meta-system-design-interview", "date": "", "confidence": "medium" }, { "company": "Meta", "asked": "Design a new feature for a social app, for example a tool that shows where your friends are.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports", "url": "https://igotanoffer.com/blogs/tech/meta-system-design-interview", "date": "", "confidence": "low" }], "check": [{ "id": "fast", "label": "Searches take 200 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 200, "fix": "Keep every shard lightly loaded; the cache helps less here than usual." }, { "id": "peak", "label": "99.95% of requests succeed at the 120,000 a second peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.95, "fix": "At the peak about 70,000 searches a second miss the cache. The shards and their replicas must take them." }, { "id": "festival", "label": "99.9% of requests succeed when one cell gets 25% of searches", "scen": "viral", "metric": "avail", "op": ">=", "value": 99.9, "fix": "The festival's shard takes 25% of what reaches the databases. Its replicas share those reads." }, { "id": "dense", "label": "The databases stay under 80% busy during the festival", "scen": "viral", "metric": "util:sql", "op": "<=", "value": 0.8, "fix": "Add read replicas: every replica of a shard can answer reads of its hottest cell." }, { "id": "server", "label": "99.95% of requests succeed when a server dies", "scen": "appfail", "metric": "avail", "op": ">=", "value": 99.95, "fix": "Run enough search servers that losing one leaves room at normal traffic." }, { "id": "budget", "label": "Costs no more than $24,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 24e3, "fix": "Shards that add no help for the dense cell cost as much as replicas that do." }], "reference": { "summary": "Search servers check a small results cache, then query SQL sharded by map cell. Each of the four shards has five read replicas, so the festival's cell can be read from six machines.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "People nearby" }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 3 }, { "id": "web", "kind": "web", "x": 400, "y": 280, "n": 45, "label": "Search servers" }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 3, "hit": 0.4 }, { "id": "db", "kind": "sql", "x": 820, "y": 280, "shards": 4, "replicas": 5, "label": "Places by cell" }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["web", "db"], ["cache", "db"]], "decisions": ["Places are stored by map cell, and cells are spread over four shards; a search reads its cell and the neighbouring ones.", "Five replicas per shard: with 25% of misses on one shard at the festival, that shard's six copies keep it under 80% busy.", "A results cache keyed by rounded position answers 40% of searches, mostly from people standing still.", "Writes go to each shard's primary and are copied to its replicas within a second, which is fine for places and for a friend's location."], "tradeoffs": ["Smaller cells in dense areas (a quadtree, or H3 at a finer level) spread the festival over several shards, at the cost of more cells per search.", "Replicas add read capacity for every cell on the shard, not only the hot one; it is a blunt but reliable tool.", "Rounding positions for the cache key (to about 100 m) raises the hit rate at the cost of slightly less precise results."], "flow": [{ "node": "users", "say": 'Someone at the festival searches "coffee near me".' }, { "node": "web", "say": "A search server finds the cell for their position and its neighbours." }, { "node": "cache", "say": "Nobody searched from this spot a moment ago: a miss." }, { "node": "db", "say": "One of the shard's six copies returns the places in those cells; the server sorts them by distance." }] }, "alt": [{ "name": "App servers and more shards", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 150 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 3, "hit": 0.4 }, { "id": "db", "kind": "sql", "x": 820, "y": 280, "shards": 6, "replicas": 4 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]] }], "bad": [{ "name": "Many shards, one replica each", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 3 }, { "id": "web", "kind": "web", "x": 400, "y": 280, "n": 45 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 3, "hit": 0.4 }, { "id": "db", "kind": "sql", "x": 820, "y": 280, "shards": 12, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["web", "db"], ["cache", "db"]] }, { "name": "A bigger cache instead of replicas", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 3 }, { "id": "web", "kind": "web", "x": 400, "y": 280, "n": 45 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 9, "hit": 0.4 }, { "id": "db", "kind": "sql", "x": 820, "y": 280, "shards": 4, "replicas": 2 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["web", "db"], ["cache", "db"]] }] }, { "id": "leaderboard", "title": "Design a real-time leaderboard for an online game", "level": "hard", "order": 41, "minutes": 45, "experience": ["senior"], "topics": ["A single hot key", "Write smoothing", "Sorted sets"], "concepts": ["hot keys", "stream processing", "caching"], "lessons": ["problem:leaderboard", "problem:top-k", "concept:stream-processing", "concept:caching", "concept:sharding"], "brief": "A battle game shows a live global leaderboard: everyone's rank, and the top 100. Matches end constantly and each end reports new scores: 100,000 requests a second, six in ten of them score updates and the rest players looking at ranks. When a big tournament round ends, traffic doubles for a while. The ranking lives in an in-memory sorted set, and the global board is one key, so 40% of all traffic touches that single key on whichever node holds it. Ranks may lag by a second or two; the game must never stall on the leaderboard.", "functional": ["Record a player's new score when a match ends.", "Show the top 100 and a player's own rank."], "nonfunctional": ["Rank lookups are fast: p95 under 150 ms.", "When a tournament round ends and traffic doubles, 99.9% of requests succeed and the ranking cluster stays under 85% busy.", "Every score update passes through a durable log.", "After score processing slows for 30 seconds, ranks are current again within 60 seconds."], "limits": "The simulator puts the global board's share (40%) on the one cache node that holds it. It counts each score update as one write; real aggregators also combine several updates for the same player into one, which only helps. Regional and friends' boards are not modelled; the reference explains them.", "hints": ["One key lives on one node. With 40% of all traffic on it, how much can the whole cluster take before that node is full?", "Score updates can arrive a second late. What could stand between the game servers and the ranking so updates reach it at a steady pace?", "Size the consumers so that, at the tournament peak, the reads plus the updates they apply fit on the hot node.", "Consumers need spare above the normal update rate to catch up after a slow spell."], "traffic": { "rps": 1e5, "peak": 2e5, "spike": 24e4, "reads": 0.4, "hot": 0.4, "storage": "About 50 million ranked players: the sorted set is a few GB in memory. Every score update is kept in the log for 7 days, so the board can be rebuilt.", "p95": 150, "p99": 400, "availability": "99.9%", "budget": 1e4 }, "reported": [{ "company": "Amazon", "asked": "Design a live ranking system for a large online game (the question named Fortnite).", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/en/advice/amazon-system-design-interview", "date": "2026-04-30", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Rank lookups take 150 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 150, "fix": "Read ranks from the in-memory sorted set and keep its hot node well below its limit." }, { "id": "logged", "label": "Every score update goes through a durable log", "scen": "normal", "metric": "writes_queued", "op": ">=", "value": 0.99, "fix": "Game servers append updates to Kafka; consumers apply them to the ranking." }, { "id": "round", "label": "99.9% of requests succeed when a tournament round ends", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Updates applied straight to the ranking double with the traffic. Let them wait in a log and arrive at a steady pace." }, { "id": "hotnode", "label": "The ranking cluster stays under 85% busy when a round ends", "scen": "peak", "metric": "util:cache", "op": "<=", "value": 0.85, "fix": "Adding nodes cannot split the global board. Cap the updates reaching it with the consumers' size." }, { "id": "current", "label": "After processing slows for 30 seconds, ranks are current within 60 seconds", "scen": "backlog", "metric": "drain_s", "op": "<=", "value": 60, "fix": "Consumers need clear spare capacity above the normal update rate." }, { "id": "budget", "label": "Costs no more than $10,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 1e4, "fix": "Consumers are the main cost: size them for the normal rate plus catch-up, not for the tournament peak." }], "reference": { "summary": "Game servers append score updates to Kafka. Seventy consumers apply them to a Redis sorted set at a steady pace, so the node holding the global board never sees more than it can take; rank lookups read it directly.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Game servers and players" }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 4 }, { "id": "api", "kind": "web", "x": 400, "y": 280, "n": 60, "label": "Rank API" }, { "id": "rank", "kind": "cache", "x": 640, "y": 140, "n": 6, "hit": 0.99, "label": "Sorted sets" }, { "id": "log", "kind": "kafka", "x": 640, "y": 420, "label": "Score updates" }, { "id": "cons", "kind": "app", "x": 820, "y": 420, "n": 70, "label": "Score consumers" }], "edges": [["users", "lb"], ["lb", "api"], ["api", "rank"], ["api", "log"], ["log", "cons"], ["cons", "rank"]], "decisions": ["The global board is one Redis sorted set; ZADD updates a score and ZREVRANK returns a rank in microseconds.", "Updates go through Kafka. Seventy consumers apply at most 84,000 a second, so at a round's end the node holding the board takes 80,000 reads plus 84,000 updates, under its limit.", "Consumers have 40% more capacity than the normal update rate, so after a slow spell ranks are current again within half a minute.", "The log keeps every update for a week: if the node holding the board is lost, a replica takes over and the board can be rebuilt from the log."], "tradeoffs": ["Ranks lag by a second or two at a round's end. Players accept that; a game that stalls on a write they would not.", 'Splitting the global board into shards (by score range) spreads the hot key but makes "what is my rank?" a sum over shards.', "Approximate ranks for players outside the top 10,000 (by score bucket) are much cheaper and nobody notices the difference between rank 812,113 and 812,140."], "flow": [{ "node": "users", "say": "A match ends; the game server reports Mia's new score." }, { "node": "api", "say": "The API appends the update to the log and answers." }, { "node": "cons", "say": "A consumer applies it to the global sorted set." }, { "node": "rank", "say": "Mia opens the leaderboard: her rank comes straight from the sorted set." }] }, "alt": [{ "name": "A plain queue, fewer API servers", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 4 }, { "id": "api", "kind": "web", "x": 400, "y": 280, "n": 55 }, { "id": "rank", "kind": "cache", "x": 640, "y": 140, "n": 6, "hit": 0.99 }, { "id": "q", "kind": "queue", "x": 640, "y": 420, "n": 3 }, { "id": "cons", "kind": "app", "x": 820, "y": 420, "n": 68 }], "edges": [["users", "lb"], ["lb", "api"], ["api", "rank"], ["api", "q"], ["q", "cons"], ["cons", "rank"]] }], "bad": [{ "name": "Updates straight into the ranking", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 4 }, { "id": "api", "kind": "web", "x": 400, "y": 280, "n": 60 }, { "id": "rank", "kind": "cache", "x": 640, "y": 140, "n": 12, "hit": 0.99 }], "edges": [["users", "lb"], ["lb", "api"], ["api", "rank"]] }, { "name": "Consumers sized for the tournament", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 4 }, { "id": "api", "kind": "web", "x": 400, "y": 280, "n": 60 }, { "id": "rank", "kind": "cache", "x": 640, "y": 140, "n": 6, "hit": 0.99 }, { "id": "log", "kind": "kafka", "x": 640, "y": 420 }, { "id": "cons", "kind": "app", "x": 820, "y": 420, "n": 110 }], "edges": [["users", "lb"], ["lb", "api"], ["api", "rank"], ["api", "log"], ["log", "cons"], ["cons", "rank"]] }] }, { "id": "api-volume", "title": "Design for a growing volume of API calls", "level": "hard", "order": 42, "minutes": 45, "experience": ["senior"], "topics": ["Gateways", "Load shedding", "Slow dependencies"], "concepts": ["rate limiting", "load balancing", "latency"], "lessons": ["problem:api-metering", "concept:http-apis", "concept:rate-limiting", "concept:load-balancing", "concept:microservices"], "brief": "A company's public REST API is called by thousands of client apps: 50,000 calls a second today, 100,000 at the daily peak, and some clients occasionally go wild and push the total to 200,000. Every call goes through an API gateway (authentication, routing, per-client quotas) to services behind it. One in five calls changes data. The database behind the services sometimes slows down. Design the path so growth is handled, wild clients are slowed at the edge, and a slow database does not turn into failed calls.", "functional": ["Authenticate each call and route it to the right service.", "Enforce a quota per client and reject calls over it (HTTP 429).", "Serve reads and writes from the services behind the gateway."], "nonfunctional": ["Calls are fast: p95 under 150 ms.", "The 100,000 a second peak is served, with the gateways under 80% busy.", "When clients push 200,000 a second, the services stay under 90% busy.", "Every call reaching the services has passed a quota check.", "When the database gets five times slower, 99.9% of calls still succeed."], "limits": "The simulator applies a rate limiter as a cap on what passes. It does not tell clients apart; the reference explains per-client token buckets, which reject only the wild clients. Retries and circuit breakers are not modelled; the reference explains why both need limits.", "hints": ["An API gateway does real work on every call: authentication, routing, quotas. How many does the peak need?", "The wild clients should get 429s before they cost anything. Where does a quota check belong?", "A rate limiter's allowance should sit above the peak and below the wild clients' surge.", "A slower database holds every request longer. Keep it well below its limit, and answer reads from memory where you can."], "traffic": { "rps": 5e4, "peak": 1e5, "spike": 2e5, "reads": 0.8, "storage": "Service data is a few terabytes in sharded SQL; quotas and API keys are small and cached at the gateways.", "p95": 150, "p99": 400, "availability": "99.95%", "budget": 16e3 }, "reported": [{ "company": "Amazon", "asked": "How would you keep calls from clients to REST services working as their volume grows?", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/en/advice/amazon-system-design-interview", "date": "2026-04-30", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Calls take 150 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 150, "fix": "Keep every tier, gateways included, lightly loaded, and answer reads from memory." }, { "id": "peak", "label": "99.95% of calls succeed at the 100,000 a second peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.95, "fix": "The quota allowance and every tier behind it must cover the peak." }, { "id": "gateway", "label": "Gateways stay under 80% busy at the peak", "scen": "peak", "metric": "util:gateway", "op": "<=", "value": 0.8, "fix": "One gateway handles 25,000 calls a second here. Size the group for the peak with headroom." }, { "id": "wild", "label": "Services stay under 90% busy when clients push 200,000 a second", "scen": "spike", "metric": "util:app", "op": "<=", "value": 0.9, "fix": "Reject the excess at the edge with quotas, before it reaches the services." }, { "id": "quota", "label": "Every call reaching the services has passed a quota check", "scen": "normal", "metric": "guarded", "op": ">=", "value": 0.99, "fix": "Put a rate limiter on the path into the services." }, { "id": "slowdb", "label": "99.9% of calls succeed when the database gets five times slower", "scen": "slowdep", "metric": "avail", "op": ">=", "value": 99.9, "fix": "A slower database waits longer at the same load; keep it far from its limit and cache reads." }, { "id": "budget", "label": "Costs no more than $16,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 16e3, "fix": "Services sized for the wild clients cost money every day. Quotas are cheap." }], "reference": { "summary": "Per-client quotas reject wild clients at the edge. Gateways authenticate and route to app servers, which read through a cache and write to SQL sharded three ways with a replica each.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Client apps" }, { "id": "rl", "kind": "ratelimit", "x": 220, "y": 280, "n": 12, "label": "Client quotas" }, { "id": "lb", "kind": "lb", "x": 360, "y": 280, "n": 3 }, { "id": "gw", "kind": "gateway", "x": 500, "y": 280, "n": 6 }, { "id": "app", "kind": "app", "x": 660, "y": 280, "n": 115, "label": "Services" }, { "id": "cache", "kind": "cache", "x": 840, "y": 140, "n": 3, "hit": 0.9 }, { "id": "db", "kind": "sql", "x": 900, "y": 340, "shards": 6, "replicas": 1 }], "edges": [["users", "rl"], ["rl", "lb"], ["lb", "gw"], ["gw", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]], "decisions": ["Quota checks allow 120,000 calls a second in all: above the peak, far below the wild 200,000. In production each client has its own token bucket, so only the wild ones get 429s.", "Six gateways take 150,000 calls a second, so the peak keeps them under 70% busy.", "115 app servers take 138,000 a second; the allowance in front means they never see more than 120,000.", "Reads come from the cache; writes go to six SQL shards that run at about half capacity at the peak, so a five-times slower database still answers in time."], "tradeoffs": ["Rejecting with 429 pushes work back to clients; good clients retry with backoff, and the API's documentation must say so.", "Autoscaling the services can absorb some growth, but it takes minutes; quotas act in milliseconds. Use both.", "Retries inside the services amplify load during an outage; a retry budget and a circuit breaker stop a slow database from turning into a storm."], "flow": [{ "node": "users", "say": "A client app calls GET /orders/77." }, { "node": "rl", "say": "The client is within its quota." }, { "node": "gw", "say": "The gateway checks the API key and routes the call to the orders service." }, { "node": "app", "say": "The service reads the order through the cache." }, { "node": "db", "say": "A miss is read from the order's shard." }] }, "alt": [{ "name": "Seven gateways, a warmer cache", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "rl", "kind": "ratelimit", "x": 220, "y": 280, "n": 12 }, { "id": "lb", "kind": "lb", "x": 360, "y": 280, "n": 3 }, { "id": "gw", "kind": "gateway", "x": 500, "y": 280, "n": 7 }, { "id": "app", "kind": "app", "x": 660, "y": 280, "n": 115 }, { "id": "cache", "kind": "cache", "x": 840, "y": 140, "n": 3, "hit": 0.95 }, { "id": "db", "kind": "sql", "x": 900, "y": 340, "shards": 6, "replicas": 1 }], "edges": [["users", "rl"], ["rl", "lb"], ["lb", "gw"], ["gw", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]] }], "bad": [{ "name": "Scale everything for the wild clients", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 360, "y": 280, "n": 4 }, { "id": "gw", "kind": "gateway", "x": 500, "y": 280, "n": 10 }, { "id": "app", "kind": "app", "x": 660, "y": 280, "n": 180 }, { "id": "cache", "kind": "cache", "x": 840, "y": 140, "n": 3, "hit": 0.9 }, { "id": "db", "kind": "sql", "x": 900, "y": 340, "shards": 6, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "gw"], ["gw", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]] }, { "name": "Quotas, but too few gateways and shards", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "rl", "kind": "ratelimit", "x": 220, "y": 280, "n": 12 }, { "id": "lb", "kind": "lb", "x": 360, "y": 280, "n": 3 }, { "id": "gw", "kind": "gateway", "x": 500, "y": 280, "n": 4 }, { "id": "app", "kind": "app", "x": 660, "y": 280, "n": 110 }, { "id": "cache", "kind": "cache", "x": 840, "y": 140, "n": 3, "hit": 0.9 }, { "id": "db", "kind": "sql", "x": 900, "y": 340, "shards": 3, "replicas": 1 }], "edges": [["users", "rl"], ["rl", "lb"], ["lb", "gw"], ["gw", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]] }] }, { "id": "cluster-redundancy", "title": "Design redundancy for a compute cluster", "level": "hard", "order": 43, "minutes": 40, "experience": ["senior", "staff"], "topics": ["N+1 and zone spread", "Failure budgets", "Cost of spare capacity"], "concepts": ["fault tolerance", "replication", "scaling"], "lessons": ["concept:fault-tolerance", "concept:replication", "concept:load-balancing", "concept:cap"], "brief": 'A service runs in one cloud region with three availability zones. It takes 30,000 requests a second, 45,000 at the daily peak; one in five writes. The business wants it to keep working through the failures that actually happen: a server dying (several times a day), a database node dying (several times a month) and a whole zone going dark (a few times a year). Spare capacity costs money every hour, so the answer is not "double everything": it is exactly enough spare, in the right places.', "functional": ["Serve the service's reads and writes from a stateless tier and a replicated data store.", "Detect a failed server, node or zone and stop sending it traffic within seconds."], "nonfunctional": ["Requests are fast: p95 under 150 ms.", "The 45,000 a second peak is served.", "Losing a server costs nothing measurable: 99.99% of requests succeed.", "Losing a database node costs almost nothing: 99.9% succeed.", "Losing a whole zone costs almost nothing: 99.5% succeed.", "The whole design costs no more than $8,000 a month."], "limits": "The simulator spreads every group round-robin over three zones, so a zone takes ⌈n÷3⌉ of each, and a NoSQL cluster of three or more loses one node when a node dies. It does not model replication lag or quorum settings; the reference explains how a replication factor of 3 across zones keeps every key readable.", "hints": ["A zone failure takes a third of every group. Size each group so two thirds of it carry normal traffic under about 85% busy.", "A group of one in a zone that fails is gone. A group of two loses half. How many instances does a group need to survive a zone?", "A NoSQL store keeps copies of each key in several zones, so it survives a node or a zone without a failover pause. A single SQL primary does not.", "Count the cost: every spare instance is paid for every hour."], "traffic": { "rps": 3e4, "peak": 45e3, "spike": 6e4, "reads": 0.8, "storage": "A few terabytes of service data, three copies of every key in three zones.", "p95": 150, "p99": 400, "availability": "99.99%", "budget": 8e3 }, "reported": [{ "company": "Google", "asked": "Plan a cloud deployment that keeps a compute cluster running when parts of it fail.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports on Glassdoor", "url": "https://igotanoffer.com/blogs/tech/google-system-design-interview", "date": "2022-11-14", "confidence": "medium" }], "check": [{ "id": "fast", "label": "Requests take 150 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 150, "fix": "Keep every group lightly loaded and answer most reads from memory." }, { "id": "peak", "label": "99.9% of requests succeed at the 45,000 a second peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Size every group for the peak with all its instances up." }, { "id": "server", "label": "99.99% of requests succeed when a server dies", "scen": "appfail", "metric": "avail", "op": ">=", "value": 99.99, "fix": "Every server group needs at least one spare instance (N+1)." }, { "id": "node", "label": "99.9% of requests succeed when a database node dies", "scen": "dbfail", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Use a replicated store of three or more nodes with room for one to be gone; a lone SQL primary pauses writes and reads while it fails over." }, { "id": "zone", "label": "99.5% of requests succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99.5, "fix": "Every group, cache and store included, needs three or more instances and enough capacity in two thirds of them." }, { "id": "budget", "label": "Costs no more than $8,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 8e3, "fix": "Spare capacity is a third per group for a zone failure, not double. Trim groups sized past that." }], "reference": { "summary": "Every group runs in three zones with a third spare: load balancers, app servers, a Redis cluster and a six-node NoSQL store with three copies of each key. Losing a server, a node or a zone leaves two thirds of everything, which is enough.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Callers" }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 45 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 3, "hit": 0.8 }, { "id": "store", "kind": "nosql", "x": 820, "y": 280, "n": 6, "label": "Replicated store" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "store"], ["cache", "store"]], "decisions": ["45 app servers, 15 per zone: two zones (30 servers, 36,000 a second) carry normal traffic at 83% busy; all three carry the peak.", "Three load balancers and three cache nodes, one per zone, so a zone takes one of each.", "A six-node NoSQL store with every key copied to three nodes in three zones: no failover pause when a node or a zone dies.", "Nothing is doubled: each group has exactly the third it needs to lose."], "tradeoffs": ["Sizing for a zone loss at normal traffic, not at the peak, saves a third of the cost; a zone failure at the daily peak would be slower. Most businesses accept that risk; some cannot.", "SQL with a synchronous replica in another zone gives stronger consistency but pauses for failover; the NoSQL store trades that for always-on writes with conflict rules.", "Region-wide disasters need a second region; that doubles the cost and is not simulated here."], "flow": [{ "node": "users", "say": "Zone B goes dark." }, { "node": "lb", "say": "Health checks remove zone B's load balancer and servers within seconds." }, { "node": "app", "say": "Thirty servers in zones A and C carry the traffic at 83% busy." }, { "node": "store", "say": "Every key still has two copies in A and C; reads and writes carry on." }] }, "alt": [{ "name": "Three fewer app servers, a bigger store", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 42 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 3, "hit": 0.8 }, { "id": "store", "kind": "nosql", "x": 820, "y": 280, "n": 9 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "store"], ["cache", "store"]] }], "bad": [{ "name": "Double everything, one SQL primary", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 76 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 2, "hit": 0.8 }, { "id": "store", "kind": "sql", "x": 820, "y": 280, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "store"], ["cache", "store"]] }, { "name": "Sized for the peak with no spare", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 38 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "hit": 0.8 }, { "id": "store", "kind": "nosql", "x": 820, "y": 280, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "store"], ["cache", "store"]] }] }, { "id": "payments", "title": "Design a payment processing service", "level": "hard", "order": 44, "minutes": 55, "experience": ["senior", "staff"], "topics": ["Synchronous correctness", "Idempotency", "Failover pauses"], "concepts": ["transactions", "idempotency", "replication"], "lessons": ["problem:payments", "concept:transactions", "concept:idempotency", "concept:replication"], "brief": "Shops send payment requests to a payments service, which charges the customer's card through a bank and records the result. It handles 8,000 requests a second, 16,000 on the biggest shopping day; half are new payments and half are shops checking a payment's status. A payment is answered only once its result is safely recorded, because the shop ships goods on that answer. Shops retry when a request times out, so the same payment can arrive twice, and it must never be charged twice.", "functional": ["Take a payment request with an idempotency key, charge the card and record the result.", "Return the stored result for a repeated key instead of charging again.", "Answer a shop's status query for a payment."], "nonfunctional": ["Payments and status checks are fast at the slow end: p99 under 300 ms.", "The 16,000 a second peak is served.", "Every payment is recorded durably before it is answered: no queue in between.", "Losing a server costs nothing: 99.99% succeed.", "When the database primaries fail, 75% of requests still succeed: only the failing shards' payments pause for the 15-second failover."], "limits": "The simulator does not model the bank's API; its time is part of the app servers' service time. It checks capacity, the slow end of latency, durability and failures. Idempotency itself is not simulated; the reference explains the key table and the unique constraint that make a retry return the first result.", "hints": ["Half the traffic is new payments, each a write that must be on disk before the answer. How many writes a second does the peak bring, and how many can one SQL primary take?", "A payment cannot wait in a queue for a worker; the shop is waiting for the answer. Writes go straight to the database.", "Status checks repeat a lot right after a payment. What can answer them without the primary?", "When a primary fails, its payments pause until a replica is promoted. Status checks answered from memory keep working."], "traffic": { "rps": 8e3, "peak": 16e3, "spike": 2e4, "reads": 0.5, "storage": "About 300 million payments a year at 2 KB plus their idempotency keys: under 1 TB a year in SQL, sharded by merchant.", "p95": 150, "p99": 300, "availability": "99.99%", "budget": 9e3 }, "check": [{ "id": "tail", "label": "Requests take 300 ms or less at p99", "scen": "normal", "metric": "p99", "op": "<=", "value": 300, "fix": "Keep the primaries well under their limit; waiting time at a busy primary is what fills the slow end." }, { "id": "peak", "label": "99.99% of requests succeed at the 16,000 a second peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.99, "fix": "At the peak there are 8,000 payment writes a second. One SQL primary takes 4,000." }, { "id": "stored", "label": "Every payment is recorded durably", "scen": "normal", "metric": "writes_stored", "op": ">=", "value": 0.9999, "fix": "Payment results must be written to the database before the answer, not to a cache or a queue." }, { "id": "sync", "label": "No payment waits in a queue before it is recorded", "scen": "normal", "metric": "writes_queued", "op": "<=", "value": 0.01, "fix": "The shop ships goods on the answer, so the result must be recorded before it is given. A queue would answer first and record later." }, { "id": "server", "label": "99.99% of requests succeed when a server dies", "scen": "appfail", "metric": "avail", "op": ">=", "value": 99.99, "fix": "Run enough app servers that losing one leaves room." }, { "id": "failover", "label": "75% of requests succeed when the primaries fail", "scen": "dbfail", "metric": "avail", "op": ">=", "value": 75, "fix": "Every shard needs a replica to promote; status checks answered by a cache carry on during the switch." }, { "id": "budget", "label": "Costs no more than $9,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 9e3, "fix": "Shards and replicas are the expensive part. Size them for the peak's writes, with room." }], "reference": { "summary": "App servers write each payment to SQL sharded four ways by merchant, with a replica per shard, before answering. A Redis cache answers repeated status checks.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Shops" }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 20, "label": "Payments API" }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 2, "hit": 0.9, "label": "Status" }, { "id": "db", "kind": "sql", "x": 820, "y": 280, "shards": 4, "replicas": 1, "label": "Payments" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]], "decisions": ["Each payment writes its idempotency key and result in one transaction; a unique constraint on the key means a retry finds the first result instead of charging again.", "Four shards by merchant take 16,000 writes a second against 8,000 at the peak, so each primary stays near half busy and the slow end stays short.", "Each shard has a replica in another zone, promoted on failure. Payments on that shard pause for the switch; shops retry with the same key.", "Status checks come from a cache filled when the payment is recorded."], "tradeoffs": ["Answering only after the write is durable makes every payment wait for the disk; answering earlier would be faster and occasionally wrong, which is not acceptable here.", "A synchronous replica would lose nothing on failover but adds its round trip to every payment; an asynchronous one is faster but may lose the last moment's writes, which the idempotency key then lets the shop retry safely.", "Calls to the bank should have their own timeout and retry budget; a slow bank must not hold every app server thread."], "flow": [{ "node": "users", "say": 'A shop sends "charge $40" with key ord-981.' }, { "node": "app", "say": "The payments API checks the key: new. It charges the card through the bank." }, { "node": "db", "say": "The key and the result are written in one transaction on the merchant's shard." }, { "node": "users", "say": "The shop's request timed out, so it retries with the same key." }, { "node": "cache", "say": "The status for ord-981 is found: the first result is returned, nothing is charged twice." }] }, "alt": [{ "name": "Three shards with two replicas", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 20 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 2, "hit": 0.9 }, { "id": "db", "kind": "sql", "x": 820, "y": 280, "shards": 3, "replicas": 2 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]] }], "bad": [{ "name": "Payments queued for later", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 20 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 2, "hit": 0.9 }, { "id": "q", "kind": "queue", "x": 600, "y": 420 }, { "id": "w", "kind": "worker", "x": 760, "y": 420, "n": 20 }, { "id": "db", "kind": "sql", "x": 900, "y": 280, "shards": 4, "replicas": 1 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "q"], ["cache", "db"], ["q", "w"], ["w", "db"]] }, { "name": "One primary with replicas", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 400, "y": 280, "n": 20 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 2, "hit": 0.9 }, { "id": "db", "kind": "sql", "x": 820, "y": 280, "replicas": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]] }] }, { "id": "flight-search", "title": "Design flight search for a travel app", "level": "hard", "order": 45, "minutes": 45, "experience": ["senior"], "topics": ["Fan-out to partitions", "Slow partitions", "Result caching"], "concepts": ["latency", "caching", "search"], "lessons": ["concept:latency", "concept:caching", "concept:search", "concept:fault-tolerance"], "brief": "A travel app searches flights. Fares are stored split by airline group, so a search for London to Tokyo on 3 May asks every partition and merges the cheapest options. The app gets 40,000 requests a second, 80,000 during holiday sales; one in twenty is a booking. Popular routes are searched again and again, but fares change, so cached results expire within minutes. Some days the fare store gets slow, and because every search waits for the slowest partition, that is when the app feels broken.", "functional": ["Search flights between two airports on a date, cheapest first, from every partition.", "Book a flight from the results."], "nonfunctional": ["Searches are fast: p95 under 100 ms.", "The 80,000 a second holiday sale is served.", "When the fare store gets five times slower, p99 stays under 150 ms.", "When the results cache restarts empty, 99.5% of requests still succeed."], "limits": "The simulator makes every search ask every partition of the fare store and wait for the slowest; a booking goes to one partition. It does not model fare rules, seat holds or the airlines' own systems; the reference explains holds with an expiry.", "hints": ["A search waits for the slowest partition. With 12 partitions, how likely is it that at least one is having a slow moment?", "Fewer, larger partitions mean fewer waits per search. Copies of the store add capacity.", "When every partition gets five times slower, only searches that reach the store feel it. How many reach it?", "A popular route searched a thousand times a minute needs to be computed once a minute."], "traffic": { "rps": 4e4, "peak": 8e4, "spike": 96e3, "reads": 0.95, "scatter": true, "storage": "Fares for about 50,000 routes over the next year from 500 airlines: a few hundred gigabytes, refreshed constantly from fare feeds.", "p95": 100, "p99": 150, "availability": "99.9%", "budget": 12e3 }, "reported": [{ "company": "Meta", "asked": "Design an app for finding flights.", "verified": "2026-12-05", "source": "IGotAnOffer, from candidate interview reports", "url": "https://igotanoffer.com/blogs/tech/meta-system-design-interview", "date": "", "confidence": "low" }], "check": [{ "id": "fast", "label": "Searches take 100 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 100, "fix": "Answer popular searches from the cache and keep the fare store lightly loaded." }, { "id": "sale", "label": "99.9% of requests succeed during the holiday sale", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Every search miss asks every partition; the store's copies must take the sale's misses." }, { "id": "slowstore", "label": "p99 stays under 150 ms when the fare store gets five times slower", "scen": "slowdep", "metric": "p99", "op": "<=", "value": 150, "fix": "The slowest partition sets each search's time. Fewer partitions per search, a lighter load on each, and a higher cache hit rate all shorten it." }, { "id": "cold", "label": "99.5% of requests succeed when the results cache restarts empty", "scen": "cold", "metric": "avail", "op": ">=", "value": 99.5, "fix": "With an empty cache every search reaches the store. Give it copies enough for that." }, { "id": "budget", "label": "Costs no more than $12,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 12e3, "fix": "Every partition is on every copy of the store; extra partitions multiply cost without adding search capacity." }], "reference": { "summary": "Search servers check a cache of recent results by route and date. Misses ask the fare store, split into four partitions on three copies, and merge the answers once the slowest returns.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Travellers" }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "web", "kind": "web", "x": 400, "y": 280, "n": 25, "label": "Search servers" }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 3, "hit": 0.8, "label": "Recent results" }, { "id": "fares", "kind": "nosql", "x": 820, "y": 280, "n": 3, "shards": 4, "label": "Fare store" }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["web", "fares"], ["cache", "fares"]], "decisions": ["Results are cached by route and date for two minutes; popular routes are computed once and answered from memory 80% of the time.", "Four partitions, not twelve: each search waits for four answers, so a slow moment on any one partition hurts less often.", "Three copies of the store take 45,000 searches a second, more than the 38,000 that reach it when the cache is empty.", "Bookings write to the one partition that holds the fare, with a seat hold that expires if payment does not follow."], "tradeoffs": ["Cached fares can be a minute or two old; the price is checked again at booking, and the traveller is told if it changed.", "Asking a second copy when the first is slow (hedging) cuts the slow end further, at the cost of some extra load.", "Splitting by route instead of by airline makes a search ask one partition, but popular routes become hot partitions."], "flow": [{ "node": "users", "say": "Someone searches London to Tokyo on 3 May." }, { "node": "web", "say": "A search server looks for recent results for that route and date." }, { "node": "cache", "say": "None from the last two minutes: a miss." }, { "node": "fares", "say": "All four partitions return their cheapest fares; the server merges them once the slowest has answered." }] }, "alt": [{ "name": "Two partitions, more caching", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "web", "kind": "web", "x": 400, "y": 280, "n": 25 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 3, "hit": 0.85 }, { "id": "fares", "kind": "nosql", "x": 820, "y": 280, "n": 3, "shards": 2 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["web", "fares"], ["cache", "fares"]] }], "bad": [{ "name": "Twelve small partitions on two copies", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "web", "kind": "web", "x": 400, "y": 280, "n": 25 }, { "id": "cache", "kind": "cache", "x": 600, "y": 140, "n": 3, "hit": 0.8 }, { "id": "fares", "kind": "nosql", "x": 820, "y": 280, "n": 2, "shards": 12 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["web", "fares"], ["cache", "fares"]] }, { "name": "No results cache", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 230, "y": 280, "n": 2 }, { "id": "web", "kind": "web", "x": 400, "y": 280, "n": 25 }, { "id": "fares", "kind": "nosql", "x": 820, "y": 280, "n": 3, "shards": 4 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "fares"]] }] }, { "id": "live-chat", "title": "Design live message delivery for a chat app", "level": "hard", "order": 46, "minutes": 45, "experience": ["mid", "senior"], "topics": ["WebSockets", "Push vs polling", "Connection capacity"], "concepts": ["real-time updates", "load balancing", "fault tolerance"], "lessons": ["concept:realtime", "problem:chat", "concept:capacity", "concept:regions-zones"], "brief": `A chat app has about 1.5 million people online at once, 2.2 million in the evening. Today every open app asks the servers "anything new for me?" every 5 seconds, which is 294,000 requests a second, and almost every answer is "no". About 6,000 messages a second are actually sent. A new message should appear on the recipient's screen at once, not up to 5 seconds later, and the servers should stop drowning in empty checks. Design how messages reach online phones.`, "functional": ["An online user receives a new message the moment it is sent.", "Sending a message stores it and delivers it to the recipient's open connection."], "nonfunctional": ["Everyone online can stay connected, 2.2 million at the evening peak.", "The app servers only handle real messages, not empty checks.", "Sends and checks answer in 150 ms or less at p95.", "Losing an availability zone disconnects at most 1% of users or requests."], "limits": "The simulator counts users online as the check rate times the 5 second poll interval (Little's law) and gives each gateway instance 100,000 open connections. It does not model the reconnect storm when a gateway dies (every user on it reconnects at once), presence, typing indicators or delivery to offline phones; the reference explains how jittered reconnects and a push notification for offline users handle them.", "hints": ["1.5 million people each checking every 5 seconds: how many requests a second is that, and how many of them carry a message?", "What if each phone kept one connection open and the server pushed messages down it? What would the app servers still see?", "A WebSocket gateway's limit is open connections, not requests. How many instances hold 2.2 million, and how many after losing a third of them in a zone?", "The checks never reach the app servers any more. Size those for the 6,000 messages a second, with peak headroom."], "traffic": { "rps": 3e5, "peak": 45e4, "spike": 54e4, "reads": 0.98, "poll": 5, "storage": "About 520 million messages a day at 200 bytes: roughly 100 GB a day of message history.", "p95": 150, "p99": 400, "availability": "99.9%", "budget": 6e3 }, "check": [{ "id": "online", "label": "99.9% of requests succeed with 1.5 million people online", "scen": "normal", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Every online user holds a connection. Users online = checks a second × 5 s; give the gateways enough instances for all of them." }, { "id": "evening", "label": "99.9% succeed at the evening peak, 2.2 million online", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "At the peak 450,000 checks a second means about 2.2 million open connections. Size the gateways for the peak." }, { "id": "servers", "label": "The app servers see 15,000 requests a second or fewer at the peak", "scen": "peak", "metric": "reach:app", "op": "<=", "value": 15e3, "fix": "Polling sends every empty check to the servers. Hold an open connection at a WebSocket gateway and push messages instead; only sends then reach the app servers." }, { "id": "fast", "label": "Sends and checks answer in 150 ms or less at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 150, "fix": "Keep every tier well below its limit; a part near 100% makes everything behind it wait." }, { "id": "zone", "label": "99% still succeed when an availability zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99, "fix": "A third of the gateways go with the zone. The other two thirds must hold everyone online, so size for that." }, { "id": "budget", "label": "Costs no more than $6,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 6e3, "fix": "Serving 300,000 empty checks a second with app servers is expensive. An open connection costs a little memory and no work while nothing happens." }], "reference": { "summary": "Phones keep one WebSocket open to a gateway. Messages go up that connection to the app servers, which store them and push them down the recipient's connection. Empty checks disappear: the gateways answer them by simply holding the connection.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Phones" }, { "id": "ws", "kind": "ws", "x": 300, "y": 280, "n": 34, "label": "Gateways" }, { "id": "app", "kind": "app", "x": 520, "y": 280, "n": 12, "label": "Chat servers" }, { "id": "store", "kind": "nosql", "x": 760, "y": 280, "n": 3, "label": "Messages" }], "edges": [["users", "ws"], ["ws", "app"], ["app", "store"]], "decisions": ["34 gateway instances hold 3.4 million connections: 2.2 million at the evening peak, and still 2.2 million after a zone takes a third of them (12 instances).", "Only the 6,000 messages a second (9,000 at the peak) reach the chat servers, so 12 of them are enough instead of hundreds.", "A message appears at once: it is pushed down the open connection, instead of waiting for the next check, 2.5 seconds later on average.", "Phones connect to the gateways directly by DNS name; each gateway keeps a map of which users it holds, so the chat servers know where to push."], "tradeoffs": ["Open connections tie a user to one gateway. When it dies, everyone on it reconnects at once; jittered backoff spreads that storm out.", "Long polling works through every proxy and is simpler to run, but each delivered message costs a new request and a new connection setup.", "Gateways need a lookup from user to gateway (often in Redis). Keeping it accurate as users move between networks is the hard part."], "flow": [{ "node": "users", "say": "Ana's phone opens one WebSocket when the app starts, and keeps it open." }, { "node": "ws", "say": "The gateway holds the connection. While nothing happens, nothing is sent and no server does any work." }, { "node": "app", "say": "Ben sends a message; a chat server stores it and asks Ana's gateway to push it." }, { "node": "store", "say": "The message is kept for history and for Ana's other devices." }] }, "alt": [{ "name": "More gateways, smaller chat tier", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "ws", "kind": "ws", "x": 300, "y": 280, "n": 40 }, { "id": "app", "kind": "app", "x": 520, "y": 280, "n": 10 }, { "id": "store", "kind": "nosql", "x": 760, "y": 280, "n": 3 }], "edges": [["users", "ws"], ["ws", "app"], ["app", "store"]] }], "bad": [{ "name": "Keep polling, add app servers", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 260, "y": 280, "n": 8 }, { "id": "app", "kind": "app", "x": 480, "y": 280, "n": 250 }, { "id": "cache", "kind": "cache", "x": 660, "y": 160, "n": 4, "hit": 0.95 }, { "id": "store", "kind": "nosql", "x": 800, "y": 300, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "store"], ["app", "store"]] }, { "name": "Gateways sized for today, not the evening", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "ws", "kind": "ws", "x": 300, "y": 280, "n": 16 }, { "id": "app", "kind": "app", "x": 520, "y": 280, "n": 12 }, { "id": "store", "kind": "nosql", "x": 760, "y": 280, "n": 3 }], "edges": [["users", "ws"], ["ws", "app"], ["app", "store"]] }] }, { "id": "assistant-platform", "title": "Design a company-wide AI assistant platform", "level": "hard", "order": 64, "minutes": 60, "experience": ["senior", "staff"], "topics": ["Retrieval-augmented generation", "Guardrails", "Semantic caching", "AI cost"], "concepts": ["retrieval-augmented generation", "guardrails", "semantic caching", "GPU capacity planning"], "lessons": ["problem:rag-chat", "problem:support-agent", "concept:rag-path", "concept:guardrails", "concept:semantic-caching", "concept:ai-cost"], "brief": "A 50,000-person company wants one assistant for everyone. Every request is checked by a guardrail; each question is embedded and searched against 100 million passages from the company's documents; and the 8B model answers from a 4,000-token prompt with a 250-token answer. Logs from a pilot show 30% of questions repeat one asked earlier closely enough to reuse its answer. Traffic is 60 requests a second, 90 at the Monday peak and 120 during an all-hands; 5% of requests save feedback or conversations. The platform team must survive a zone failure and a database node failure, keep answers starting within 1.2 seconds, and stay under $105,000 a month.", "functional": ["Check every request with a guardrail before it goes anywhere else.", "Embed each question, search 100 million passages, and answer with the 8B model from them.", "Reuse an earlier answer when a new question means the same thing.", "Store conversations and feedback."], "nonfunctional": ["Answers start within 1.2 seconds at p95.", "99.5% of requests succeed during an all-hands and when a zone is lost; 99.9% when a database node fails.", "Every request passes the guardrail; at least 25% of questions are answered from the semantic cache.", "Model servers no more than 50% busy at the Monday peak.", "Costs no more than $105,000 a month."], "limits": "Fixed by the challenge: the 8B model, 4,000-token prompts, 250-token answers, 100 million passages, 500 tokens read by the guardrail per request, and a 30% semantic-cache hit rate. The simulator calls the guardrail, the encoder and the vector store once per request in turn, then the cache and the model; it does not model answer quality, which the reference covers with evals.", "hints": ["List the path of one question: guardrail, encoder, vector store, semantic cache, model. Which of those does every request touch, and which only the questions?", "The semantic cache answers 30% of questions. How many reach the model during an all-hands, and how many 8B copies carry that with room for slow 4,000-token prompt reads?", "Every part on the path has to survive a zone failure. Which ones are you running with a single instance?", "100 million vectors at 32 bits cost about $2,200 a month per copy. What does storing them at 8 bits save, and where does the money go instead?"], "traffic": { "rps": 60, "peak": 90, "spike": 120, "reads": 0.95, "model": "8b", "prompt": 4e3, "output": 250, "vectors": 1e8, "tokens": 500, "repeat": 0.3, "storage": "100 million passages (about 100 GB of text and 77 GB of 8-bit vectors), plus about 5 million conversations a day.", "p95": 1200, "p99": 3e3, "availability": "99.5%", "budget": 105e3 }, "check": [{ "id": "first", "label": "Answers start within 1.2 seconds at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 1200, "fix": "Guardrail, encoder and search add about 10 ms together; nearly all the time is the model reading 4,000 tokens and the queue in front of it. Keep the model servers lightly loaded." }, { "id": "all-hands", "label": "99.5% succeed during an all-hands", "scen": "spike", "metric": "avail", "op": ">=", "value": 99.5, "fix": "About 80 questions a second reach the model after the cache. Each 8B copy finishes about 7.2 long-prompt answers a second; keep them well below full." }, { "id": "zone", "label": "99.5% succeed when a zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99.5, "fix": "Every part on the path needs at least two instances, and the model fleet must carry an ordinary day with a third of it gone." }, { "id": "db-node", "label": "99.9% succeed when a database node fails", "scen": "dbfail", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Conversations are read on every question. A key-value cluster of three or more nodes keeps answering when one dies." }, { "id": "guarded", "label": "Every request passes the guardrail (60 a second)", "scen": "normal", "metric": "reach:guard", "op": ">=", "value": 59.9, "fix": "Wire a guardrail to the API servers so every request is checked first." }, { "id": "cached", "label": "At least 25% of questions answered from the semantic cache", "scen": "normal", "metric": "reads_cached", "op": ">=", "value": 0.25, "fix": "Put a semantic cache between the API and the model servers." }, { "id": "monday", "label": "Model servers no more than 50% busy at the Monday peak", "scen": "peak", "metric": "util:gpu", "op": "<=", "value": 0.5, "fix": "Monday sends about 60 questions a second to the model after the cache. Leave room for the all-hands on top." }, { "id": "budget", "label": "Costs no more than $105,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 105e3, "fix": "GPUs are nearly all of the bill. The semantic cache removes 30% of model work, and 8-bit vectors cut the vector store's cost by more than half." }], "reference": { "summary": "The assistant API checks every request with two guardrails, embeds questions on two encoders, searches two copies of a 100 million vector index stored at 8 bits, and asks a semantic cache before nineteen copies of the 8B model. Conversations and feedback live in a three-node key-value store.", "nodes": [{ "id": "users", "kind": "client", "x": 60, "y": 300, "label": "Employees" }, { "id": "lb", "kind": "lb", "x": 180, "y": 300, "n": 2 }, { "id": "app", "kind": "app", "x": 320, "y": 300, "n": 3, "label": "Assistant API" }, { "id": "guard", "kind": "guard", "x": 520, "y": 80, "n": 2, "label": "Guardrail" }, { "id": "enc", "kind": "embed", "x": 520, "y": 190, "n": 2, "label": "Encoder" }, { "id": "vec", "kind": "vector", "x": 520, "y": 300, "n": 2, "bits": 8, "label": "Passages" }, { "id": "sem", "kind": "semcache", "x": 520, "y": 410, "n": 2, "label": "Semantic cache" }, { "id": "llm", "kind": "gpu", "x": 720, "y": 410, "n": 19, "model": "8b", "gpu": "h100", "label": "8B model" }, { "id": "db", "kind": "nosql", "x": 320, "y": 500, "n": 3, "label": "Conversations" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "guard"], ["app", "enc"], ["app", "vec"], ["app", "sem"], ["sem", "llm"], ["app", "db"]], "decisions": ["Every request goes to the guardrail first: 120 requests a second during an all-hands is far below one classifier's 900 a second at 500 tokens, so two copies are for surviving a zone, not for speed.", "The semantic cache answers 30% of questions, so an all-hands sends about 80 a second to the model instead of 114. Nineteen 8B copies finish about 138 long-prompt answers a second: 58% busy then, 43% on Monday.", "Long prompt reads (about 190 ms each) make the queue in front of a busy model server grow fast, so the fleet is sized at about 60% busy at the worst moment.", "8-bit vectors keep each copy of the 100 million passage index at about $940 a month instead of $2,190.", "Three key-value nodes, because every question reads the conversation so far: losing one node leaves two to answer."], "tradeoffs": ["Running the guardrail, retrieval and cache lookup one after another adds about 10 ms; running the guardrail in parallel with retrieval saves a few ms but retrieves for requests that are then blocked.", "The semantic cache must not share answers across people when the answer depends on who is asking (their own leave balance, their team's tickets); those questions bypass it, so the real hit rate may be lower than the pilot's 30%.", "Nineteen H100s are idle at night. Scaling down after hours saves money but a cold copy takes minutes to load the model.", "A reranker and fewer, better passages would shorten the prompt and cut the GPU fleet, at the risk of leaving out the passage that mattered."], "flow": [{ "node": "users", "say": "An employee asks how to claim travel expenses in Germany." }, { "node": "guard", "say": "The guardrail checks the request for prompt injection and policy violations." }, { "node": "enc", "say": "The question is embedded." }, { "node": "vec", "say": "The vector store finds the closest passages among 100 million." }, { "node": "sem", "say": "The semantic cache looks for an earlier question that means the same; 30% of the time it answers here." }, { "node": "llm", "say": "Otherwise an 8B copy reads the 4,000-token prompt and streams the answer." }, { "node": "db", "say": "The exchange is saved with the conversation." }] }, "alt": [{ "name": "Three of each part, small encoder", "nodes": [{ "id": "users", "kind": "client", "x": 60, "y": 300 }, { "id": "lb", "kind": "lb", "x": 180, "y": 300, "n": 2 }, { "id": "app", "kind": "app", "x": 320, "y": 300, "n": 4 }, { "id": "guard", "kind": "guard", "x": 520, "y": 80, "n": 3 }, { "id": "enc", "kind": "embed", "x": 520, "y": 190, "n": 3, "model": "small" }, { "id": "vec", "kind": "vector", "x": 520, "y": 300, "n": 3, "bits": 8, "dims": 384 }, { "id": "sem", "kind": "semcache", "x": 520, "y": 410, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 720, "y": 410, "n": 19, "model": "8b", "gpu": "h100" }, { "id": "db", "kind": "nosql", "x": 320, "y": 500, "n": 4 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "guard"], ["app", "enc"], ["app", "vec"], ["app", "sem"], ["sem", "llm"], ["app", "db"]] }], "bad": [{ "name": "No semantic cache", "nodes": [{ "id": "users", "kind": "client", "x": 60, "y": 300 }, { "id": "lb", "kind": "lb", "x": 180, "y": 300, "n": 2 }, { "id": "app", "kind": "app", "x": 320, "y": 300, "n": 3 }, { "id": "guard", "kind": "guard", "x": 520, "y": 80, "n": 2 }, { "id": "enc", "kind": "embed", "x": 520, "y": 190, "n": 2 }, { "id": "vec", "kind": "vector", "x": 520, "y": 300, "n": 2, "bits": 8 }, { "id": "llm", "kind": "gpu", "x": 720, "y": 410, "n": 19, "model": "8b", "gpu": "h100" }, { "id": "db", "kind": "nosql", "x": 320, "y": 500, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "guard"], ["app", "enc"], ["app", "vec"], ["app", "llm"], ["app", "db"]] }, { "name": "Single guardrail and vector store", "nodes": [{ "id": "users", "kind": "client", "x": 60, "y": 300 }, { "id": "lb", "kind": "lb", "x": 180, "y": 300, "n": 2 }, { "id": "app", "kind": "app", "x": 320, "y": 300, "n": 3 }, { "id": "guard", "kind": "guard", "x": 520, "y": 80, "n": 1 }, { "id": "enc", "kind": "embed", "x": 520, "y": 190, "n": 2 }, { "id": "vec", "kind": "vector", "x": 520, "y": 300, "n": 1, "bits": 8 }, { "id": "sem", "kind": "semcache", "x": 520, "y": 410, "n": 2 }, { "id": "llm", "kind": "gpu", "x": 720, "y": 410, "n": 19, "model": "8b", "gpu": "h100" }, { "id": "db", "kind": "nosql", "x": 320, "y": 500, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "guard"], ["app", "enc"], ["app", "vec"], ["app", "sem"], ["sem", "llm"], ["app", "db"]] }, { "name": "Two-node database, lean fleet", "nodes": [{ "id": "users", "kind": "client", "x": 60, "y": 300 }, { "id": "lb", "kind": "lb", "x": 180, "y": 300, "n": 2 }, { "id": "app", "kind": "app", "x": 320, "y": 300, "n": 3 }, { "id": "guard", "kind": "guard", "x": 520, "y": 80, "n": 2 }, { "id": "enc", "kind": "embed", "x": 520, "y": 190, "n": 2 }, { "id": "vec", "kind": "vector", "x": 520, "y": 300, "n": 2, "bits": 8 }, { "id": "sem", "kind": "semcache", "x": 520, "y": 410, "n": 2 }, { "id": "llm", "kind": "gpu", "x": 720, "y": 410, "n": 12, "model": "8b", "gpu": "h100" }, { "id": "db", "kind": "nosql", "x": 320, "y": 500, "n": 2 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "guard"], ["app", "enc"], ["app", "vec"], ["app", "sem"], ["sem", "llm"], ["app", "db"]] }] }, { "id": "large-model-serving", "title": "Serve a 70B model for an analyst team", "level": "hard", "order": 65, "minutes": 50, "experience": ["senior", "staff"], "topics": ["Large models", "Tensor parallelism", "Quantization", "AI cost"], "concepts": ["model parallelism", "quantization", "GPU memory", "queueing"], "lessons": ["concept:model-parallelism", "concept:gpu-memory", "concept:quantization", "concept:continuous-batching", "concept:ai-capacity"], "brief": "An investment bank's analysts use a 70B model because smaller ones failed its evals on financial reasoning. The weights alone are 140 GB at 16 bits, more than one 80 GB H100 holds. Requests carry 1,000-token prompts and get 250-token answers. Traffic is 10 requests a second, 15 at market open and 20 on results days; 5% save a note. Answers must start within 800 ms, the bank requires surviving a zone failure, and the budget is $65,000 a month.", "functional": ["Answer analysts' questions with the 70B model, streaming the answer.", "Save analysts' notes."], "nonfunctional": ["Answers start within 800 ms at p95.", "99.9% of requests succeed on results days and when a zone is lost.", "Model servers no more than 55% busy at market open.", "Costs no more than $65,000 a month."], "limits": "The model is fixed at 70B with 1,000-token prompts and 250-token answers. Tensor parallelism is modelled as adding the GPUs' compute and memory bandwidth with no communication cost, which flatters 8-way splits a little. 8-bit and 4-bit weights are allowed by the bank only if their evals pass; the simulator does not model the quality difference.", "hints": ["140 GB of weights need at least two H100s at 16 bits, and those two have little memory left for the KV cache. Click the model server and compare 2, 4 and 8 GPUs per copy.", "Bigger splits read prompts faster. Why does that let a copy run busier before the queue in front of it hurts?", "A zone takes a third of the copies, rounded up. With only two big copies, what is left?", "Work out the cost per answer a second for each split, then add the copies the zone test and the queue need."], "traffic": { "rps": 10, "peak": 15, "spike": 20, "reads": 0.95, "model": "70b", "prompt": 1e3, "output": 250, "storage": "About 800,000 questions a day; the notes are small.", "p95": 800, "p99": 2e3, "availability": "99.9%", "budget": 65e3 }, "check": [{ "id": "first", "label": "Answers start within 800 ms at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 800, "fix": "A single-GPU 4-bit copy takes about 430 ms to read a prompt before any queueing. Split copies across more GPUs to read faster." }, { "id": "results", "label": "99.9% succeed on results days", "scen": "spike", "metric": "avail", "op": ">=", "value": 99.9, "fix": "19 questions a second must fit with room to spare: the slower each copy reads a prompt, the more room it needs." }, { "id": "zone", "label": "99.9% succeed when a zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99.9, "fix": "A zone takes a third of the copies, rounded up: with two copies that is half the fleet. Check the copies left still carry 9.5 a second with room to spare." }, { "id": "open", "label": "Model servers no more than 55% busy at market open", "scen": "peak", "metric": "util:gpu", "op": "<=", "value": 0.55, "fix": "Leave room for results days above market open: add a copy, or pick a split that finishes more answers a second per dollar." }, { "id": "budget", "label": "Costs no more than $65,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 65e3, "fix": "Eight-GPU copies are fast but cost about $40,000 each, so even two break the budget. Compare four-GPU copies." }], "reference": { "summary": "Three copies of the 70B model, each split across four H100s at 16 bits. A four-GPU copy holds the 140 GB of weights with room for a large batch, reads a prompt in about 160 ms and finishes about 11.2 answers a second. Three copies carry results days at 57% busy and two survive a zone failure.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Analysts" }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3, "label": "Analyst API" }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 3, "model": "70b", "gpu": "h100", "tp": 4, "label": "70B on 4 GPUs" }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3, "label": "Notes" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]], "decisions": ["Two H100s hold 160 GB; 140 GB of 16-bit weights leave almost nothing for the KV cache, so a two-GPU copy finishes only about one answer a second. Four GPUs (320 GB) leave room for a big batch: about 11.2 answers a second.", "A four-GPU copy reads a 1,000-token prompt in about 160 ms. Three copies finish 34 answers a second: results days run at 57%, market open at 42%.", "Three copies, because a zone failure takes one: the two left carry the ordinary 9.5 a second at 42%.", "Two-GPU 8-bit copies cost the same per answer a second but read prompts in about 285 ms, so they need more headroom; seven of them cost $70,000."], "tradeoffs": ["Eight-GPU copies read prompts in about 80 ms and two of them survive a zone failure, but they cost $80,000 a month.", "4-bit weights fit a copy on one GPU and halve the cost per answer, but the bank's evals must confirm the quality, and each prompt read takes about 430 ms.", "A smaller model with retrieval or fine-tuning might pass the evals at a fraction of the cost; that is worth testing before committing to twelve H100s."], "flow": [{ "node": "users", "say": "An analyst asks for the main risks in a company's latest results." }, { "node": "app", "say": "The API builds a 1,000-token prompt." }, { "node": "llm", "say": "One of three four-GPU copies reads it in about 160 ms and streams 250 tokens." }, { "node": "db", "say": "Any note the analyst saves is stored." }] }, "alt": [{ "name": "Four-GPU copies at 8 bits", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 3, "model": "70b", "gpu": "h100", "tp": 4, "bits": 8 }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }], "bad": [{ "name": "Six two-GPU 8-bit copies", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 6, "model": "70b", "gpu": "h100", "tp": 2, "bits": 8 }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }, { "name": "Two eight-GPU copies", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 2, "model": "70b", "gpu": "h100", "tp": 8 }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }, { "name": "Two four-GPU copies", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 2, "model": "70b", "gpu": "h100", "tp": 4 }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }, { "name": "Twelve single-GPU 4-bit copies", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 12, "model": "70b", "gpu": "h100", "tp": 1, "bits": 4 }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }, { "name": "Two-GPU 16-bit copies", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 380, "y": 280, "n": 3 }, { "id": "llm", "kind": "gpu", "x": 580, "y": 200, "n": 6, "model": "70b", "gpu": "h100", "tp": 2 }, { "id": "db", "kind": "nosql", "x": 580, "y": 400, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "llm"], ["app", "db"]] }] }, { "id": "billion-vectors", "title": "Search a billion products by meaning", "level": "hard", "order": 66, "minutes": 50, "experience": ["senior", "staff"], "topics": ["Vector search at scale", "Vector compression", "Embeddings"], "concepts": ["vector stores", "approximate nearest neighbours", "vector compression", "embeddings"], "lessons": ["problem:semantic-search", "concept:vector-stores", "concept:chunking-embeddings", "concept:hybrid-search"], "brief": 'A marketplace lists a billion products and wants search by meaning: "warm jacket for a toddler" should find puffer coats even when the words differ. Each search is embedded by an encoder, the nearest product vectors are found, and the product cards are shown. Searches arrive at 20,000 a second, 30,000 in the evening and 40,000 during a sale; 1% of requests update a listing. Product cards are popular and cache well. Results must come back within 100 ms, survive a zone failure, and the whole search path must cost under $25,000 a month.', "functional": ["Embed each search and find the nearest products among a billion.", "Show product cards, cached for popular products.", "Accept listing updates."], "nonfunctional": ["Results within 100 ms at p95.", "99.9% of searches succeed during a sale and when a zone is lost.", "The vector store is no more than 70% busy in the evening.", "Costs no more than $25,000 a month."], "limits": "The vector count is fixed at a billion. The simulator does not model search quality: fewer numbers per vector and 8-bit storage lose a little recall, which the reference explains how to measure. Each copy of the vector store holds all its shards; copies add query capacity.", "hints": ["Click the vector store: a billion vectors of 768 numbers at 32 bits is about 3 TB plus the index graph. What does a copy cost, and how many searches a second does it answer?", "What do 8-bit numbers and 384-number vectors do to the size, the price and the speed of a copy?", "Searches all pass through the encoder too. Which encoder makes 384-number vectors, and how many searches a second does it embed?", "A zone takes a third of every group. Size each group so the rest carries the evening traffic."], "traffic": { "rps": 2e4, "peak": 3e4, "spike": 4e4, "reads": 0.99, "vectors": 1e9, "storage": "A billion products: about 3 TB of 32-bit 768-number vectors, or 384 GB at 8 bits and 384 numbers, plus product cards.", "p95": 100, "p99": 250, "availability": "99.9%", "budget": 25e3 }, "check": [{ "id": "fast", "label": "Results within 100 ms at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 100, "fix": "Embedding takes about 5 ms and a search 1 to 2 ms when they are not overloaded. Give every part on the path spare capacity." }, { "id": "sale", "label": "99.9% of searches succeed during a sale", "scen": "spike", "metric": "avail", "op": ">=", "value": 99.9, "fix": "39,600 searches a second pass through the encoder and the vector store. Add copies of whichever runs out." }, { "id": "zone", "label": "99.9% succeed when a zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Every group loses a third of its instances, rounded up. Check the encoders, the vector copies and the API servers left." }, { "id": "evening", "label": "Vector store no more than 70% busy in the evening", "scen": "peak", "metric": "util:vector", "op": "<=", "value": 0.7, "fix": "Smaller vectors make each search cheaper. Store 8-bit numbers, use 384-number vectors, or add a copy." }, { "id": "budget", "label": "Costs no more than $25,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 25e3, "fix": "A full-size copy of a billion vectors costs about $21,600 a month. Shrink the vectors: 8-bit numbers and 384 dimensions cut a copy to about $4,100." }], "reference": { "summary": "Sixty API servers embed each search on four small-encoder GPUs, search one of three copies of a billion 384-number vectors stored at 8 bits, and fetch product cards through a cache. Shrinking the vectors from 3 TB to 384 GB makes a copy about five times cheaper and the search faster.", "nodes": [{ "id": "users", "kind": "client", "x": 60, "y": 280, "label": "Shoppers" }, { "id": "lb", "kind": "lb", "x": 180, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 320, "y": 280, "n": 60, "label": "Search API" }, { "id": "enc", "kind": "embed", "x": 520, "y": 100, "n": 4, "model": "small", "label": "Small encoder" }, { "id": "vec", "kind": "vector", "x": 520, "y": 230, "n": 3, "bits": 8, "dims": 384, "label": "Product vectors" }, { "id": "cache", "kind": "cache", "x": 520, "y": 370, "n": 3, "hit": 0.9, "label": "Product cards" }, { "id": "db", "kind": "nosql", "x": 720, "y": 370, "n": 3, "label": "Listings" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "enc"], ["app", "vec"], ["app", "cache"], ["cache", "db"], ["app", "db"]], "decisions": ["A billion vectors of 384 numbers at 8 bits take 384 GB plus the graph: a copy costs about $4,100 a month and answers about 17,700 searches a second. At 768 numbers and 32 bits a copy would cost about $21,600 and answer about 5,000.", "Three copies answer 53,000 searches a second: the evening runs at 56% and a sale at 75%. After a zone failure two copies carry the ordinary 19,800 at 56%.", "The small encoder makes 384-number vectors and embeds about 15,000 short searches a second on an L4. Four copies carry a sale at 65%; two survive a zone failure.", "Product cards are fetched through a cache that answers 90% of them; listing updates go straight to the key-value store."], "tradeoffs": ["8-bit numbers and 384 dimensions lose some recall. Measure it on real searches against an exact search on a sample, and rescore the top results with full vectors if needed.", "Products and searches must be embedded by the same encoder; changing encoder means re-embedding a billion products, which takes days of GPU time.", "Pure meaning-based search misses exact model numbers and brands; most marketplaces combine it with keyword search (hybrid search)."], "flow": [{ "node": "users", "say": "A shopper searches: warm jacket for a toddler." }, { "node": "enc", "say": "The small encoder turns the search into 384 numbers." }, { "node": "vec", "say": "The vector store finds the 50 nearest products among a billion." }, { "node": "cache", "say": "The product cards come from the cache, or the listing store on a miss." }] }, "alt": [{ "name": "Fewer API servers, five encoders", "nodes": [{ "id": "users", "kind": "client", "x": 60, "y": 280 }, { "id": "lb", "kind": "lb", "x": 180, "y": 280, "n": 3 }, { "id": "app", "kind": "app", "x": 320, "y": 280, "n": 45 }, { "id": "enc", "kind": "embed", "x": 520, "y": 100, "n": 5, "model": "small" }, { "id": "vec", "kind": "vector", "x": 520, "y": 230, "n": 3, "bits": 8, "dims": 384 }, { "id": "cache", "kind": "cache", "x": 520, "y": 370, "n": 3, "hit": 0.9 }, { "id": "db", "kind": "nosql", "x": 720, "y": 370, "n": 4 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "enc"], ["app", "vec"], ["app", "cache"], ["cache", "db"], ["app", "db"]] }], "bad": [{ "name": "Four copies at 768 numbers", "nodes": [{ "id": "users", "kind": "client", "x": 60, "y": 280 }, { "id": "lb", "kind": "lb", "x": 180, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 320, "y": 280, "n": 60 }, { "id": "enc", "kind": "embed", "x": 520, "y": 100, "n": 9, "model": "base" }, { "id": "vec", "kind": "vector", "x": 520, "y": 230, "n": 4, "bits": 8, "dims": 768 }, { "id": "cache", "kind": "cache", "x": 520, "y": 370, "n": 3, "hit": 0.9 }, { "id": "db", "kind": "nosql", "x": 720, "y": 370, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "enc"], ["app", "vec"], ["app", "cache"], ["cache", "db"], ["app", "db"]] }, { "name": "Full-size vectors", "nodes": [{ "id": "users", "kind": "client", "x": 60, "y": 280 }, { "id": "lb", "kind": "lb", "x": 180, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 320, "y": 280, "n": 60 }, { "id": "enc", "kind": "embed", "x": 520, "y": 100, "n": 9 }, { "id": "vec", "kind": "vector", "x": 520, "y": 230, "n": 3 }, { "id": "cache", "kind": "cache", "x": 520, "y": 370, "n": 3, "hit": 0.9 }, { "id": "db", "kind": "nosql", "x": 720, "y": 370, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "enc"], ["app", "vec"], ["app", "cache"], ["cache", "db"], ["app", "db"]] }, { "name": "Two vector copies", "nodes": [{ "id": "users", "kind": "client", "x": 60, "y": 280 }, { "id": "lb", "kind": "lb", "x": 180, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 320, "y": 280, "n": 60 }, { "id": "enc", "kind": "embed", "x": 520, "y": 100, "n": 4, "model": "small" }, { "id": "vec", "kind": "vector", "x": 520, "y": 230, "n": 2, "bits": 8, "dims": 384 }, { "id": "cache", "kind": "cache", "x": 520, "y": 370, "n": 3, "hit": 0.9 }, { "id": "db", "kind": "nosql", "x": 720, "y": 370, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "enc"], ["app", "vec"], ["app", "cache"], ["cache", "db"], ["app", "db"]] }, { "name": "Too few encoders", "nodes": [{ "id": "users", "kind": "client", "x": 60, "y": 280 }, { "id": "lb", "kind": "lb", "x": 180, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 320, "y": 280, "n": 60 }, { "id": "enc", "kind": "embed", "x": 520, "y": 100, "n": 2, "model": "small" }, { "id": "vec", "kind": "vector", "x": 520, "y": 230, "n": 3, "bits": 8, "dims": 384 }, { "id": "cache", "kind": "cache", "x": 520, "y": 370, "n": 3, "hit": 0.9 }, { "id": "db", "kind": "nosql", "x": 720, "y": 370, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "enc"], ["app", "vec"], ["app", "cache"], ["cache", "db"], ["app", "db"]] }] }, { "id": "comment-moderation", "title": "Moderate every comment on a busy social site", "level": "hard", "order": 67, "minutes": 50, "experience": ["senior", "staff"], "topics": ["Guardrails", "Async work", "Queues"], "concepts": ["guardrails", "message queues", "backpressure", "single points of failure"], "lessons": ["problem:content-moderation", "concept:guardrails", "concept:queues", "concept:batch-inference"], "brief": "A social site shows comments to 10,000 readers a second, 15,000 in the evening and 30,000 when a big story breaks. One request in ten posts a new comment. Every new comment must be checked by a toxicity classifier, a small encoder on a GPU reading about 100 tokens, before anyone else can see it; reading comments must stay fast and must not pay for that check. On a breaking story, comments arrive at 3,000 a second for half a minute. Posting may take a few seconds to appear, but nothing may be lost, and losing a zone must not stop either reading or checking.", "functional": ["Accept every new comment, check it with the classifier, and publish it only if it passes.", "Serve comment threads to readers, cached for popular stories."], "nonfunctional": ["Every posted comment is checked: at least 1,000 a second reach the classifier on an ordinary day.", "99.9% of requests succeed on a breaking story and when a zone is lost.", "Comments held back by a breaking story are all checked within two minutes.", "The classifier is no more than 60% busy on a breaking story.", "Costs no more than $9,000 a month."], "limits": "The classifier reads 100 tokens a comment (fixed by the challenge). The simulator counts checks, not their accuracy: the reference explains how the block threshold is set and how appeals are reviewed.", "hints": ["If the API servers call the classifier, which requests does it see: only the posts, or the reads as well?", "Posting may take a few seconds. Where can new comments wait while a classifier checks them?", "Workers set the pace of checking. How many keep up with 1,000 comments a second, and how fast do they empty a breaking story's backlog?", "The classifier and the workers each need to survive a zone. How many instances does each group need?"], "traffic": { "rps": 1e4, "peak": 15e3, "spike": 3e4, "reads": 0.9, "tokens": 100, "storage": "About 90 million comments a day at 1 KB: roughly 90 GB a day.", "p95": 150, "p99": 400, "availability": "99.9%", "budget": 9e3 }, "check": [{ "id": "checked", "label": "Every new comment is checked (1,000 a second)", "scen": "normal", "metric": "reach:guard", "op": ">=", "value": 999, "fix": "Wire the classifier so that every new comment passes through it before it is stored for readers." }, { "id": "story", "label": "99.9% succeed on a breaking story", "scen": "spike", "metric": "avail", "op": ">=", "value": 99.9, "fix": "30,000 requests a second, 3,000 of them posts. Let posts wait in a queue instead of failing, and size the API servers for the reads." }, { "id": "catchup", "label": "Held-back comments all checked within two minutes", "scen": "spike", "metric": "drain_s", "op": "<=", "value": 120, "fix": "The queue empties at the workers' pace minus the 1,000 a second still arriving. Add workers until the backlog clears in time." }, { "id": "zone", "label": "99.9% succeed when a zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99.9, "fix": "A part with one instance is lost with its zone. Run at least two classifiers, two queue nodes and several workers." }, { "id": "classifier", "label": "Classifier no more than 60% busy on a breaking story", "scen": "spike", "metric": "util:guard", "op": "<=", "value": 0.6, "fix": "Reads do not need checking. Call the classifier from the workers that handle new comments, not from the API servers that serve every read." }, { "id": "budget", "label": "Costs no more than $9,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 9e3, "fix": "A classifier GPU costs about $590 a month and checks about 4,600 short comments a second. You do not need many." }], "reference": { "summary": "The API servers serve reads through a cache and put each new comment on a queue. Seven workers take comments from the queue, send each to one of two classifier GPUs, and store the ones that pass. The classifier sees only posts, so two copies are enough, and the queue holds a breaking story's burst.", "nodes": [{ "id": "users", "kind": "client", "x": 60, "y": 280, "label": "Readers" }, { "id": "lb", "kind": "lb", "x": 180, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 320, "y": 280, "n": 40, "label": "Comments API" }, { "id": "cache", "kind": "cache", "x": 520, "y": 140, "n": 3, "hit": 0.9, "label": "Comment threads" }, { "id": "q", "kind": "queue", "x": 520, "y": 400, "n": 2, "label": "New comments" }, { "id": "wk", "kind": "worker", "x": 680, "y": 400, "n": 7, "label": "Checkers" }, { "id": "guard", "kind": "guard", "x": 840, "y": 480, "n": 2, "label": "Toxicity classifier" }, { "id": "db", "kind": "nosql", "x": 840, "y": 200, "n": 3, "label": "Comments" }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "q"], ["q", "wk"], ["wk", "guard"], ["wk", "db"]], "decisions": ["Only the workers call the classifier, so it sees the 1,000 posts a second and none of the 9,000 reads. Two copies check about 9,200 a second: a breaking story keeps them under a quarter busy, and one copy survives a zone failure.", "Seven workers at 300 jobs a second check 2,100 comments a second. On a breaking story 3,000 arrive for 30 seconds; the queue holds the extra 27,000 and empties at 1,100 a second afterwards, in about 25 seconds.", "A new comment is published only after it passes, so readers never see an unchecked comment; the poster sees it at once on their own screen.", "Readers get threads from a cache that answers 90% of them, so the comment store handles about 1,000 reads a second."], "tradeoffs": ["Checking after posting means a comment can take a few seconds to appear for others; checking inline would make posting wait and put the classifier on the reading path.", "A stricter threshold blocks more abuse and more innocent comments. Sample blocked comments for human review and track appeals.", "A big, slow classifier would be more accurate; running a small one first and sending only borderline comments to a big one keeps cost down."], "flow": [{ "node": "users", "say": "A reader posts a comment on a breaking story." }, { "node": "q", "say": "The API puts it on the queue and answers at once." }, { "node": "wk", "say": "A checker worker takes it from the queue." }, { "node": "guard", "say": "The classifier reads its 100 tokens and scores it." }, { "node": "db", "say": "If it passes, it is stored and shows up in the thread." }] }, "alt": [{ "name": "Kafka and eight workers", "nodes": [{ "id": "users", "kind": "client", "x": 60, "y": 280 }, { "id": "lb", "kind": "lb", "x": 180, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 320, "y": 280, "n": 40 }, { "id": "cache", "kind": "cache", "x": 520, "y": 140, "n": 3, "hit": 0.9 }, { "id": "log", "kind": "kafka", "x": 520, "y": 400, "n": 3 }, { "id": "wk", "kind": "worker", "x": 680, "y": 400, "n": 8 }, { "id": "guard", "kind": "guard", "x": 840, "y": 480, "n": 3 }, { "id": "db", "kind": "nosql", "x": 840, "y": 200, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "log"], ["log", "wk"], ["wk", "guard"], ["wk", "db"]] }], "bad": [{ "name": "Classifier on the API servers", "nodes": [{ "id": "users", "kind": "client", "x": 60, "y": 280 }, { "id": "lb", "kind": "lb", "x": 180, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 320, "y": 280, "n": 40 }, { "id": "cache", "kind": "cache", "x": 520, "y": 140, "n": 3, "hit": 0.9 }, { "id": "guard", "kind": "guard", "x": 840, "y": 480, "n": 2 }, { "id": "db", "kind": "nosql", "x": 840, "y": 200, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "guard"], ["app", "db"]] }, { "name": "Four workers", "nodes": [{ "id": "users", "kind": "client", "x": 60, "y": 280 }, { "id": "lb", "kind": "lb", "x": 180, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 320, "y": 280, "n": 40 }, { "id": "cache", "kind": "cache", "x": 520, "y": 140, "n": 3, "hit": 0.9 }, { "id": "q", "kind": "queue", "x": 520, "y": 400, "n": 2 }, { "id": "wk", "kind": "worker", "x": 680, "y": 400, "n": 4 }, { "id": "guard", "kind": "guard", "x": 840, "y": 480, "n": 2 }, { "id": "db", "kind": "nosql", "x": 840, "y": 200, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "q"], ["q", "wk"], ["wk", "guard"], ["wk", "db"]] }, { "name": "One classifier", "nodes": [{ "id": "users", "kind": "client", "x": 60, "y": 280 }, { "id": "lb", "kind": "lb", "x": 180, "y": 280, "n": 2 }, { "id": "app", "kind": "app", "x": 320, "y": 280, "n": 40 }, { "id": "cache", "kind": "cache", "x": 520, "y": 140, "n": 3, "hit": 0.9 }, { "id": "q", "kind": "queue", "x": 520, "y": 400, "n": 2 }, { "id": "wk", "kind": "worker", "x": 680, "y": 400, "n": 7 }, { "id": "guard", "kind": "guard", "x": 840, "y": 480, "n": 1 }, { "id": "db", "kind": "nosql", "x": 840, "y": 200, "n": 3 }], "edges": [["users", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "q"], ["q", "wk"], ["wk", "guard"], ["wk", "db"]] }] }, { "id": "flash-sale-build", "title": "Build the flash sale", "level": "hard", "order": 101, "source": "lesson", "minutes": 45, "experience": ["mid", "senior"], "topics": ["Traffic spikes", "Admission control", "Async orders"], "concepts": ["rate limiting", "queues", "caching", "back-pressure"], "lessons": ["problem:inventory-hold", "concept:rate-limiting", "concept:queues"], "brief": "You walked through the flash sale in the lesson. Now build it yourself, from an empty canvas. At 10:00 a crowd that normally sends 2,000 requests a second jumps to 60,000 a second for half a minute. Most of them reload the product page; one request in ten is someone pressing Buy. The site must stay up, the order database must never be swamped, and every accepted order must end up stored, even if it is processed a little later.", "functional": ["Shoppers load the product page and its stock count.", "Pressing Buy places an order that is stored durably.", "When the crowd exceeds what the back end can take, extra requests are turned away quickly instead of piling up."], "nonfunctional": ["Pages stay fast on a normal day: p95 under 200 ms.", "During the spike, at least 85% of all requests still get an answer.", "The order database never goes past 80% busy, even at 60,000 a second.", "Every request that reaches an app server has passed admission control.", "Orders are queued, and the order backlog is gone within two minutes of the spike ending."], "limits": "The simulator models admission as a capacity limit: requests over the allowance fail fast. It does not model a waiting room's ticket order, per-user fairness or bot detection, and it does not check that stock never goes below zero; the reference explains how the counter does that.", "hints": ["Compare the spike (60,000 a second) with what one SQL database serves (4,000 a second). Something has to stand between the crowd and the database.", "Nine requests in ten are page loads that look the same for everyone. Which part can answer those near the shopper, so they never reach your servers?", "Put a rate limiter in front of the app servers with an allowance the app tier can actually serve. What it rejects fails fast instead of timing out.", "Let app servers put each Buy on a queue and answer at once; workers write orders to the database at a pace it can take. Size the workers so the backlog clears quickly after the spike."], "traffic": { "rps": 2e3, "peak": 6e3, "spike": 6e4, "reads": 0.9, "storage": "Small: 1,000 items and at most a few hundred thousand orders at about 1 KB each, well under 1 GB.", "p95": 200, "p99": 500, "availability": "99.9% on a normal day; during the 30-second spike, at least 85% answered", "budget": 6e3 }, "check": [{ "id": "fast", "label": "Pages answer in 200 ms or less at p95 on a normal day", "scen": "normal", "metric": "p95", "op": "<=", "value": 200, "fix": "Look for the busiest part on the page path, and keep page loads away from the database." }, { "id": "peak-avail", "label": "99.9% of requests succeed at the 6,000 a second evening peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "The everyday peak must not trip your admission limit. Give the allowance and the app tier room above 6,000 a second, minus what a CDN answers." }, { "id": "spike-avail", "label": "At least 85% of requests get an answer during the spike", "scen": "spike", "metric": "avail", "op": ">=", "value": 85, "fix": "Most of the spike is page loads. Answer them at a CDN so only Buys and misses reach your servers." }, { "id": "spike-db", "label": "The order database stays under 80% busy during the spike", "scen": "spike", "metric": "util:sql", "op": "<=", "value": 0.8, "fix": "Nothing that arrives in the spike may go straight to the database. Queue orders and let workers write them at a steady pace." }, { "id": "guarded", "label": "Every request reaching an app server has passed a rate limiter", "scen": "normal", "metric": "guarded", "op": ">=", "value": 0.99, "fix": "Put a rate limiter on every path into the app servers, including behind the CDN." }, { "id": "queued", "label": "Orders go through a queue", "scen": "normal", "metric": "writes_queued", "op": ">=", "value": 0.99, "fix": "Have the app servers publish each order to a queue or log instead of writing to the database inside the request." }, { "id": "stored", "label": "Every order reaches the database", "scen": "normal", "metric": "writes_stored", "op": ">=", "value": 0.99, "fix": "Queued orders need consumers: connect workers to the queue, and the workers to the database." }, { "id": "drain", "label": "The order backlog clears within two minutes of the spike", "scen": "spike", "metric": "drain_s", "op": "<=", "value": 120, "fix": "Add workers: they set how fast the queue empties. Each takes about 300 jobs a second in this model." }, { "id": "budget", "label": "Costs no more than $6,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 6e3, "fix": "Size for the admitted load, not the crowd: the limiter means you never need servers for 60,000 a second." }], "reference": { "summary": "A CDN answers the product page for the crowd. Behind it, a rate limiter admits only what the app tier can serve and rejects the rest at once. App servers check stock in Redis, put each order on a queue and answer straight away; workers write orders to Postgres at a pace it can take.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Shoppers" }, { "id": "cdn", "kind": "cdn", "x": 220, "y": 280, "hit": 0.9 }, { "id": "rl", "kind": "ratelimit", "x": 360, "y": 280, "n": 2, "cap": 4e3 }, { "id": "lb", "kind": "lb", "x": 490, "y": 280 }, { "id": "app", "kind": "app", "x": 630, "y": 280, "n": 8 }, { "id": "cache", "kind": "cache", "x": 790, "y": 140, "hit": 0.95 }, { "id": "q", "kind": "queue", "x": 790, "y": 420 }, { "id": "wk", "kind": "worker", "x": 930, "y": 420, "n": 8 }, { "id": "db", "kind": "sql", "x": 930, "y": 220, "replicas": 1 }], "edges": [["users", "cdn"], ["cdn", "rl"], ["rl", "lb"], ["lb", "app"], ["app", "cache"], ["app", "q"], ["cache", "db"], ["q", "wk"], ["wk", "db"]], "decisions": ["The CDN takes the page loads: at a 90% hit rate, 54,000 page loads a second in the spike become about 5,400 that reach us.", "The rate limiter admits 8,000 a second, a little under what eight app servers serve, and fails the rest in a fraction of a millisecond. A fast no beats a slow timeout for both the shopper and the servers.", 'Orders go on a queue: the app answers "order received" at once and the database sees a steady stream from the workers, never the spike.', "Stock lives in Redis, so the hot counter is read from memory; the database only sees cache misses and the workers' writes."], "tradeoffs": ["Rejecting at the limiter is blunt. A real waiting room gives each shopper a place in line so retries do not jump ahead; the simulator does not model order within the crowd.", 'Async orders mean a shopper may be told "received" and only later "sold out". Decrementing the counter atomically before queueing keeps that rare.', "A larger allowance serves more people but needs more app servers for 30 seconds a year. Autoscaling cannot react within the five-second ramp."], "flow": [{ "node": "users", "say": "At 10:00 a shopper presses Buy; thousands of others reload the page." }, { "node": "cdn", "say": "Page reloads are answered here. The Buy request passes through." }, { "node": "rl", "say": 'Within the allowance: admitted. Over it: rejected in under a millisecond with "try again".' }, { "node": "app", "say": "The app server checks and takes one unit of stock in Redis, then queues the order." }, { "node": "q", "say": 'The order waits here; the shopper already has "order received".' }, { "node": "wk", "say": "A worker takes the order and writes it." }, { "node": "db", "say": "Postgres stores the order at a steady pace, far below its limit." }] }, "alt": [{ "name": "Kafka and a NoSQL order store", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "cdn", "kind": "cdn", "x": 220, "y": 280, "hit": 0.9 }, { "id": "gw", "kind": "gateway", "x": 360, "y": 280 }, { "id": "rl", "kind": "ratelimit", "x": 490, "y": 280, "cap": 9e3 }, { "id": "app", "kind": "app", "x": 630, "y": 280, "n": 9 }, { "id": "k", "kind": "kafka", "x": 790, "y": 420 }, { "id": "wk", "kind": "worker", "x": 930, "y": 420, "n": 10 }, { "id": "db", "kind": "nosql", "x": 930, "y": 220, "n": 3 }], "edges": [["users", "cdn"], ["cdn", "gw"], ["gw", "rl"], ["rl", "app"], ["app", "k"], ["app", "db"], ["k", "wk"], ["wk", "db"]] }], "bad": [{ "name": "Scale the servers, no limiter", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "cdn", "kind": "cdn", "x": 220, "y": 280, "hit": 0.9 }, { "id": "lb", "kind": "lb", "x": 400, "y": 280 }, { "id": "app", "kind": "app", "x": 600, "y": 280, "n": 14 }, { "id": "q", "kind": "queue", "x": 790, "y": 420 }, { "id": "wk", "kind": "worker", "x": 930, "y": 420, "n": 8 }, { "id": "db", "kind": "sql", "x": 930, "y": 220, "replicas": 1 }], "edges": [["users", "cdn"], ["cdn", "lb"], ["lb", "app"], ["app", "q"], ["app", "db"], ["q", "wk"], ["wk", "db"]] }, { "name": "Orders written inside the request", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "cdn", "kind": "cdn", "x": 220, "y": 280, "hit": 0.9 }, { "id": "rl", "kind": "ratelimit", "x": 360, "y": 280, "n": 2, "cap": 4e3 }, { "id": "lb", "kind": "lb", "x": 490, "y": 280 }, { "id": "app", "kind": "app", "x": 630, "y": 280, "n": 8 }, { "id": "cache", "kind": "cache", "x": 790, "y": 140, "hit": 0.95 }, { "id": "db", "kind": "sql", "x": 930, "y": 280, "replicas": 1 }], "edges": [["users", "cdn"], ["cdn", "rl"], ["rl", "lb"], ["lb", "app"], ["app", "cache"], ["app", "db"], ["cache", "db"]] }, { "name": "No CDN in front", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "rl", "kind": "ratelimit", "x": 300, "y": 280, "n": 2, "cap": 4e3 }, { "id": "lb", "kind": "lb", "x": 450, "y": 280 }, { "id": "app", "kind": "app", "x": 600, "y": 280, "n": 8 }, { "id": "cache", "kind": "cache", "x": 790, "y": 140, "hit": 0.95 }, { "id": "q", "kind": "queue", "x": 790, "y": 420 }, { "id": "wk", "kind": "worker", "x": 930, "y": 420, "n": 8 }, { "id": "db", "kind": "sql", "x": 930, "y": 220, "replicas": 1 }], "edges": [["users", "rl"], ["rl", "lb"], ["lb", "app"], ["app", "cache"], ["app", "q"], ["cache", "db"], ["q", "wk"], ["wk", "db"]] }] }, { "id": "metrics-build", "title": "Build the metrics ingestion pipeline", "level": "hard", "order": 103, "source": "lesson", "minutes": 45, "experience": ["mid", "senior"], "topics": ["Write-heavy ingestion", "Logs and buffering", "Time-series storage"], "concepts": ["stream processing", "queues", "sharding", "observability"], "lessons": ["problem:metrics", "concept:stream-processing", "concept:observability"], "brief": "You followed metrics monitoring in the lesson. Now build the ingestion side yourself. Agents on thousands of servers push batches of measurements: 50,000 requests a second on a normal day and 70,000 at the daily peak. Only one request in twenty is a dashboard query; the rest are writes. Agents must get a quick acknowledgement so they do not buffer on the servers they watch, and a slow storage tier must never make agents wait or lose data.", "functional": ["Accept metric batches from agents and acknowledge them quickly.", "Store every accepted batch in a time-series store.", "Answer dashboard queries over recent data."], "nonfunctional": ["Acknowledgements are fast: p95 under 100 ms.", "No data is lost at the 70,000 a second peak.", "Every batch passes through a durable buffer before storage, so storage slowdowns do not reach agents.", "After a 30-second storage slowdown the buffer catches up within three minutes.", "The store keeps headroom at the peak (under 85% busy).", "A lost availability zone costs no more than 1% of requests."], "limits": "The simulator checks throughput, buffering, latency, zone loss and cost. It does not model downsampling, retention tiers or query fan-out across shards; the reference covers them.", "hints": ["47,500 writes a second is far more than one database takes. Which store, and how many nodes, can absorb it with headroom?", "Agents should not wait for storage. Put something durable between the ingest servers and the store that can hold a burst.", "One message queue in this model carries 50,000 a second; the peak is higher. A log like Kafka carries far more.", "Consumers set how fast the buffer drains. Give them enough spare capacity to catch up after a slowdown."], "traffic": { "rps": 5e4, "peak": 7e4, "spike": 9e4, "reads": 0.05, "storage": "About 4 billion data points a day at roughly 16 bytes compressed: about 64 GB a day, 2 TB a month before downsampling.", "p95": 100, "p99": 300, "availability": "99.9% of batches accepted", "budget": 12e3 }, "check": [{ "id": "fast", "label": "Agents get an acknowledgement within 100 ms at p95", "scen": "normal", "metric": "p95", "op": "<=", "value": 100, "fix": "Acknowledge as soon as a batch is buffered, and keep the ingest tier well under 80% busy." }, { "id": "peak-avail", "label": "99.9% of batches are accepted at the 70,000 a second peak", "scen": "peak", "metric": "avail", "op": ">=", "value": 99.9, "fix": "Every part on the ingest path must carry the peak, including the buffer itself." }, { "id": "buffered", "label": "Every batch passes through a durable buffer", "scen": "normal", "metric": "writes_queued", "op": ">=", "value": 0.99, "fix": "Have the ingest servers publish to a queue or log instead of writing to the store." }, { "id": "stored", "label": "Every accepted batch reaches the store", "scen": "normal", "metric": "writes_stored", "op": ">=", "value": 0.99, "fix": "Connect consumers to the buffer, and the consumers to the store." }, { "id": "catch-up", "label": "After a storage slowdown, the buffer catches up within three minutes", "scen": "backlog", "metric": "drain_s", "op": "<=", "value": 180, "fix": "Consumers need spare capacity above the normal write rate; that spare is what drains the backlog." }, { "id": "peak-store", "label": "The store stays under 85% busy at the peak", "scen": "peak", "metric": "util:nosql", "op": "<=", "value": 0.85, "fix": "Add nodes or shards to the store: each NoSQL node takes about 15,000 a second here." }, { "id": "zone", "label": "99% of requests still succeed when a zone is lost", "scen": "zone", "metric": "avail", "op": ">=", "value": 99, "fix": "Losing a zone takes a third of every group. Leave enough spare in each tier to carry the load on two thirds." }, { "id": "budget", "label": "Costs no more than $12,000 a month", "scen": "normal", "metric": "cost", "op": "<=", "value": 12e3, "fix": "Look for tiers at low utilisation; the consumer tier is usually the biggest line." }], "reference": { "summary": "A load balancer spreads agent pushes over stateless ingest web servers, which append each batch to Kafka and acknowledge at once. A pool of consumer app servers reads from Kafka and writes to a NoSQL time-series store; dashboards read through a three-node Redis cluster.", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280, "label": "Agents" }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "web", "kind": "web", "x": 370, "y": 280, "n": 27 }, { "id": "k", "kind": "kafka", "x": 540, "y": 400, "n": 2 }, { "id": "cons", "kind": "app", "x": 700, "y": 400, "n": 66 }, { "id": "cache", "kind": "cache", "x": 600, "y": 150, "n": 3 }, { "id": "db", "kind": "nosql", "x": 880, "y": 280, "n": 9 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "k"], ["web", "cache"], ["k", "cons"], ["cons", "db"], ["cache", "db"]], "decisions": ["Kafka is the buffer: one append per batch, acknowledged in milliseconds, kept for days. If storage slows down, batches wait in Kafka instead of in agents' memory.", "Ingest web servers are thin: 27 of them carry the 70,000 peak with a third of them lost to a zone failure.", "Consumers are sized above the write rate: 66 app servers take 79,000 a second against 47,500 normal writes, and that spare drains a backlog in about a minute.", "The time-series store has nine NoSQL nodes: the peak's 66,500 writes keep them about half busy, and a lost zone still leaves room."], "tradeoffs": ["Acknowledging after Kafka (not after storage) means a dashboard can lag a few seconds behind; that is the price of never blocking agents.", "Pre-aggregating in the consumers (one point per series per 10 seconds) would cut store writes sharply, at the cost of raw resolution.", "Fewer, bigger consumers cost less but drain more slowly after a slowdown."], "flow": [{ "node": "users", "say": "An agent pushes a batch of 200 measurements." }, { "node": "lb", "say": "The load balancer picks an ingest server." }, { "node": "web", "say": "The ingest server appends the batch to Kafka and acknowledges." }, { "node": "k", "say": "The batch is durable now, whatever happens downstream." }, { "node": "cons", "say": "A consumer reads it and writes the points." }, { "node": "db", "say": "The time-series store saves them; dashboards read them through Redis." }] }, "alt": [{ "name": "Workers on a larger Kafka cluster", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "web", "kind": "web", "x": 370, "y": 280, "n": 28 }, { "id": "k", "kind": "kafka", "x": 540, "y": 400, "n": 3 }, { "id": "cons", "kind": "app", "x": 700, "y": 400, "n": 70 }, { "id": "db", "kind": "nosql", "x": 880, "y": 280, "n": 4, "shards": 2 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "k"], ["web", "db"], ["k", "cons"], ["cons", "db"]] }], "bad": [{ "name": "A message queue as the buffer", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "web", "kind": "web", "x": 370, "y": 280, "n": 27 }, { "id": "q", "kind": "queue", "x": 540, "y": 400 }, { "id": "cons", "kind": "app", "x": 700, "y": 400, "n": 66 }, { "id": "cache", "kind": "cache", "x": 600, "y": 150 }, { "id": "db", "kind": "nosql", "x": 880, "y": 280, "n": 9 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "q"], ["web", "cache"], ["q", "cons"], ["cons", "db"], ["cache", "db"]] }, { "name": "Write straight to the store", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "web", "kind": "web", "x": 370, "y": 280, "n": 27 }, { "id": "cache", "kind": "cache", "x": 600, "y": 150 }, { "id": "db", "kind": "nosql", "x": 880, "y": 280, "n": 9 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "cache"], ["web", "db"], ["cache", "db"]] }, { "name": "Consumers with no spare", "nodes": [{ "id": "users", "kind": "client", "x": 80, "y": 280 }, { "id": "lb", "kind": "lb", "x": 220, "y": 280, "n": 2 }, { "id": "web", "kind": "web", "x": 370, "y": 280, "n": 27 }, { "id": "k", "kind": "kafka", "x": 540, "y": 400, "n": 2 }, { "id": "cons", "kind": "app", "x": 700, "y": 400, "n": 40 }, { "id": "cache", "kind": "cache", "x": 600, "y": 150 }, { "id": "db", "kind": "nosql", "x": 880, "y": 280, "n": 9 }], "edges": [["users", "lb"], ["lb", "web"], ["web", "k"], ["web", "cache"], ["k", "cons"], ["cons", "db"], ["cache", "db"]] }] }];

// src/js/24c-challenge-engine.js
var CH_COMPUTE = ["web", "app", "worker"];
var CH_STORE = ["sql", "nosql", "blob"];
var CH_MANAGED = ["dns", "cdn", "blob", "ext"];
var CH_SLOW = ["sql", "nosql", "blob", "search", "ext"];
var CH_SCEN = {
  normal: { name: "Normal traffic", secs: 10, line: (T) => `${rigFmt3.rps(T.rps)} requests a second, steady.`, at(t, D, T) {
    D.rps = T.rps;
  } },
  peak: { name: "Peak traffic", secs: 10, line: (T) => `The daily peak: ${rigFmt3.rps(T.peak)} requests a second, steady.`, at(t, D, T) {
    D.rps = T.peak;
  } },
  spike: {
    name: "Sudden spike",
    secs: 60,
    line: (T) => `Traffic jumps from ${rigFmt3.rps(T.rps)} to ${rigFmt3.rps(T.spike)} a second in 5 seconds, holds for 30, then falls back.`,
    at(t, D, T) {
      D.rps = t < 5 ? T.rps : t < 10 ? T.rps + (T.spike - T.rps) * (t - 5) / 5 : t < 40 ? T.spike : T.rps;
    }
  },
  cold: {
    name: "Cold cache",
    secs: 40,
    line: (T) => `Every cache and CDN restarts empty at ${rigFmt3.rps(T.rps)} a second; hit rates climb back as keys return.`,
    at(t, D, T) {
      D.rps = T.rps;
      D.nodes.forEach((n) => {
        if (n.kind === "cache" || n.kind === "cdn") {
          const h = n._h == null ? n._h = n.hit == null ? n.kind === "cdn" ? 0.8 : 0.9 : n.hit : n._h;
          n.hit = h * (1 - Math.exp(-t / 8));
        }
      });
    }
  },
  appfail: {
    name: "App server failure",
    secs: 20,
    line: (T) => `One instance of every web, app and worker group dies at ${rigFmt3.rps(T.rps)} a second. A group of one is gone entirely.`,
    at(t, D, T) {
      D.rps = T.rps;
      D.nodes.forEach((n) => {
        if (CH_COMPUTE.includes(n.kind)) n.down = 1;
      });
    }
  },
  dbfail: {
    name: "Database primary failure",
    secs: 40,
    line: (T) => `Every SQL primary dies at 5 s. With a read replica one is promoted 15 s later; without, it stays down. NoSQL clusters of three or more nodes lose one node; smaller ones go down.`,
    at(t, D, T) {
      D.rps = T.rps;
      D.nodes.forEach((n) => {
        if (n.kind === "sql") {
          if (n._r0 == null) n._r0 = n.replicas || 0;
          const back = n._r0 ? 20 : Infinity;
          n.down = t >= 5 && t < back ? n.n || 1 : 0;
          if (t >= back && n.replicas && !n._p) {
            n._p = 1;
            n.replicas -= 1;
          }
        }
        if (n.kind === "nosql" && t >= 5) n.down = (n.n || 1) >= 3 ? 1 : n.n || 1;
      });
    }
  },
  zone: {
    name: "Availability zone failure",
    secs: 40,
    line: (T) => `One of three zones fails at 5 s. Instances are spread round-robin, so a group of n loses ⌈n÷3⌉; a part with one instance is lost. DNS, CDN, object storage and outside APIs are managed across zones. A SQL primary in that zone fails over to a replica after 15 s.`,
    at(t, D, T) {
      D.rps = T.rps;
      if (t < 5) return;
      D.nodes.forEach((n) => {
        if (n.kind === "client" || n.kind === "monitor" || CH_MANAGED.includes(n.kind)) return;
        const k = n.n || 1;
        if (n.kind === "sql" && n._r0 == null) n._r0 = n.replicas || 0;
        if (n.kind === "sql" && n._r0) {
          if (t < 20) n.down = k;
          else {
            n.down = 0;
            if (!n._p) {
              n._p = 1;
              n.replicas -= 1;
            }
          }
          return;
        }
        n.down = Math.ceil(k / 3);
      });
    }
  },
  backlog: {
    name: "Queue backlog",
    secs: 90,
    line: (T) => `For 30 seconds every queue consumer runs at half speed (a slow downstream API), at ${rigFmt3.rps(T.rps)} a second. Then it recovers.`,
    at(t, D, T) {
      D.rps = T.rps;
      if (t < 5 || t >= 35) return;
      const cons = new Set(D.edges.filter(([a]) => D.nodes.some((n) => n.id === a && (n.kind === "queue" || n.kind === "kafka"))).map((e) => e[1]));
      D.nodes.forEach((n) => {
        if (cons.has(n.id)) n.cap = (n._cap0 || RIG_KINDS3[n.kind].cap) * 0.5;
      });
    }
  },
  viral: {
    name: "Viral moment",
    secs: 40,
    line: (T) => `At 5 s one item goes viral: for 30 seconds ${Math.round((T.viral || 0) * 100)}% of all traffic to sharded stores and cache clusters is for that one key (normally ${Math.round((T.hot || 0) * 100)}%), at ${rigFmt3.rps(T.rps)} a second.`,
    at(t, D, T) {
      D.rps = T.rps;
      D.hot = t >= 5 && t < 35 ? T.viral || 0 : T.hot || 0;
    }
  },
  authfail: {
    name: "Auth service outage",
    secs: 40,
    line: (T) => `Every auth service is down from 5 s to 25 s, at ${rigFmt3.rps(T.rps)} a second. Requests that must be checked there fail; requests carrying a signed token do not need it.`,
    at(t, D, T) {
      D.rps = T.rps;
      D.nodes.forEach((n) => {
        if (n.kind === "auth" && t >= 5 && t < 25) n.down = n.n || 1;
      });
    }
  },
  extfail: {
    name: "Outside API outage",
    secs: 40,
    line: (T) => `Every outside API stops answering from 5 s to 25 s, at ${rigFmt3.rps(T.rps)} a second: calls to it hang until the 2 s timeout unless a circuit breaker answers first.`,
    at(t, D, T) {
      D.rps = T.rps;
      D.nodes.forEach((n) => {
        if (n.kind === "ext" && t >= 5 && t < 25) n.down = n.n || 1;
      });
    }
  },
  indexfail: {
    name: "Search index outage",
    secs: 60,
    line: (T) => `Every search index is down from 5 s to 25 s, at ${rigFmt3.rps(T.rps)} a second. Then it comes back and must catch up.`,
    at(t, D, T) {
      D.rps = T.rps;
      D.nodes.forEach((n) => {
        if (n.kind === "search" && t >= 5 && t < 25) n.down = n.n || 1;
      });
    }
  },
  slowdep: {
    name: "Slow downstream dependency",
    secs: 20,
    line: (T) => `Every database, search index, object store and outside API takes five times longer per request, at ${rigFmt3.rps(T.rps)} a second.`,
    at(t, D, T) {
      D.rps = T.rps;
      D.nodes.forEach((n) => {
        if (CH_SLOW.includes(n.kind)) n.ms = RIG_KINDS3[n.kind].ms * 5;
      });
    }
  }
};
CH_SCEN.flow = {
  name: "Does it work?",
  secs: 3,
  line: (T) => `A light load first, ${rigFmt3.rps(chLight(T))} requests a second: every request must reach your design, get an answer, and do the jobs this challenge needs, before speed, availability, busy-ness or cost are judged.`,
  at(t, D, T) {
    D.rps = chLight(T);
  }
};
function chLight(T) {
  return Math.max(1, Math.round(T.rps * 0.01));
}
var CH_UNSUPPORTED = { region: "Regional outages are not simulated: the model has no notion of regions or cross-region replication yet. Challenges that need it explain the multi-region design in the reference and the interview questions instead." };
var CH_PASS = ["client", "cron", "dns", "lb", "gateway", "firewall", "ratelimit", "auth", "breaker", "cdc"];
function chDeadEnds(D, M) {
  const kind = {};
  D.nodes.forEach((n) => kind[n.id] = n.kind);
  let lost = 0;
  D.nodes.forEach((n) => {
    if (!CH_PASS.includes(n.kind) && n.kind !== "ws") return;
    if (D.edges.some(([a, b]) => a === n.id && kind[b] && kind[b] !== "monitor")) return;
    if (M.node[n.id].async) return;
    const r = M.node[n.id], l = n.kind === "ws" ? Math.max(0, r.served - (r.answered || 0)) : Math.max(0, r.offered - r.failed);
    if (l <= 0) return;
    r.lost = l;
    lost += l;
  });
  if (!lost || !M.rps) return M;
  lost = Math.min(lost, M.ok);
  M.ok -= lost;
  M.failed += lost;
  M.errPct = 100 * M.failed / M.rps;
  M.lost = lost;
  const share = M.failed / M.rps;
  if (share > 0.01) M.p99 = Math.max(M.p99, RIG_TIMEOUT);
  if (share > 0.05) M.p95 = Math.max(M.p95, RIG_TIMEOUT);
  if (share > 0.5) M.p50 = Math.max(M.p50, RIG_TIMEOUT);
  return M;
}
function chMarkLost(R, M) {
  if (!R || !M) return;
  Object.entries(M.node).forEach(([id, r]) => {
    if (r.lost > 0.5) {
      const g = R.gN.querySelector(`.rig-n[data-id="${CSS.escape(id)}"]`);
      if (g) g.dataset.state = "over";
    }
  });
}
function chAiFacts(n, T) {
  if (n.kind === "gpu" && (T.prompt || T.output || T.model)) return Object.assign({}, n, T.prompt ? { prompt: T.prompt } : {}, T.output ? { output: T.output } : {}, T.model ? { model: T.model } : {});
  if (n.kind === "vector" && T.vectors) return Object.assign({}, n, { vectors: T.vectors });
  if (n.kind === "guard" && T.tokens) return Object.assign({}, n, { tokens: T.tokens });
  if (n.kind === "semcache" && T.repeat != null) return Object.assign({}, n, { hit: T.repeat });
  return n;
}
function chSpec(D, T) {
  return {
    nodes: T.prompt || T.output || T.model || T.vectors || T.tokens || T.repeat != null ? D.nodes.map((n) => chAiFacts(n, T)) : D.nodes,
    edges: D.edges,
    rps: D.rps,
    reads: D.reads,
    hot: D.hot != null ? D.hot : T.hot || 0,
    fanout: T.fanout || 1,
    scatter: !!T.scatter,
    poll: T.poll,
    keys: T.keys,
    quota: T.quota,
    t: D.t,
    jobs: T.jobs,
    radius: T.radius,
    density: T.density,
    scan: T.scan,
    days: T.days,
    keep: T.keep,
    olap: T.olap
  };
}
function chPaused(D, c) {
  const st = D.edges.filter(([a]) => a === c.id).map(([, b]) => D.nodes.find((n) => n.id === b)).filter((n) => n && (n.kind === "sql" || n.kind === "nosql" || n.kind === "search"));
  return st.length > 0 && st.every((n) => (n.down || 0) >= (n.n || 1));
}
function chClone(design) {
  return { nodes: design.nodes.map((n) => Object.assign({}, n)), edges: design.edges.map((e) => [...e]) };
}
function chRun(design, T, scen) {
  const S = CH_SCEN[scen];
  if (!S) throw new Error("Unknown scenario " + scen);
  const D = chClone(design);
  D.reads = T.reads;
  const line = [], q = {}, since = {};
  let sent = 0, ok = 0, worstP95 = 0, worstP99 = 0, worstErr = 0, depthMax = 0, last = null;
  const peakU = {};
  D.nodes.forEach((n) => {
    n._cap0 = n.cap;
  });
  for (let t = 0; t < S.secs; t++) {
    D.nodes.forEach((n) => {
      n.down = 0;
      n.cap = n._cap0;
    });
    D.hot = null;
    S.at(t, D, T);
    D.t = t;
    D.nodes.forEach((n) => {
      if ((n.down || 0) > 0) {
        if (since[n.id] == null) since[n.id] = t;
        n.downFor = t - since[n.id];
      } else {
        delete since[n.id];
        n.downFor = 0;
      }
    });
    D.nodes.forEach((n) => {
      if (n.kind === "queue" || n.kind === "kafka") n.backlog = q[n.id] || 0;
    });
    const M = chDeadEnds(D, RigModel.solve(chSpec(D, T)));
    let depth = 0, drain = 0;
    D.nodes.filter((n) => n.kind === "queue" || n.kind === "kafka").forEach((qn) => {
      const r = M.node[qn.id];
      const cap = D.edges.filter((e) => e[0] === qn.id).map((e) => D.nodes.find((n) => n.id === e[1])).filter(Boolean).reduce((s, c) => s + (chPaused(D, c) ? 0 : (c.cap || RIG_KINDS3[c.kind].cap) * Math.max(0, (c.n || 1) - (c.down || 0))), 0);
      q[qn.id] = r.held || 0;
      depth += q[qn.id];
      drain += Math.max(0, cap - r.served);
      r.depth = q[qn.id];
      r.drain = cap;
    });
    sent += M.rps;
    ok += M.ok;
    worstP95 = Math.max(worstP95, M.p95);
    worstP99 = Math.max(worstP99, M.p99);
    worstErr = Math.max(worstErr, M.errPct);
    depthMax = Math.max(depthMax, depth);
    D.nodes.forEach((n) => {
      if (n.kind === "client") return;
      const u = (n.down || 0) >= (n.n || 1) && M.node[n.id].offered > 0.5 ? 9 : M.node[n.id].util || 0;
      if (!(peakU[n.id] >= u)) peakU[n.id] = u;
    });
    line.push({ t, rps: M.rps, err: M.errPct, p95: M.p95, p99: M.p99, depth });
    last = { M, depth, drain };
  }
  const kindU = {};
  D.nodes.forEach((n) => {
    if (peakU[n.id] != null) kindU[n.kind] = Math.max(kindU[n.kind] || 0, peakU[n.id]);
  });
  return {
    scen,
    line,
    avail: sent ? 100 * ok / sent : 100,
    p95: worstP95,
    p99: worstP99,
    err: worstErr,
    depth_max: depthMax,
    drain_s: last.depth > 1 ? last.drain > 0 ? last.depth / last.drain : Infinity : 0,
    cost: last.M.cost,
    peakU,
    kindU,
    M: last.M,
    D
  };
}
function chFlows(design, T, M) {
  const N = {};
  design.nodes.forEach((n) => N[n.id] = n);
  const userW = M.rps * (1 - T.reads), userR = M.rps * T.reads;
  const sumAt = (kinds, f) => design.nodes.filter((n) => kinds.includes(n.kind)).reduce((s, n) => s + f(M.node[n.id], n), 0);
  const stored = sumAt(CH_STORE, (r) => r.writes * (r.offered ? r.served / r.offered : 0)) / (T.fanout || 1);
  const queued = sumAt(["queue", "kafka"], (r) => r.writes);
  const hits = sumAt(["cache", "cdn", "semcache"], (r) => r.hits || 0);
  const kids = {};
  design.nodes.forEach((n) => kids[n.id] = []);
  design.edges.forEach(([a, b]) => {
    if (kids[a]) kids[a].push(b);
  });
  const order = rigTopo(design.nodes.map((n) => n.id), kids), gIn = {}, inR = {};
  order.forEach((id) => {
    const n = N[id], frac = n.kind === "ratelimit" ? 1 : inR[id] ? gIn[id] / inR[id] : 0;
    kids[id].forEach((c) => {
      const e = M.edge[id + ">" + c];
      if (!e) return;
      inR[c] = (inR[c] || 0) + e.rate;
      gIn[c] = (gIn[c] || 0) + e.rate * frac;
    });
  });
  const front = design.nodes.filter((n) => n.kind === "app" || n.kind === "web");
  const fIn = front.reduce((s, n) => s + (inR[n.id] || 0), 0), fG = front.reduce((s, n) => s + (gIn[n.id] || 0), 0);
  const busy = design.nodes.filter((n) => CH_COMPUTE.includes(n.kind) && M.node[n.id].offered > 0.5);
  const reporting = busy.filter((n) => design.edges.some(([a, b]) => a === n.id && N[b] && N[b].kind === "monitor"));
  const reach = {};
  design.nodes.forEach((n) => {
    if (n.kind !== "client") reach[n.kind] = (reach[n.kind] || 0) + M.node[n.id].offered;
  });
  return {
    writes_stored: userW ? Math.min(1, stored / userW) : 1,
    writes_queued: userW ? Math.min(1, queued / userW) : 1,
    reads_cached: userR ? Math.min(1, hits / userR) : 0,
    guarded: fIn ? fG / fIn : 0,
    telemetry: busy.length ? reporting.length / busy.length : 0,
    reach
  };
}
function chMetric(res, flows, metric) {
  if (metric === "flow_in") return Object.values(flows.reach).reduce((a, b) => a + b, 0) > 0 ? res.M.rps : 0;
  if (metric === "flow_unanswered") return Math.max(0, ...res.line.map((l, i) => i < 1 ? 0 : l.rps * l.err / 100), res.M.failed || 0);
  if (metric === "reach_keep") return CH_KEEP.reduce((a, k) => a + (flows.reach[k] || 0), 0);
  if (metric.startsWith("util:")) return res.kindU[metric.slice(5)] || 0;
  if (metric.startsWith("reach:")) return flows.reach[metric.slice(6)] || 0;
  if (metric === "stream_lag") return Math.max(0, ...res.D.nodes.filter((n) => n.kind === "stream").map((n) => n.win || 10));
  if (metric in flows) return flows[metric];
  return res[metric];
}
var CH_UNITS = { flow_in: (v) => rigFmt3.rps(v) + "/s", flow_unanswered: (v) => v < 0.01 ? "none" : rigFmt3.rps(v) + "/s unanswered", reach_keep: (v) => rigFmt3.rps(v) + "/s", avail: (v) => v >= 99.995 ? "100%" : Math.floor(v * 100) / 100 + "%", p95: (v) => rigFmt3.ms(v), p99: (v) => rigFmt3.ms(v), err: (v) => rigFmt3.pct(v), cost: (v) => rigFmt3.usd(v) + "/mo", depth_max: (v) => Math.round(v).toLocaleString("en-US") + " jobs", drain_s: (v) => v === Infinity ? "never" : Math.round(v) + " s", stream_lag: (v) => Math.round(v) + " s" };
function chFmt(metric, v) {
  if (CH_UNITS[metric]) return CH_UNITS[metric](v);
  if (metric.startsWith("util:")) return v >= 9 ? "down" : Math.round(v * 100) + "%";
  if (metric.startsWith("reach:")) return rigFmt3.rps(v) + "/s";
  return Math.round(v * 1e3) / 10 + "%";
}
function chFmtTarget(c) {
  if (c.scen === "flow" && c.op === ">=" && c.value <= 0.5) return "some";
  if (c.metric === "flow_unanswered") return "none";
  return `${c.op === "<=" ? "≤" : "≥"} ${chFmt(c.metric, c.value)}`;
}
var CH_KEEP = ["sql", "nosql", "blob", "search", "vector", "geo", "dwh", "kafka"];
var CH_JOBS = {
  gpu: ["Requests reach a model server that writes the answer", "Nothing in your design runs the model. Wire the app servers to a GPU model server."],
  embed: ["Text is turned into vectors by an embedding service", "Questions and documents must be embedded before a vector search. Add an embedding service on the request path."],
  vector: ["Similar passages are found in a vector store", "Nothing searches by meaning. Wire the app servers to a vector store."],
  guard: ["Text is checked by a guardrail", "Nothing checks the text. Put a guardrail on the path the challenge describes."],
  search: ["Searches reach a search index", "Nothing answers text searches. Wire a search index in."],
  geo: ["Nearby searches reach a geo index", 'Nothing answers "what is near me". Wire a geo index in.'],
  dwh: ["Reports are built in a data warehouse", "Nothing holds the history the reports read. Feed a data warehouse."],
  blob: ["Files are kept in object storage", "The files have nowhere to live. Store them in object storage."],
  ext: ["Requests reach the outside service", "This challenge needs an outside provider (for example email or payments). Wire your servers to it."],
  ws: ["Messages are pushed through a WebSocket gateway", "Live messages need a connection that stays open. Add a WebSocket gateway."]
};
var CH_FLOW = {};
function chFlowChecks(C) {
  if (CH_FLOW[C.id]) return CH_FLOW[C.id];
  const T = C.traffic, F = [C.reference, ...C.alt || []].map((d) => {
    const r = chRun(d, T, "flow");
    return chFlows(r.D, T, r.M);
  });
  const on = (k) => F.every((fl) => (fl.reach[k] || 0) > 0), keeps = F.every((fl) => CH_KEEP.some((k) => k !== "kafka" && (fl.reach[k] || 0) > 0));
  const L = [
    { id: "flow-in", label: "Requests reach your design", scen: "flow", metric: "flow_in", op: ">=", value: 0.5, fix: "Users are not connected to anything. Wire Users to the first part of your design." },
    { id: "flow-answer", label: "Every request gets an answer", scen: "flow", metric: "flow_unanswered", op: "<=", value: 0.01, fix: "Follow one request from Users: every path must end at a part that answers it (a server, a cache or a store), not at a load balancer or gateway with nothing behind it." }
  ];
  if (F.every((fl) => fl.writes_stored >= 0.99) && T.reads < 1) L.push({ id: "flow-keep", label: "Every write is saved", scen: "flow", metric: "writes_stored", op: ">=", value: 0.99, fix: "Writes must reach a database or object storage, directly or through a queue and a worker. Servers forget everything when they restart." });
  else if (keeps) L.push({ id: "flow-keep", label: "Data is kept somewhere durable", scen: "flow", metric: "reach_keep", op: ">=", value: 0.01, fix: "Nothing in your design keeps data. Add a database, object storage or a log the data can live in." });
  Object.keys(CH_JOBS).filter(on).forEach((k) => L.push({ id: "flow-" + k, label: CH_JOBS[k][0], scen: "flow", metric: "reach:" + k, op: ">=", value: 0.01, fix: CH_JOBS[k][1] }));
  return CH_FLOW[C.id] = L;
}
function chChecks(C) {
  return chFlowChecks(C).concat(C.check);
}
function chScens(C) {
  return [...new Set(chChecks(C).map((c) => c.scen))];
}
function chEvaluate(C, design, pre) {
  const T = C.traffic, runs = Object.assign({}, pre), out = [];
  chScens(C).forEach((s) => {
    if (!runs[s]) runs[s] = chRun(design, T, s);
  });
  const flowsBy = {};
  chChecks(C).forEach((c) => {
    const r = runs[c.scen];
    const fl = flowsBy[c.scen] || (flowsBy[c.scen] = chFlows(r.D, T, r.M));
    const v = chMetric(r, fl, c.metric);
    const pass = c.op === "<=" ? v <= c.value + 1e-9 : v >= c.value - 1e-9;
    out.push(Object.assign({}, c, { measured: v, pass }));
  });
  const broken = out.some((c) => c.scen === "flow" && !c.pass);
  if (broken) out.forEach((c) => {
    if (c.scen !== "flow") {
      c.pass = false;
      c.blocked = true;
    }
  });
  return { checks: out, runs, passed: out.filter((c) => c.pass).length, total: out.length, ok: out.every((c) => c.pass), broken };
}
function chBlame(run) {
  const D = run.D, M = run.M;
  return D.nodes.filter((n) => n.kind !== "monitor").map((n) => ({ n, u: n.kind === "client" ? 0 : run.peakU[n.id] || 0, failed: M.node[n.id].failed || 0, lost: M.node[n.id].lost || 0 })).filter((x) => x.u >= 0.85 || x.failed > 0.5 || x.lost > 0.5).sort((a, b) => b.u - a.u).slice(0, 3);
}
window.LR_CH_ENGINE = { deadEnds: chDeadEnds, data: CH_DATA, checks: chChecks, run: chRun, scens: chScens, evaluate: chEvaluate, flows: chFlows, scen: CH_SCEN, fmt: chFmt, target: chFmtTarget };

// src/js/24d-challenges.js
import { $ as $4, RM as RM2, esc as esc4, store as store3 } from "lr-shell";
import { lrSteps } from "lr-shell";
import { mode as mode3, setMode as setMode2 } from "lr-shell";
import { pd as pd2, toast as toast4 } from "lr-shell";
import { tnAskAbout } from "lr-shell";
import { CH_LEVELS, chJSON as chJSON2, chKey as chKey2, chLevelName, chP as chP2 } from "lr-shell";
import { routeSync as routeSync2 } from "lr-shell";
import { RIG_KINDS as RIG_KINDS4, Rig as Rig3, RigModel as RigModel2, rigFmt as rigFmt5 } from "lr-shell";

// src/js/24e-challenge-modes.js
import { $ as $3, RM, esc as esc3, store as store2 } from "lr-shell";
import { mode as mode2, setMode } from "lr-shell";
import { pd, toast as toast3 } from "lr-shell";
import { CH_DAILY_D, CH_DAILY_KEY, CH_IVLOG, chDailyLog, chJSON, chKey, chP } from "lr-shell";
import { routeSync } from "lr-shell";
import { rigFmt as rigFmt4 } from "lr-shell";
var CH_IV_RUNS = 3;
function chDKey() {
  if (bd.daily) return CH_DAILY_D;
  return chKey(bd.ch.id, bd.chMode === "interview" ? "iv" : "d");
}
function chLoadB(C) {
  let B = chJSON(chDKey(), null);
  if (bd.daily && (!B || B.date !== bd.daily.date || B.id !== C.id)) {
    const bad = C.bad[bd.daily.bad];
    B = { nodes: bad.nodes.map((n) => Object.assign({}, n)), edges: bad.edges.map((e) => [...e]), date: bd.daily.date, id: C.id };
  }
  if (!B || !B.nodes || !B.nodes.some((n) => n.kind === "client")) B = chStart(C);
  B.reads = C.traffic.reads;
  B.rpsBase = B.rps = B.rps || C.traffic.rps;
  return B;
}
function chSaveB(B) {
  const D = { nodes: B.nodes.map(bdClean), edges: B.edges, rps: B.rpsBase || B.rps, reads: B.reads };
  if (bd.daily) {
    D.date = bd.daily.date;
    D.id = bd.ch.id;
  }
  store2.set(chDKey(), JSON.stringify(D));
}
function chIvLeft(C, iv) {
  return Math.max(0, C.minutes * 60 - Math.floor((Date.now() - iv.start) / 1e3));
}
var chClock = (s) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
function chSetMode(m) {
  const C = bd.ch;
  if (!C || bd.daily || m === bd.chMode || bd.chBusy) return;
  bdStop();
  chReset();
  bd.chMode = m;
  bd.chIvRep = null;
  bd.B = chLoadB(C);
  if (m === "interview") bd.chTab = "problem";
  renderBuild();
}
function chIvStart() {
  const C = bd.ch;
  chSetP(C.id, (p) => {
    p.iv = { start: Date.now(), runs: 0 };
  });
  store2.set(chKey(C.id, "iv"), "null");
  bdStop();
  chReset();
  bd.chIvRep = null;
  bd.B = chLoadB(C);
  bd.chTab = "problem";
  renderBuild();
}
function chIvTick() {
  const C = bd.ch, iv = C && chP(C.id).iv, el = $3("#ch-clock");
  if (!iv || bd.chMode !== "interview") {
    clearInterval(bd.chIvT);
    bd.chIvT = 0;
    return;
  }
  const left = chIvLeft(C, iv);
  if (el) {
    el.textContent = chClock(left);
    el.parentElement.classList.toggle("low", left <= 300);
  }
  if (left <= 0) {
    clearInterval(bd.chIvT);
    bd.chIvT = 0;
    chIvFinish(true);
  }
}
async function chIvFinish(timeUp) {
  const C = bd.ch;
  if (!C || bd.chBusy) return;
  const iv = chP(C.id).iv;
  if (!iv) return;
  chPlayStop(true);
  const D = chDesign(), sig = chSig(D), scens = chScens(C), runs = {};
  for (let i = 0; i < scens.length; i++) {
    bd.chBusy = { i, n: scens.length, name: CH_SCEN[scens[i]].name };
    chPaintRes();
    await new Promise((r) => setTimeout(r, 30));
    if (bd.ch !== C) return;
    runs[scens[i]] = chRun(D, C.traffic, scens[i]);
  }
  const E = chEvaluate(C, D, runs), base = E.runs.normal || E.runs[scens[0]];
  const rep = { at: Date.now(), secs: Math.min(C.minutes * 60, Math.round((Date.now() - iv.start) / 1e3)), limit: C.minutes * 60, runs: iv.runs, passed: E.passed, total: E.total, ok: E.ok, cost: base.cost, timeUp: !!timeUp };
  chSetP(C.id, (p) => {
    delete p.iv;
    p.ivs = [rep, ...p.ivs || []].slice(0, 10);
    p.total = E.total;
    if (!(p.best >= E.passed)) p.best = E.passed;
    if (E.ok && !p.solved) {
      p.solved = Date.now();
      p.solvedIv = 1;
    }
  });
  const log = chJSON(CH_IVLOG, []);
  log.unshift({ at: rep.at, id: C.id, passed: rep.passed, total: rep.total, ok: rep.ok });
  store2.set(CH_IVLOG, JSON.stringify(log.slice(0, 100)));
  bd.chBusy = null;
  bd.chRes = { E, sig, D };
  bd.chIvRep = rep;
  renderBuild();
  const tt = $3("#ch-tests");
  if (tt) tt.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "start" });
}
function chIvAbandon() {
  const C = bd.ch;
  chSetP(C.id, (p) => {
    delete p.iv;
  });
  bd.chRes = null;
  bd.chIvRep = null;
  renderBuild();
}
function chModeBar() {
  const C = bd.ch, p = chP(C.id), iv = p.iv;
  if (bd.daily) return "";
  const sw = `<div class="seg-tabs sm ch-mode" role="tablist" aria-label="How to practise"><button type="button" role="tab" data-chm="guided" aria-selected="${bd.chMode !== "interview"}">Guided</button><button type="button" role="tab" data-chm="interview" aria-selected="${bd.chMode === "interview"}">Interview${iv ? ' <span class="ch-live" aria-label="running"></span>' : ""}</button></div>`;
  if (bd.chMode !== "interview") return `<div class="ch-modebar">${sw}<p>Hints one at a time, a path through the tests, and the reference when you ask for it.</p></div>`;
  if (iv) {
    const left = chIvLeft(C, iv), rl = CH_IV_RUNS - (iv.runs || 0);
    return `<div class="ch-modebar on">${sw}<div class="ch-ivbar"><span class="ch-clockw${left <= 300 ? " low" : ""}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M10 3h4"/></svg><b class="tnum" id="ch-clock" role="timer" aria-label="Time left">${chClock(left)}</b> left</span>
      <span class="tnum">${rl} of ${CH_IV_RUNS} test runs left</span><span class="ch-ivx">Hints and the reference are closed.</span>
      <button type="button" class="btn-ink sm" id="ch-ivdone">Finish and see my result</button><button type="button" class="ch-l" id="ch-ivquit">Abandon</button></div></div>`;
  }
  const past = (p.ivs || []).slice(0, 3);
  return `<div class="ch-modebar on">${sw}<div class="ch-ivstart"><p><b>Practise it like the real thing.</b> ${C.minutes} minutes on the clock, on a fresh canvas (your guided design is kept). No hints and no reference. You can run the tests ${CH_IV_RUNS} times, the way you would check an idea with the interviewer. When you finish, or time runs out, every test is run on your final design.</p>
    <button type="button" class="btn-ink" id="ch-ivgo">Start the ${C.minutes}-minute clock</button>
    ${past.length ? `<p class="ch-ivpast">Earlier: ${past.map((r) => `<span class="tnum">${r.passed}/${r.total} in ${chClock(r.secs)}${r.ok ? " · passed" : ""}</span>`).join(" · ")}</p>` : ""}</div></div>`;
}
function chModeBind() {
  document.querySelectorAll("#build [data-chm]").forEach((b) => b.onclick = () => chSetMode(b.dataset.chm));
  const g = $3("#ch-ivgo");
  if (g) g.onclick = chIvStart;
  const d = $3("#ch-ivdone");
  if (d) d.onclick = () => chIvFinish(false);
  const q = $3("#ch-ivquit");
  if (q) q.onclick = () => {
    if (!q.dataset.sure) {
      q.dataset.sure = "1";
      q.textContent = "Abandon without a result?";
      return;
    }
    chIvAbandon();
  };
  clearInterval(bd.chIvT);
  bd.chIvT = 0;
  if (bd.chMode === "interview" && bd.ch && chP(bd.ch.id).iv) {
    bd.chIvT = setInterval(chIvTick, 1e3);
    chIvTick();
  }
}
function chIvReport() {
  const r = bd.chIvRep;
  if (!r) return "";
  return `<div class="ch-ivrep ${r.ok ? "ok" : "no"}"><h4>Interview result</h4><dl class="ch-nums">
    <div><dt>Tests passed</dt><dd class="tnum">${r.passed} of ${r.total}</dd></div><div><dt>Time used</dt><dd class="tnum">${chClock(r.secs)} of ${chClock(r.limit)}${r.timeUp ? " (time ran out)" : ""}</dd></div>
    <div><dt>Test runs before the end</dt><dd class="tnum">${r.runs} of ${CH_IV_RUNS}</dd></div><div><dt>Monthly cost</dt><dd class="tnum">${rigFmt4.usd(r.cost)}</dd></div></dl>
    <p>${r.ok ? "Your final design meets every requirement the simulator checks, without hints or the reference." : "The tests below show what your final design missed. Switch to Guided to keep working on it with hints, or start another interview."}</p>
    <button type="button" class="btn sm" id="ch-ivkeep">Continue this design in Guided</button></div>`;
}
function chIvKeep() {
  const C = bd.ch, D = chJSON(chKey(C.id, "iv"), null);
  if (!D) return;
  store2.set(chKey(C.id, "d"), JSON.stringify(D));
  bd.chMode = "interview";
  chSetMode("guided");
  toast3("Your interview design is now your guided design.");
}
var chSent = (name) => name.charAt(0).toLowerCase() + name.slice(1) + (/[?.!]$/.test(name) ? "" : ".");
function chPath(C, E) {
  const scens = chScens(C), st = scens.map((s) => {
    const cs = E ? E.checks.filter((c2) => c2.scen === s) : [];
    return { s, n: chChecks(C).filter((c2) => c2.scen === s).length, ok: cs.filter((c2) => c2.pass).length, run: !!E };
  });
  const cur = E ? st.findIndex((x) => x.ok < x.n) : 0;
  const steps = `<ol class="ch-path">${st.map((x, i) => `<li class="${x.run ? x.ok === x.n ? "p-ok" : "p-no" : ""}${i === cur ? " p-cur" : ""}"><span class="ch-pi">${x.run && x.ok === x.n ? CH_TICK : i + 1}</span><span>${esc3(CH_SCEN[x.s].name)}<em class="tnum">${x.run ? `${x.ok}/${x.n}` : `${x.n} test${x.n > 1 ? "s" : ""}`}</em></span></li>`).join("")}</ol>`;
  if (!E) return `<div class="ch-guide">${steps}<p><b>Start with “${esc3(CH_SCEN[scens[0]].name)}”</b> ${esc3(CH_SCEN[scens[0]].line(C.traffic))} Build until you think it holds, then run the tests.</p></div>`;
  if (cur < 0) return `<div class="ch-guide">${steps}<p><b>Every scenario passes.</b> Compare with the reference to see another way, or try it in Interview mode.</p></div>`;
  const c = E.checks.find((x) => x.scen === st[cur].s && !x.pass), k = chP(C.id).hints || 0;
  return `<div class="ch-guide">${steps}<p><b>Next: ${esc3(chSent(CH_SCEN[c.scen].name))}</b> “${esc3(c.label)}” measured <span class="tnum">${esc3(chFmt(c.metric, c.measured))}</span> and needs ${esc3(chFmtTarget(c))}. ${esc3(c.fix)}</p>
    <span class="ch-tlb"><button type="button" class="ch-tl-b" data-play="${c.scen}">Watch this run on your canvas</button>${k < C.hints.length ? `<button type="button" class="ch-tl-b" id="ch-ghint">Still stuck? Hint ${k + 1} of ${C.hints.length}</button>` : ""}</span></div>`;
}
function chGuideBind() {
  const h = $3("#ch-ghint");
  if (!h) return;
  h.onclick = () => {
    const C = bd.ch;
    chSetP(C.id, (p) => {
      p.hints = Math.min(C.hints.length, (p.hints || 0) + 1);
    });
    bd.chTab = "hints";
    document.querySelectorAll("#build [data-bt]").forEach((x) => x.setAttribute("aria-selected", x.dataset.bt === "hints"));
    $3("#ch-bp").innerHTML = chBrief("hints");
    const t = document.querySelector('#build [data-bt="hints"] .tnum');
    if (t) t.textContent = `${chP(C.id).hints}/${C.hints.length}`;
    chBriefBind();
    chPaintRes();
    const b = document.querySelector(".ch-brief");
    if (b) b.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "start" });
  };
}
var CH_DAILY_POOL = CH_DATA.flatMap((C) => (C.bad || []).map((b, i) => [C.id, i]));
function chDailyPick(date) {
  let h = 2166136261;
  for (const ch of "lr-daily:" + date) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const [id, bad] = CH_DAILY_POOL[h % CH_DAILY_POOL.length];
  return { date, id, bad };
}
function chDailySet(date, f) {
  const L = chDailyLog(), r = L[date] || (L[date] = Object.assign({ runs: 0 }, chDailyPick(date)));
  f(r);
  const keep = Object.keys(L).sort().slice(-90), out = {};
  keep.forEach((k) => out[k] = L[k]);
  store2.set(CH_DAILY_KEY, JSON.stringify(out));
}
function chDailyStreak() {
  const L = chDailyLog();
  let d = pd.today(), n = 0;
  if (!(L[d] && L[d].solved)) d = pd.add(d, -1);
  while (L[d] && L[d].solved) {
    n++;
    d = pd.add(d, -1);
  }
  return n;
}
function chDailyOpen() {
  const T = pd.today(), pick = chDailyPick(T), C = CH_BY[pick.id];
  if (!C) return;
  if (bd.ch && bd.daily && bd.daily.date === T && mode2 === "build") return;
  bdStop();
  chReset();
  bd.chIvRep = null;
  bd.ch = C;
  bd.daily = pick;
  bd.chMode = "guided";
  bd.view = "ch";
  bd.chTab = "problem";
  bd.B = chLoadB(C);
  chDailySet(T, (r) => {
    if (!r.opened) r.opened = Date.now();
  });
  if (mode2 !== "build") setMode("build");
  else {
    renderBuild();
    routeSync();
  }
  scrollTo(0, 0);
}
function chDailyBanner() {
  const D = bd.daily;
  if (!D) return "";
  const C = bd.ch, r = chDailyLog()[D.date] || {}, bad = C.bad[D.bad];
  return `<div class="ch-daily-b${r.solved ? " ok" : ""}"><p><b>${r.solved ? "Fixed." : "Someone built this, and it breaks."}</b> ${r.solved ? `Every test passes after ${r.runs} run${r.runs === 1 ? "" : "s"}. A new broken design arrives tomorrow.` : `The design on the canvas is “${esc3(bad.name)}”. Run the tests to see what fails, watch the failing run on your canvas, then change the design until every test passes.`}</p>
    ${chDailyStreak() ? `<span class="tnum">${chDailyStreak()} day${chDailyStreak() === 1 ? "" : "s"} in a row</span>` : ""}</div>`;
}
function chDailyRecord(E) {
  if (!bd.daily) return;
  chDailySet(bd.daily.date, (r) => {
    r.runs = (r.runs || 0) + 1;
    r.total = E.total;
    if (!(r.best >= E.passed)) r.best = E.passed;
    if (r.first == null) r.first = E.passed;
    if (E.ok && !r.solved) {
      r.solved = Date.now();
      r.hints = chP(bd.ch.id).hints || 0;
    }
  });
}
function chDailyCard() {
  const T = pd.today(), P = chDailyPick(T), C = CH_BY[P.id], r = chDailyLog()[T] || {}, s = chDailyStreak();
  if (!C) return "";
  return `<section class="ch-daily" aria-label="Daily fix"><div><p class="al-eye">Daily fix · ${esc3(pd.fmt(T))}</p><h2>${esc3(C.title)}</h2>
    <p>${r.solved ? `Fixed in ${r.runs} run${r.runs === 1 ? "" : "s"}. Come back tomorrow for another broken design.` : `A broken design is waiting: “${esc3(C.bad[P.bad].name)}”. Find what fails under the challenge's tests and fix it.`}</p></div>
    <div class="ch-daily-r"><span class="tnum">${s ? `${s} day${s === 1 ? "" : "s"} in a row` : "No streak yet"}</span><button type="button" class="${r.solved ? "btn" : "btn-ink"}" id="ch-dgo">${r.solved ? "Open it again" : r.runs ? "Keep fixing" : "Fix it"}</button></div></section>`;
}
window.LR_CH = Object.assign(window.LR_CH || {}, { daily: chDailyOpen, dailyPick: chDailyPick, dailyLog: chDailyLog, dailyStreak: chDailyStreak, dailyPool: CH_DAILY_POOL, setMode: chSetMode, ivStart: chIvStart, ivFinish: chIvFinish, ivRuns: CH_IV_RUNS });

// src/js/24d-challenges.js
var CH_BY = {};
CH_DATA.forEach((C) => CH_BY[C.id] = C);
var chf = { lvl: "all", st: "all", src: "all", q: "", view: "all", co: "all", time: "all", exp: "all", cc: [], more: false };
var CH_TIMES = [["short", "Up to 35 min", (m) => m <= 35], ["mid", "40 to 45 min", (m) => m > 35 && m < 50], ["long", "50 min or more", (m) => m >= 50]];
var CH_EXP = [["entry", "Entry"], ["mid", "Mid"], ["senior", "Senior"], ["staff", "Staff"]];
function chSetP(id, f) {
  const p = chP2(id);
  f(p);
  p.last = Date.now();
  store3.set(chKey2(id, "p"), JSON.stringify(p));
}
function chStatus(id) {
  const p = chP2(id);
  return p.solved ? "done" : p.runs || p.hints || store3.get(chKey2(id, "d")) ? "started" : "new";
}
function chCompanies(C) {
  return [...new Set((C.reported || []).map((r) => r.company))];
}
function chListWords(a) {
  return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
}
function chOrigin(C) {
  const R = C.reported || [];
  if (!R.length) return `<p class="ch-orig"><b>General interview practice.</b> Written for Learners Room and not linked to any company.</p>`;
  const conf = { high: "High confidence", medium: "Medium confidence", low: "Low confidence: a related question, not this exact one" };
  return `<div class="ch-orig"><b>Reported in interviews by candidates</b><ul>${R.map((r) => `<li><span class="ch-co">${esc4(r.company)}</span> ${esc4(r.asked)} <span class="ch-own">(in our words)</span> · <a href="${esc4(r.url)}" target="_blank" rel="noopener">${esc4(r.source)}</a>${r.date ? `, ${esc4(r.date)}` : ""} · ${esc4(conf[r.confidence] || r.confidence)}</li>`).join("")}</ul>
    <p>These are candidates' own accounts, collected by the source named and checked by us on ${esc4(R[0].verified || "")}. They are not questions confirmed or published by the company, and the company did not write, review or endorse this challenge. The brief, numbers, tests and reference here are written independently for Learners Room.</p>
    <p class="ch-tm">${CH_TM}</p></div>`;
}
function chLessons(C) {
  return (C.lessons || []).map((s) => {
    const [k, id] = s.split(":");
    const L = k === "problem" ? SD_PROBLEMS[id] : SD_CONCEPTS[id];
    return L ? { id, kind: k, title: L.title } : null;
  }).filter(Boolean);
}
var CH_TICK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
var CH_CROSS = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>';
function chDot(id) {
  const s = chStatus(id);
  return s === "done" ? `<span class="ds-st done" aria-label="Passed">${CH_TICK}</span>` : s === "started" ? '<span class="ds-st started" aria-label="Started"></span>' : '<span class="ds-st" aria-label="Not started"></span>';
}
function chForLesson(kind, id) {
  const key = kind + ":" + id, all = CH_DATA.filter((C) => (C.lessons || []).includes(key));
  const pick = (L) => L.find((C) => C.source === "lesson") || L[0];
  return pick(all.filter((C) => C.lessons[0] === key)) || (kind === "concept" ? pick(all) : null);
}
function chTabs(active) {
  const done = CH_DATA.filter((C) => chP2(C.id).solved).length;
  return `<div class="seg-tabs ch-tabs" role="tablist" aria-label="Playground mode"><button type="button" role="tab" data-chv="free" aria-selected="${active === "free"}">Free playground</button><button type="button" role="tab" data-chv="lib" aria-selected="${active === "lib"}">Interview challenges <span class="tnum">${done ? done + "/" : ""}${CH_DATA.length}</span></button></div>`;
}
function chTabsBind() {
  document.querySelectorAll("#build [data-chv]").forEach((b) => b.onclick = () => {
    if (b.getAttribute("aria-selected") === "true" && !bd.ch) return;
    chLeave(b.dataset.chv);
  });
}
function chReset() {
  bd.undo = [];
  bd.redo = [];
  bd.sel = null;
  bd.esel = null;
  bd.multi = [];
  bd.link = null;
  bd.scen = null;
  bd.hist = [];
  bd.t = 0;
  bd.M = null;
  bd.chRes = null;
  bd.chRef = false;
  bd.chRefE = null;
  bd.chStep = 0;
  bd.chBusy = null;
  clearInterval(bd.chIvT);
  bd.chIvT = 0;
}
function chStart(C) {
  return { nodes: [{ id: "users", kind: "client", x: 90, y: 280, label: "Users" }], edges: [], rps: C.traffic.rps, reads: C.traffic.reads };
}
function chOpen(id) {
  const C = CH_BY[id];
  if (!C) return;
  if (bd.ch && bd.ch.id === id && !bd.daily && mode3 === "build") {
    return;
  }
  bdStop();
  chReset();
  bd.chIvRep = null;
  bd.daily = null;
  bd.ch = C;
  bd.chMode = chP2(id).iv ? "interview" : "guided";
  bd.view = "ch";
  bd.B = chLoadB(C);
  bd.chTab = "problem";
  if (mode3 !== "build") setMode2("build");
  else {
    renderBuild();
    routeSync2();
  }
  scrollTo(0, 0);
}
function chLeave(view) {
  bdStop();
  if (bd.ch) {
    chReset();
    bd.ch = null;
    bd.daily = null;
    bd.B = bdLoad() || bdPreset("starter");
    bd.B.rpsBase = bd.B.rps;
  }
  bd.view = view === "lib" ? "lib" : "free";
  renderBuild();
  routeSync2();
  scrollTo(0, 0);
}
function chRoute(sub) {
  const m = /^c\/(.+)$/.exec(sub || "");
  if (m && CH_BY[m[1]]) {
    chOpen(m[1]);
    return;
  }
  if (sub === "daily") {
    chDailyOpen();
    return;
  }
  const v = sub === "challenges" ? "lib" : "free";
  if (bd.ch || bd.view !== v) {
    bdStop();
    if (bd.ch) {
      chReset();
      bd.ch = null;
      bd.daily = null;
      bd.B = bdLoad() || bdPreset("starter");
      bd.B.rpsBase = bd.B.rps;
    }
    bd.view = v;
    renderBuild();
  }
}
function chRows() {
  const q = chf.q.trim().toLowerCase(), tm = CH_TIMES.find((t) => t[0] === chf.time);
  return CH_DATA.filter((C) => (chf.lvl === "all" || C.level === chf.lvl) && (chf.src === "all" || (C.source || "interview") === chf.src) && (chf.st === "all" || chStatus(C.id) === chf.st) && (chf.co === "all" || (chf.co === "general" ? !chCompanies(C).length : chCompanies(C).includes(chf.co))) && (!tm || tm[2](C.minutes)) && (chf.exp === "all" || (C.experience || []).includes(chf.exp)) && (!chf.cc.length || (C.concepts || []).some((c) => chf.cc.includes(c))) && (!q || [C.title, C.brief, ...C.topics || [], ...C.concepts || []].some((t) => t.toLowerCase().includes(q))));
}
function chCoList() {
  const n = {};
  CH_DATA.forEach((C) => chCompanies(C).forEach((c) => n[c] = (n[c] || 0) + 1));
  return Object.keys(n).sort((a, b) => n[b] - n[a] || a.localeCompare(b)).map((c) => [c, n[c]]);
}
function chConceptList() {
  const n = {};
  CH_DATA.forEach((C) => (C.concepts || []).forEach((c) => n[c] = (n[c] || 0) + 1));
  return Object.keys(n).sort((a, b) => n[b] - n[a] || a.localeCompare(b)).map((c) => [c, n[c]]);
}
function chMoreCount() {
  return ["co", "src", "time", "exp"].filter((k) => chf[k] !== "all").length + chf.cc.length;
}
function chRow(C, meta) {
  const p = chP2(C.id), ln = chLevelName(C.level);
  return `<li><button type="button" data-ch="${C.id}">${chDot(C.id)}<span class="ch-rt"><span class="ix-t">${esc4(C.title)}${C.source === "lesson" ? '<span class="ix-tag">after a lesson</span>' : ""}</span><span class="ch-rm">${meta}</span></span>${p.best ? `<span class="ch-best tnum">${p.best}/${p.total} tests</span>` : ""}<span class="ch-min tnum">${C.minutes} min</span><span class="ix-lv ${C.level}">${ln}</span></button></li>`;
}
function chProgLine(ps) {
  const d = ps.filter((C) => chStatus(C.id) === "done").length, st = ps.filter((C) => chStatus(C.id) === "started").length;
  return { d, st, html: `<span class="tnum">${d}/${ps.length} passed${st ? ` · ${st} started` : ""}</span>` };
}
var CH_CONF = { high: "high confidence", medium: "medium confidence", low: "a related question" };
var CH_TM = "Company names and trademarks belong to their respective owners. Learners Room is an independent educational platform and is not affiliated with, sponsored by or endorsed by these companies.";
function chLibByLevel(rows) {
  return CH_LEVELS.map(([lv, ln]) => {
    const ps = rows.filter((C) => C.level === lv);
    if (!ps.length) return "";
    return `<section class="ix-group"><h2>${ln}<span class="tnum">${ps.filter((C) => chP2(C.id).solved).length}/${ps.length}</span></h2><ol class="ix-rows ch-rows">${ps.map((C) => chRow(C, `${chCompanies(C).length ? `<span class="ch-rep">Reported: ${esc4(chCompanies(C).join(", "))}</span> · ` : ""}${esc4((C.topics || []).join(" · "))}`)).join("")}</ol></section>`;
  }).join("");
}
function chLibByCompany(rows) {
  const cos = chCoList().filter(([c]) => chf.co === "all" || chf.co === c);
  const part = (key, name, ps, sub, meta) => {
    if (!ps.length) return "";
    const P = chProgLine(ps);
    return `<section class="ix-group ch-co-g" data-co="${esc4(key)}"><h2>${esc4(name)}${P.html}</h2><p class="ch-co-sub">${sub}</p>
      <div class="ds-bar ch-co-bar" role="img" aria-label="${P.d} of ${ps.length} passed"><i style="width:${Math.round(100 * P.d / ps.length)}%"></i></div>
      <ol class="ix-rows ch-rows">${ps.map((C) => chRow(C, meta(C))).join("")}</ol></section>`;
  };
  const out = cos.map(([co]) => {
    const ps = rows.filter((C) => chCompanies(C).includes(co));
    return part(co, co, ps, `${ps.length} ${ps.length === 1 ? "question" : "questions"} that candidates say they were asked at ${esc4(co)}, in our words. Each one names its source; none is confirmed by ${esc4(co)}.`, (C) => {
      const r = (C.reported || []).filter((x) => x.company === co);
      return r.map((x) => `<span class="ch-asked">${esc4(x.asked)}</span> <span class="ch-conf c-${esc4(x.confidence)}">${esc4(CH_CONF[x.confidence] || x.confidence)}</span>`).join(" · ");
    });
  }).join("");
  const gen = chf.co === "all" || chf.co === "general" ? part(
    "general",
    "General practice",
    rows.filter((C) => !chCompanies(C).length),
    "Written for Learners Room. No report links these to a particular company.",
    (C) => esc4((C.topics || []).join(" · "))
  ) : "";
  return out + gen;
}
function chRenderLib(box) {
  const done = CH_DATA.filter((C) => chP2(C.id).solved).length, rows = chRows();
  const seg = (key, opts, label) => `<div class="seg" role="radiogroup" aria-label="${label}" style="grid-template-columns:repeat(${opts.length},auto)">${opts.map(([v, l]) => `<button type="button" role="radio" data-f="${key}" data-v="${v}" aria-checked="${chf[key] === v}">${l}</button>`).join("")}</div>`;
  const chips = (key, opts, label) => `<div class="ch-fg" role="group" aria-label="${label}"><span class="ch-fl">${label}</span><span class="ch-fo">${opts.map(([v, l, n]) => `<button type="button" class="chip" data-fc="${key}" data-v="${esc4(v)}" aria-pressed="${key === "cc" ? chf.cc.includes(v) : chf[key] === v}">${esc4(l)}${n != null ? ` <span class="tnum">${n}</span>` : ""}</button>`).join("")}</span></div>`;
  const cos = chCoList(), more = chMoreCount(), cnt = rows.length;
  const levels = CH_LEVELS.filter(([l]) => CH_DATA.some((C) => C.level === l));
  box.innerHTML = `<div class="bd-in ch-lib">${chTabs("lib")}
    <header class="bd-head"><div><p class="al-eye">System design</p><h1>Interview challenges</h1>
      <p class="bd-lede">Each challenge gives you a brief, real numbers and an empty canvas. Build the system, then run the tests: your design is sent through normal traffic, peaks, spikes and failures, and every requirement is measured. Any architecture that meets the numbers passes.</p></div></header>
    <div class="ds-prog"><div class="ds-prog-t"><b class="tnum">${done}</b> of ${CH_DATA.length} passed<span>· results come from running your own design, step by step</span></div><div class="ds-bar"><i style="width:${Math.round(100 * done / CH_DATA.length)}%"></i></div></div>
    ${chDailyCard()}
    <div class="ch-view">${seg("view", [["all", "By difficulty"], ["co", "By company"]], "Group challenges")}</div>
    <div class="ix-filters ch-filters"><div class="ix-frow"><label class="ds-search"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input type="search" id="ch-q" placeholder="Find a challenge or topic" value="${esc4(chf.q)}" autocomplete="off" aria-label="Find a challenge"></label>
      ${levels.length > 1 ? seg("lvl", [["all", "All levels"], ...levels], "Difficulty") : ""}${seg("st", [["all", "Any status"], ["new", "Not started"], ["started", "Started"], ["done", "Passed"]], "Status")}
      <button type="button" class="chip ch-more" id="ch-more" aria-expanded="${chf.more}" aria-controls="ch-morep">More filters${more ? ` <span class="tnum">${more}</span>` : ""}</button></div>
      ${chf.more ? `<div class="ch-morep" id="ch-morep">
        ${chips("co", [["all", "Any"], ...cos.map(([c, n]) => [c, c, n]), ["general", "General practice", CH_DATA.filter((C) => !chCompanies(C).length).length]], "Company")}
        ${chips("src", [["all", "All"], ["interview", "Interview practice"], ["lesson", "After a lesson"]], "Kind")}
        ${chips("time", [["all", "Any"], ...CH_TIMES.map(([v, l]) => [v, l])], "Time")}
        ${chips("exp", [["all", "Any"], ...CH_EXP], "Experience")}
        ${chips("cc", chConceptList().map(([c, n]) => [c, c, n]), "Concepts")}
      </div>` : ""}
      <p class="ch-count" aria-live="polite"><span class="tnum">${cnt}</span> of ${CH_DATA.length} challenges${more || chf.lvl !== "all" || chf.st !== "all" || chf.q.trim() ? ' <button type="button" class="ch-clear" id="ch-clear">Clear filters</button>' : ""}</p></div>
    ${rows.length ? chf.view === "co" ? chLibByCompany(rows) : chLibByLevel(rows) : '<p class="ds-note">No challenge matches. Try another word, or clear a filter.</p>'}
    <p class="ch-note">${chf.view === "co" ? "A company name means candidates reported being asked a similar question there, in the source named on the challenge; confidence says how closely their account matches this brief. It does not mean the company wrote, confirmed or endorses it. " : "Company names mark questions candidates reported being asked there; each challenge names its source. "}Briefs, numbers and tests are written for Learners Room. The tests are educational estimates from a simple traffic model, not benchmarks of real systems. ${CH_TM}</p></div>`;
  chTabsBind();
  box.querySelectorAll("[data-ch]").forEach((b) => b.onclick = () => chOpen(b.dataset.ch));
  const dg = $4("#ch-dgo");
  if (dg) dg.onclick = chDailyOpen;
  box.querySelectorAll("[data-f]").forEach((b) => b.onclick = () => {
    chf[b.dataset.f] = b.dataset.v;
    chRenderLib(box);
  });
  box.querySelectorAll("[data-fc]").forEach((b) => b.onclick = () => {
    const k = b.dataset.fc, v = b.dataset.v;
    if (k === "cc") chf.cc = chf.cc.includes(v) ? chf.cc.filter((x) => x !== v) : [...chf.cc, v];
    else chf[k] = chf[k] === v && v !== "all" ? "all" : v;
    chRenderLib(box);
    const f = box.querySelector(`[data-fc="${k}"][data-v="${CSS.escape(v)}"]`);
    if (f) f.focus();
  });
  $4("#ch-more").onclick = () => {
    chf.more = !chf.more;
    chRenderLib(box);
    $4("#ch-more").focus();
  };
  const cl = $4("#ch-clear");
  if (cl) cl.onclick = () => {
    Object.assign(chf, { lvl: "all", st: "all", src: "all", q: "", co: "all", time: "all", exp: "all", cc: [] });
    chRenderLib(box);
  };
  const qi = $4("#ch-q");
  qi.oninput = () => {
    chf.q = qi.value;
    const pos = qi.selectionStart;
    chRenderLib(box);
    const n = $4("#ch-q");
    n.focus();
    n.setSelectionRange(pos, pos);
  };
}
var CH_BTABS = [["problem", "Problem"], ["req", "Requirements"], ["nums", "Numbers"], ["tests", "How it is tested"], ["hints", "Hints"]];
function chHead() {
  const C = bd.ch, ls = chLessons(C);
  const iv = bd.chMode === "interview", ivOn = iv && !!chP2(C.id).iv, runs = ivOn ? CH_IV_RUNS - (chP2(C.id).iv.runs || 0) : 1;
  return `<div class="ch-top"><button type="button" class="ch-back" id="ch-back"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>All challenges</button>${chTabs("lib")}</div>
    <header class="bd-head ch-head"><div><p class="al-eye">${bd.daily ? `Daily fix · ${esc4(pd2.fmt(bd.daily.date))}` : "Interview challenge"} · ${chLevelName(C.level)} · about ${C.minutes} min${chCompanies(C).length ? ` · reported at ${esc4(chListWords(chCompanies(C)))}` : ""}</p><h1>${esc4(C.title)}</h1>
      ${ls.length ? `<p class="ch-ls">Background: ${ls.map((L) => `<button type="button" class="ch-l" data-lesson="${esc4(L.id)}">${esc4(L.title)}</button>`).join(", ")}</p>` : ""}</div>
      <div class="ch-hact">${iv ? "" : '<button type="button" class="lr-pn-b cx-askbtn" id="ch-coach" aria-label="Ask Tony" title="Ask Tony about this design: Tony reads its parts and the simulator&#39;s test results"><span class="sig" aria-hidden="true"></span><span>Ask Tony</span></button>'}<button type="button" class="btn-ink" id="ch-run"${iv && !ivOn ? " hidden" : ""}>Run the tests</button></div></header>
    ${chModeBar()}${chDailyBanner()}
    <section class="ch-brief" aria-label="The brief"><div class="seg-tabs sm" role="tablist" aria-label="Brief">${CH_BTABS.map(([k, l]) => `<button type="button" role="tab" data-bt="${k}" aria-selected="${bd.chTab === k}">${l}${k === "hints" ? iv ? ' <span class="tnum">closed</span>' : ` <span class="tnum">${chP2(C.id).hints || 0}/${C.hints.length}</span>` : ""}</button>`).join("")}</div>
      <div class="ch-bp" id="ch-bp" role="tabpanel">${chBrief(bd.chTab)}</div></section>`;
}
function chShape(T) {
  const o = [];
  if (T.hot) o.push(`<b>Hottest key.</b> ${Math.round(T.hot * 100)}% of the traffic reaching a sharded store or a cache cluster is for one key${T.viral ? `, and ${Math.round(T.viral * 100)}% when something goes viral` : ""}. That key lives on one shard or node.`);
  if (T.fanout > 1) o.push(`<b>Fan-out.</b> Each write a server sends to a database or cache becomes ${T.fanout.toLocaleString("en-US")} writes (one per follower or member).`);
  if (T.scatter) o.push("<b>Scatter reads.</b> The data is split by document, so every read asks every shard of the database and waits for the slowest.");
  return o.map((x) => `<p class="ch-store">${x}</p>`).join("");
}
function chBrief(tab) {
  const C = bd.ch, T = C.traffic;
  if (tab === "req") return `<div class="ch-cols"><div><h3>Functional</h3><ul>${C.functional.map((t) => `<li>${esc4(t)}</li>`).join("")}</ul></div><div><h3>Non-functional</h3><ul>${C.nonfunctional.map((t) => `<li>${esc4(t)}</li>`).join("")}</ul></div></div>`;
  if (tab === "nums") {
    const row = (k, v) => `<div><dt>${esc4(k)}</dt><dd>${v}</dd></div>`;
    return `<dl class="ch-nums">${row("Normal traffic", rigFmt5.rps(T.rps) + " requests/s")}${row("Daily peak", rigFmt5.rps(T.peak) + " requests/s")}${row("Spike", rigFmt5.rps(T.spike) + " requests/s")}
      ${row("Reads : writes", `${Math.round(T.reads * 100)} : ${Math.round((1 - T.reads) * 100)}`)}${row("Latency target", `p95 ≤ ${rigFmt5.ms(T.p95)}, p99 ≤ ${rigFmt5.ms(T.p99)}`)}${row("Availability", esc4(T.availability))}${row("Budget", rigFmt5.usd(T.budget) + " a month")}</dl>
      <p class="ch-store"><b>Storage.</b> ${esc4(T.storage)}</p>${chShape(T)}`;
  }
  if (tab === "tests") {
    const by = chScens(C).map((s) => ({ s, S: CH_SCEN[s], cs: chChecks(C).filter((c) => c.scen === s) }));
    return `<p class="bd-muted">Your design is run through ${by.length} scenario${by.length > 1 ? "s" : ""}, one second at a time. Each test reads a number from that run and compares it with the target.</p>
      <ol class="ch-scl">${by.map((g) => `<li><b>${esc4(g.S.name)}</b><span>${esc4(g.S.line(T))}</span><ul>${g.cs.map((c) => `<li>${esc4(c.label)} <em class="tnum">${esc4(chFmtTarget(c))}</em></li>`).join("")}</ul></li>`).join("")}</ol>
      <p class="ch-lim"><b>What the simulator leaves out.</b> ${esc4(C.limits)} ${esc4(CH_UNSUPPORTED.region)}</p>`;
  }
  if (tab === "hints" && bd.chMode === "interview") return '<p class="bd-muted">Hints are closed in Interview mode, as they would be in the room. Switch to Guided to use them; your interview canvas is kept.</p>';
  if (tab === "hints") {
    const k = Math.min(chP2(C.id).hints || 0, C.hints.length);
    return `<p class="bd-muted">Each hint goes one step further. Interviewers notice how much help you needed, so try the next step on the canvas before opening another.</p>
      ${k ? `<ol class="ch-hl">${C.hints.slice(0, k).map((h) => `<li>${esc4(h)}</li>`).join("")}</ol>` : ""}
      ${k < C.hints.length ? `<button type="button" class="btn sm" id="ch-hint">Show hint ${k + 1} of ${C.hints.length}</button>` : '<p class="bd-muted">That was the last hint. The reference design, under the tests, shows a full answer.</p>'}`;
  }
  return `<p class="ch-bt">${esc4(C.brief)}</p>${chOrigin(C)}<p class="bd-muted">${bd.daily ? "The canvas starts with the broken design. Change, resize, add or remove parts and wires, and run the tests as often as you like." : bd.chMode === "interview" ? `Start from Users: drag parts in from the left, connect them and size them. You can run the tests ${CH_IV_RUNS} times before you finish, so say to yourself what you expect before each run.` : "Start from Users: drag parts in from the left, connect them, size them, and press Run the tests when you think the design meets the brief. You can run as often as you like."}</p>`;
}
function chBriefBind() {
  const C = bd.ch;
  document.querySelectorAll("#build [data-bt]").forEach((b) => b.onclick = () => {
    bd.chTab = b.dataset.bt;
    document.querySelectorAll("#build [data-bt]").forEach((x) => x.setAttribute("aria-selected", x === b));
    $4("#ch-bp").innerHTML = chBrief(bd.chTab);
    chBriefBind();
  });
  const h = $4("#ch-hint");
  if (h) h.onclick = () => {
    chSetP(C.id, (p) => {
      p.hints = Math.min(C.hints.length, (p.hints || 0) + 1);
    });
    $4("#ch-bp").innerHTML = chBrief("hints");
    const t = document.querySelector('#build [data-bt="hints"] .tnum');
    if (t) t.textContent = `${chP2(C.id).hints}/${C.hints.length}`;
    chBriefBind();
    const n = $4("#ch-hint") || $4("#ch-bp");
    n.focus && n.focus();
  };
}
function chDesign() {
  return { nodes: bd.B.nodes.map(bdClean), edges: bd.B.edges.map((e) => [...e]) };
}
function chSig(D) {
  return JSON.stringify([D.nodes.map((n) => [n.id, n.kind, n.n || 1, n.hit, n.replicas || 0, n.shards || 1, n.cap]).sort(), D.edges.map((e) => e.join(">")).sort()]);
}
async function chRunTests() {
  const C = bd.ch;
  if (!C || bd.chBusy) return;
  if (bd.chMode === "interview") {
    const iv = chP2(C.id).iv;
    if (!iv || (iv.runs || 0) >= CH_IV_RUNS) return;
  }
  const D = chDesign(), sig = chSig(D), scens = chScens(C), runs = {};
  for (let i = 0; i < scens.length; i++) {
    bd.chBusy = { i, n: scens.length, name: CH_SCEN[scens[i]].name };
    chPaintRes();
    await new Promise((r) => setTimeout(r, 30));
    if (bd.ch !== C) return;
    runs[scens[i]] = chRun(D, C.traffic, scens[i]);
  }
  const E = chEvaluate(C, D, runs);
  bd.chBusy = null;
  bd.chRes = { E, sig, D };
  bd.chIvRep = null;
  if (bd.daily) {
    chDailyRecord(E);
    renderBuild();
    const t = $4("#ch-tests");
    if (t) t.scrollIntoView({ behavior: RM2 ? "auto" : "smooth", block: "start" });
    return;
  }
  if (bd.chMode === "interview") {
    chSetP(C.id, (p) => {
      if (p.iv) p.iv.runs = (p.iv.runs || 0) + 1;
    });
    renderBuild();
    const t = $4("#ch-tests");
    if (t) t.scrollIntoView({ behavior: RM2 ? "auto" : "smooth", block: "start" });
    return;
  }
  chSetP(C.id, (p) => {
    p.runs = (p.runs || 0) + 1;
    p.total = E.total;
    if (!(p.best >= E.passed)) p.best = E.passed;
    if (E.ok && !p.solved) {
      p.solved = Date.now();
      p.solvedRef = !!p.ref;
    }
  });
  chPaintRes();
  const tt = $4("#ch-tests");
  if (tt) tt.scrollIntoView({ behavior: RM2 ? "auto" : "smooth", block: "start" });
}
function chStale() {
  const el = $4("#ch-stale");
  if (el && bd.chRes) el.hidden = chSig(chDesign()) === bd.chRes.sig;
}
function chTestsPanel() {
  return `<div class="bd-panel ch-tests" id="ch-tests"><div class="bd-rh"><h3>Tests</h3><button type="button" class="btn sm" id="ch-run2">Run the tests</button></div><div id="ch-res" aria-live="polite">${chResHtml()}</div></div><div class="bd-panel ch-refp" id="ch-ref">${chRefHtml()}</div>`;
}
function chResHtml() {
  const C = bd.ch, p = chP2(C.id), R = bd.chRes;
  if (bd.chBusy) {
    const b = bd.chBusy;
    return `<div class="ch-busy"><b>Running ${esc4(b.name)}</b><span class="tnum">scenario ${b.i + 1} of ${b.n}</span><i style="--w:${Math.round(100 * b.i / b.n)}%"></i></div>`;
  }
  const guide = bd.chMode !== "interview" ? chPath(C, R && R.E) : "";
  if (bd.chMode === "interview" && !chP2(C.id).iv && !bd.chIvRep) return `<p class="bd-muted">Start the clock above to begin. ${chChecks(C).length} tests in ${chScens(C).length} scenarios will run on your final design.</p>`;
  if (!R) return `${guide}<p class="bd-muted">${chChecks(C).length} tests in ${chScens(C).length} scenarios. Open “How it is tested” in the brief to see each one.${p.runs ? ` Your best so far: ${p.best} of ${p.total} tests${p.solved ? ", all passing" : ""}.` : ""}</p>
    <ul class="ch-cl">${chChecks(C).map((c) => `<li class="c-wait"><span class="ch-ci" aria-hidden="true"></span><span class="ch-cb"><b>${esc4(c.label)}</b><em>${esc4(CH_SCEN[c.scen].name)} · needs ${esc4(chFmtTarget(c))}</em></span></li>`).join("")}</ul>${chHow()}`;
  const E = R.E;
  return `${chIvReport()}${guide}<p class="ch-sum ${E.ok ? "ok" : "no"}"><b class="tnum">${E.passed} of ${E.total}</b> tests pass${E.ok ? ". Your design meets every requirement the simulator checks." : E.broken ? ". Your design does not work yet at light traffic, so speed, availability and cost are not judged. Fix the first failing test." : "."}</p>
    <p class="ch-stale" id="ch-stale" hidden>Your design has changed since this run. Run the tests again to check it.</p>
    <ul class="ch-cl">${E.checks.map((c, i) => `<li class="${c.pass ? "c-ok" : c.blocked ? "c-wait" : "c-no"}"><span class="ch-ci"${c.blocked ? ' aria-hidden="true"' : ""}>${c.pass ? CH_TICK : c.blocked ? "" : CH_CROSS}</span><span class="ch-cb"><b>${esc4(c.label)}</b><em>${esc4(CH_SCEN[c.scen].name)} · ${c.blocked ? `not judged yet: your design must work first (needs ${esc4(chFmtTarget(c))})` : `measured <span class="tnum">${esc4(chFmt(c.metric, c.measured))}</span>, needs ${esc4(chFmtTarget(c))}`}</em>${c.pass || c.blocked ? "" : `<span class="ch-fix">${esc4(c.fix)}</span>`}
      <span class="ch-tlb"><button type="button" class="ch-tl-b" data-play="${c.scen}">Watch it on your canvas</button><button type="button" class="ch-tl-b" data-tl="${i}" aria-expanded="false">Show the chart</button></span><span class="ch-tl" id="ch-tl-${i}" hidden></span></span></li>`).join("")}</ul>
    <div class="ch-assess"><h4>Assessment</h4><ul>${chAssess(C, E, R.D).map((t) => `<li>${t}</li>`).join("")}</ul></div>${chHow()}`;
}
function chHow() {
  return `<p class="ch-disc">These are educational estimates from a simple, stated model, meant for comparing designs. They are not measurements of real systems.</p>
    <details class="op-model"><summary>How tests are run</summary><p>Time moves in one-second steps. Each step sets the traffic and any failure for that second, sends the requests along your wires with the same model as the playground (capacity per instance, waiting time that grows as 1 ÷ (1 − utilisation), latency percentiles from 2,000 sampled requests, a 2-second timeout), and carries queue backlogs into the next second. A request that stops at a part which only passes traffic on (Users, DNS, a load balancer, a gateway, a firewall or a rate limiter with nothing behind it) never gets an answer, so it counts as failed and timed out. Availability is requests answered ÷ requests sent over the whole scenario; latency and failure checks use the worst second. Cost is the monthly list price the model assumes for every instance. The same design always gets the same result.</p><p>Some hard challenges add a traffic shape, listed under Numbers. <b>Hottest key</b>: keys are hashed to shards (or to nodes of a NoSQL or Redis cluster), so the one holding the hot key gets that share plus its even part of the rest, and fills first; usable capacity is total ÷ (units × hot share + 1 − hot share). Read replicas multiply it and a CDN is not affected. <b>Fan-out</b>: every write a server sends to a database or cache becomes that many writes; writes put on a queue are copied by the worker that takes them. <b>Scatter reads</b>: every read asks every shard, so read capacity does not grow with shards and a read waits for the slowest one.</p><p>${esc4(CH_UNSUPPORTED.region)}</p></details>`;
}
function chAssess(C, E, D) {
  const out = [], T = C.traffic, nm = (n) => esc4(n.label || RIG_KINDS4[n.kind].name) + ((n.n || 1) > 1 ? ` ×${n.n}` : "");
  const failS = [...new Set(E.checks.filter((c) => !c.pass).map((c) => c.scen))];
  failS.forEach((s) => {
    const run = E.runs[s], bl = chBlame(run), S = CH_SCEN[s];
    if (!bl.length) {
      out.push(`<b>${esc4(S.name)}:</b> no part was overloaded or down at the end, so the failing test is about the shape of the design. Read its hint above.`);
      return;
    }
    out.push(`<b>${esc4(S.name)}:</b> ` + bl.map((x) => x.lost ? `${x.n.kind === "client" ? "Users are not connected to anything, so" : nm(x.n) + " has nothing behind it, so"} about ${rigFmt5.rps(x.lost)} requests a second get no answer` : x.u >= 9 ? `${nm(x.n)} was down` : `${nm(x.n)} reached ${Math.round(x.u * 100)}% busy${x.failed > 0.5 ? ` and dropped about ${rigFmt5.rps(x.failed)} requests a second` : ""}`).join("; ") + ".");
  });
  const base = E.runs.normal || E.runs[Object.keys(E.runs)[0]], fl = chFlows(base.D, T, base.M);
  const has = (k) => D.nodes.some((n) => n.kind === k);
  if (has("cache") || has("cdn")) out.push(`Caches and CDNs answer ${Math.round(fl.reads_cached * 100)}% of reads, so ${rigFmt5.rps(base.M.rps * T.reads * (1 - fl.reads_cached))} reads a second go further in.`);
  else if (T.reads >= 0.9) out.push(`Nothing caches reads, and ${Math.round(T.reads * 100)}% of traffic is reads: every one reaches a database or store.`);
  out.push(`${Math.round(fl.writes_stored * 100)}% of writes reach durable storage${fl.writes_queued > 0.01 ? `, ${Math.round(fl.writes_queued * 100)}% through a queue or log` : ""}.`);
  if (has("ratelimit")) out.push(`${Math.round(fl.guarded * 100)}% of the traffic reaching web and app servers has passed a rate limiter.`);
  const pk = E.runs.peak;
  if (pk) {
    const top = D.nodes.filter((n) => n.kind !== "client" && n.kind !== "monitor").map((n) => [n, pk.peakU[n.id] || 0]).sort((a, b) => b[1] - a[1])[0];
    if (top && top[1] >= 0.01) out.push(`Busiest part at the peak: ${nm(top[0])} at ${top[1] >= 9 ? "down" : Math.round(top[1] * 100) + "%"}.`);
  }
  out.push(`Cost: ${rigFmt5.usd(base.cost)} a month, ${Math.round(100 * base.cost / T.budget)}% of the ${rigFmt5.usd(T.budget)} budget.`);
  return out;
}
function chTimeline(run, c) {
  const L = run.line, W = 520, H = 120, n = L.length, x = (i) => 26 + i * (W - 36) / Math.max(1, n - 1);
  const maxR = Math.max(...L.map((l) => l.rps), 1), maxP = Math.max(300, ...L.map((l) => Math.min(3e3, l.p95)));
  const path = (f, max) => L.map((l, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + (H - 16 - Math.min(1, f(l) / max) * (H - 26)).toFixed(1)).join("");
  const lim = c.metric === "p95" || c.metric === "p99" ? `<line class="ch-lim-l" x1="26" x2="${W - 10}" y1="${(H - 16 - Math.min(1, c.value / maxP) * (H - 26)).toFixed(1)}" y2="${(H - 16 - Math.min(1, c.value / maxP) * (H - 26)).toFixed(1)}"/>` : "";
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc4(CH_SCEN[run.scen].name)}, second by second"><path class="bd-c-rps" d="${path((l) => l.rps, maxR)}"/><path class="bd-c-p95" d="${path((l) => Math.min(3e3, l.p95), maxP)}"/><path class="bd-c-err" d="${path((l) => l.err, 100)}"/>${lim}<line class="bd-c-ax" x1="26" x2="${W - 10}" y1="${H - 16}" y2="${H - 16}"/></svg>
    <span class="bd-leg"><span class="rps"></span>traffic (up to ${rigFmt5.rps(maxR)}/s) <span class="p95"></span>p95 (up to ${rigFmt5.ms(maxP)}) <span class="err"></span>failed (0–100%) · ${n} s</span>`;
}
function chPaintRes() {
  const el = $4("#ch-res");
  if (!el) return;
  el.innerHTML = chResHtml();
  const iv = bd.chMode === "interview" ? chP2(bd.ch.id).iv : null, left = iv ? CH_IV_RUNS - (iv.runs || 0) : 1, ivOff = bd.chMode === "interview" && !iv;
  ["#ch-run", "#ch-run2"].forEach((s) => {
    const b = $4(s);
    if (b) {
      b.hidden = ivOff;
      b.disabled = !!bd.chBusy || left <= 0;
      b.textContent = bd.chBusy ? "Running…" : left <= 0 ? "No test runs left" : iv ? `Run the tests (${left} left)` : "Run the tests";
    }
  });
  el.querySelectorAll("[data-tl]").forEach((b) => b.onclick = () => {
    const i = +b.dataset.tl, box = $4("#ch-tl-" + i), c = bd.chRes.E.checks[i], open = box.hidden;
    if (open && !box.innerHTML) box.innerHTML = chTimeline(bd.chRes.E.runs[c.scen], c);
    box.hidden = !open;
    b.setAttribute("aria-expanded", open);
    b.textContent = open ? "Hide the chart" : "Show the chart";
  });
  el.querySelectorAll("[data-play]").forEach((b) => b.onclick = () => chPlay(b.dataset.play));
  const k = $4("#ch-ivkeep");
  if (k) k.onclick = chIvKeep;
  chGuideBind();
  chStale();
  if (bd.chRef) chPaintRef();
}
function chRefHtml() {
  const C = bd.ch;
  if (bd.chMode === "interview" && chP2(C.id).iv) return `<div class="bd-rh"><h3>Reference design</h3></div><p class="bd-muted">Closed until the interview ends.</p>`;
  if (!bd.chRef) return `<div class="bd-rh"><h3>Reference design</h3><button type="button" class="btn sm" id="ch-ref-show">Show the reference</button></div>
    <p class="bd-muted">A worked answer with its reasoning, its own test results next to yours, and a step-by-step request flow. It stays hidden until you ask, so try the hints first.</p>`;
  const R = C.reference;
  return `<div class="bd-rh"><h3>Reference design</h3><button type="button" class="btn sm" id="ch-ref-hide">Hide the reference</button></div>
    <p>${esc4(R.summary)}</p>
    <div class="ch-ref-rig" id="ch-ref-rig"></div>
    <div class="ch-flow" id="ch-flow"></div>
    <div id="ch-cmp"></div>
    <div class="ch-cols"><div><h3>Why it is built this way</h3><ul>${R.decisions.map((t) => `<li>${esc4(t)}</li>`).join("")}</ul></div><div><h3>Trade-offs to discuss</h3><ul>${R.tradeoffs.map((t) => `<li>${esc4(t)}</li>`).join("")}</ul></div></div>
    <p class="bd-muted">This is one good answer, not the only one. Your design passes on its own numbers, whatever shape it takes.</p>`;
}
function chRefBind() {
  const s = $4("#ch-ref-show");
  if (s) s.onclick = () => {
    if (!s.dataset.sure) {
      s.dataset.sure = "1";
      s.textContent = "Show the full answer?";
      s.classList.add("ch-sure");
      return;
    }
    chSetP(bd.ch.id, (p) => {
      if (!p.ref) p.ref = Date.now();
    });
    bd.chRef = true;
    bd.chStep = 0;
    $4("#ch-ref").innerHTML = chRefHtml();
    chRefBind();
    chMountRef();
    chPaintRef();
  };
  const h = $4("#ch-ref-hide");
  if (h) h.onclick = () => {
    chStopRef();
    bd.chRef = false;
    $4("#ch-ref").innerHTML = chRefHtml();
    chRefBind();
  };
}
function chStopRef() {
  chFlowStop();
  if (bd.chR) {
    Rig3.stop(bd.chR);
    bd.chR = null;
  }
}
function chMountRef() {
  const C = bd.ch, R = C.reference, host = $4("#ch-ref-rig");
  if (!host) return;
  chStopRef();
  const nodes = R.nodes.map((n) => Object.assign({}, n)), edges = R.edges.map((e) => [...e]);
  const x0 = Math.min(...nodes.map((n) => n.x)), y0 = Math.min(...nodes.map((n) => n.y));
  nodes.forEach((n) => {
    n.x = n.x - x0 + 80;
    n.y = n.y - y0 + 70;
  });
  const w = Math.max(600, Math.max(...nodes.map((n) => n.x)) + 80), h = Math.max(260, Math.max(...nodes.map((n) => n.y)) + 90);
  bd.chR = Rig3.mount(host, { id: "chref", w, h, label: "Reference design for " + C.title, nodes, edges, onNode: (id) => {
    const i = R.flow.findIndex((f) => f.node === id);
    if (i >= 0) {
      bd.chStep = i;
      chPaintFlow();
    }
  } });
  Rig3.paint(bd.chR, RigModel2.solve(chSpec({ nodes, edges, rps: C.traffic.rps, reads: C.traffic.reads }, C.traffic)));
  if (!bd.chRefE) bd.chRefE = chEvaluate(C, { nodes, edges });
}
function chPaintRef() {
  chPaintFlow();
  chPaintCmp();
}
function chFlowStop() {
  if (bd.chPlay) {
    clearInterval(bd.chPlay);
    bd.chPlay = 0;
  }
}
function chPaintFlow() {
  const el = $4("#ch-flow"), C = bd.ch;
  if (!el || !bd.chR) {
    chFlowStop();
    return;
  }
  const F = C.reference.flow, i = Math.max(0, Math.min(F.length - 1, bd.chStep || 0)), f = F[i], N = C.reference.nodes.find((n) => n.id === f.node);
  bd.chStep = i;
  bd.chR.gN.querySelectorAll(".rig-n").forEach((g) => g.classList.toggle("bd-sel", g.dataset.id === f.node));
  if (!el.querySelector(".ch-flow-bar")) {
    el.innerHTML = '<p aria-live="polite"></p><div class="ch-flow-bar"></div>';
    bd.chBar = lrSteps(el.querySelector(".ch-flow-bar"), {
      id: "chf",
      back() {
        chFlowStop();
        bd.chStep--;
        chPaintFlow();
      },
      next() {
        chFlowStop();
        bd.chStep++;
        chPaintFlow();
      },
      restart() {
        chFlowStop();
        bd.chStep = 0;
        chPaintFlow();
      },
      play() {
        if (bd.chPlay) {
          chFlowStop();
          return chPaintFlow();
        }
        if (bd.chStep >= bd.ch.reference.flow.length - 1) bd.chStep = -1;
        const tick = () => {
          if (!$4("#ch-flow") || bd.chStep >= bd.ch.reference.flow.length - 1) {
            chFlowStop();
            if ($4("#ch-flow")) chPaintFlow();
            return;
          }
          bd.chStep++;
          chPaintFlow();
        };
        bd.chPlay = setInterval(tick, 2600);
        tick();
      },
      jump(k) {
        chFlowStop();
        bd.chStep = k - 1;
        chPaintFlow();
      },
      name(k) {
        const g = bd.ch.reference.flow[k - 1], M = g && bd.ch.reference.nodes.find((n) => n.id === g.node);
        return M ? M.label || RIG_KINDS4[M.kind].name : "";
      }
    });
  }
  el.querySelector("p").innerHTML = `<b>${esc4(N ? N.label || RIG_KINDS4[N.kind].name : f.node)}</b>${esc4(f.say)}`;
  bd.chBar.sync({ k: i + 1, n: F.length, playing: !!bd.chPlay, title: esc4(N ? N.label || RIG_KINDS4[N.kind].name : f.node) });
}
function chPaintCmp() {
  const el = $4("#ch-cmp"), C = bd.ch, RE = bd.chRefE;
  if (!el || !RE) return;
  const Y = bd.chRes && bd.chRes.E, cost = (E) => (E.runs.normal || E.runs[Object.keys(E.runs)[0]]).cost;
  const cell = (c) => c ? `<span class="${c.pass ? "ok" : "no"}">${c.pass ? CH_TICK : CH_CROSS}<span class="tnum">${esc4(chFmt(c.metric, c.measured))}</span></span>` : '<span class="bd-muted">not run</span>';
  el.innerHTML = `<table class="ch-cmp"><caption>Your last run next to the reference, on the same tests</caption><thead><tr><th scope="col">Test</th><th scope="col">Yours</th><th scope="col">Reference</th></tr></thead><tbody>
    ${RE.checks.map((c, i) => `<tr><th scope="row">${esc4(c.label)}</th><td>${cell(Y && Y.checks[i])}</td><td>${cell(c)}</td></tr>`).join("")}
    <tr class="ch-cmp-t"><th scope="row">Tests passed · monthly cost</th><td class="tnum">${Y ? `${Y.passed}/${Y.total} · ${rigFmt5.usd(cost(Y))}` : "–"}</td><td class="tnum">${RE.passed}/${RE.total} · ${rigFmt5.usd(cost(RE))}</td></tr></tbody></table>`;
}
function chPlay(scen) {
  const C = bd.ch, S = CH_SCEN[scen];
  if (!C || !S || !bd.R) return;
  chPlayStop(true);
  const D = chClone(chDesign());
  D.reads = C.traffic.reads;
  D.nodes.forEach((n) => {
    n._cap0 = n.cap;
  });
  bd.scen = null;
  bd.hist = [];
  bd.chPlay = { scen, S, D, t: 0, q: {} };
  bd.R.o.nodes = D.nodes;
  bd.R.o.edges = D.edges;
  bdControls();
  chPlayTick();
  const st = $4("#bd-rig");
  if (st) st.scrollIntoView({ behavior: RM2 ? "auto" : "smooth", block: "center" });
}
function chPlayTick() {
  const P = bd.chPlay, C = bd.ch;
  if (!P || !C) return;
  const D = P.D, T = C.traffic;
  D.nodes.forEach((n) => {
    n.down = 0;
    n.cap = n._cap0;
  });
  D.hot = null;
  P.S.at(P.t, D, T);
  D.nodes.forEach((n) => {
    if (n.kind === "queue" || n.kind === "kafka") n.backlog = P.q[n.id] || 0;
  });
  const M = chDeadEnds(D, RigModel2.solve(chSpec(D, T)));
  D.nodes.forEach((n) => {
    if (n.kind === "queue" || n.kind === "kafka") {
      P.q[n.id] = M.node[n.id].held || 0;
      n.depth = P.q[n.id];
    }
  });
  bd.M = M;
  Rig3.paint(bd.R, M);
  chMarkLost(bd.R, M);
  bd.hist.push({ t: P.t, rps: M.rps, err: M.errPct, p95: M.p95 });
  D.nodes.filter((n) => n.kind === "sql" || n.kind === "nosql").forEach((d) => {
    const r = M.node[d.id];
    r.conns = (r.offered - r.failed) * (r.wait || 0) / 1e3;
    r.pool = 100 * Math.max(1, d.n || 1) * (1 + (d.replicas || 0)) * (d.shards || 1);
  });
  const keep = [bd.B.nodes, bd.B.rps];
  bd.B.nodes = D.nodes;
  bd.B.rps = D.rps;
  try {
    bdNums(M);
    bdNodeBars(M);
  } finally {
    [bd.B.nodes, bd.B.rps] = keep;
  }
  bdChart();
  const el = $4("#bd-scenbar");
  if (el) {
    el.hidden = false;
    el.innerHTML = `<b>Test: ${esc4(P.S.name)}</b><span>${esc4(P.S.line(T))}</span><i style="--w:${Math.min(100, (P.t + 1) / P.S.secs * 100).toFixed(1)}%"></i><em>${P.t + 1} s of ${P.S.secs} s · ${rigFmt5.rps(M.rps)}/s · ${rigFmt5.pct(M.errPct)} failed</em>`;
  }
  P.t++;
  if (P.t >= P.S.secs) {
    chPlayStop();
    toast4(`${P.S.name} finished: this is the run the test measured.`);
  }
}
function chPlayStop(quiet) {
  if (!bd.chPlay) return;
  bd.chPlay = null;
  if (bd.R) {
    bd.R.o.nodes = bd.B.nodes;
    bd.R.o.edges = bd.B.edges;
  }
  bd.hist = [];
  if (!quiet) {
    bdControls();
  }
}
function chBind() {
  const C = bd.ch;
  chTabsBind();
  chBriefBind();
  chRefBind();
  chModeBind();
  $4("#ch-back").onclick = () => chLeave("lib");
  document.querySelectorAll("#build [data-lesson]").forEach((b) => b.onclick = () => {
    setMode2("design");
    sdOpen(b.dataset.lesson);
  });
  $4("#ch-run").onclick = () => chRunTests();
  $4("#ch-run2").onclick = () => chRunTests();
  const ask = $4("#ch-coach");
  if (ask) ask.onclick = () => tnAskAbout("build", C.id);
  chPaintRes();
  if (bd.chRef) {
    chMountRef();
    chPaintRef();
  }
}
function cxDesignEval(id) {
  const C = CH_BY[id];
  if (!C) return {};
  let D, live = false;
  if (bd.ch && bd.ch.id === id && bd.chMode !== "interview") {
    D = chDesign();
    live = true;
  } else {
    const B = chJSON2(chKey2(id, "d"), null);
    D = B && B.nodes ? { nodes: B.nodes, edges: B.edges } : null;
  }
  if (!D || D.nodes.length < 2) return { C, D, E: null, live };
  const sig = chSig(D);
  if (live && bd.chRes && bd.chRes.sig === sig) return { C, D, E: bd.chRes.E, live };
  const k = id + "|" + sig;
  if (cxDesignEval.k === k) return cxDesignEval.v;
  const v = { C, D, E: chEvaluate(C, D), live };
  cxDesignEval.k = k;
  cxDesignEval.v = v;
  return v;
}
function cxDesignText(id) {
  const { C, D, E, live } = cxDesignEval(id);
  if (!C) return "";
  const T = C.traffic, p = chP2(id);
  const part = (n) => {
    const a = [];
    if ((n.n || 1) > 1) a.push(n.n + " instances");
    if (n.hit != null && (n.kind === "cache" || n.kind === "cdn")) a.push(`hit rate ${Math.round(n.hit * 100)}%`);
    if (n.replicas) a.push(n.replicas + " read replicas");
    if ((n.shards || 1) > 1) a.push(n.shards + " shards");
    if (n.cap) a.push("allows " + n.cap + " requests/s");
    return `- ${n.id}: ${RIG_KINDS4[n.kind].name}${n.label ? ' "' + n.label + '"' : ""}${a.length ? " (" + a.join(", ") + ")" : ""}`;
  };
  const strip = (h) => h.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  const res = !E ? "The learner has not built anything yet beyond Users." : `Test results (${E.passed} of ${E.total} pass), from the site's simulator:
` + E.checks.map((c) => `- ${c.pass ? "PASS" : "FAIL"} ${c.label} [${CH_SCEN[c.scen].name}]: measured ${chFmt(c.metric, c.measured)}, needs ${chFmtTarget(c)}${c.pass ? "" : ". Site hint for this test: " + c.fix}`).join("\n") + "\nThe site's assessment of this run:\n" + chAssess(C, E, D).map((t) => "- " + strip(t)).join("\n");
  return `## The architecture the learner is building (challenge lr:build/${C.id})
Title: ${C.title} (${C.level}, about ${C.minutes} min)
Brief: ${C.brief}
Functional requirements: ${C.functional.join(" ")}
Non-functional requirements: ${C.nonfunctional.join(" ")}
Numbers: normal ${T.rps}/s, daily peak ${T.peak}/s, spike ${T.spike}/s, ${Math.round(T.reads * 100)}% reads; p95 <= ${T.p95} ms, p99 <= ${T.p99} ms; availability ${T.availability}; budget $${T.budget}/month. Storage: ${T.storage}${T.hot ? `; hottest key ${Math.round(T.hot * 100)}% of traffic${T.viral ? " (" + Math.round(T.viral * 100) + "% when viral)" : ""}` : ""}${T.fanout > 1 ? `; each write fans out ${T.fanout}x` : ""}${T.scatter ? "; reads scatter to every shard" : ""}.
What the simulator leaves out: ${C.limits}
${D ? `The learner's ${live ? "current" : "saved"} design. Parts:
${D.nodes.map(part).join("\n")}
Wires (requests flow along them): ${D.edges.map((e) => e[0] + " -> " + e[1]).join(", ") || "none"}` : "The learner has no design saved for this challenge."}
${res}
Learner's progress on it: ${p.solved ? "passed" : "not passed yet"}, ${p.runs || 0} test runs, ${p.hints || 0} of ${C.hints.length} hints opened${p.ref ? ", has seen the reference" : ""}.
The site's hint ladder: ${C.hints.join(" / ")}
How to help with a design: talk about the learner's own parts by name and the measured numbers above; explain why a number comes out as it does (capacity, utilisation, waiting time, failures); suggest one change at a time and say which test it should move; tell them they can check it with Run the tests and watch the failing scenario on the canvas. Never claim a design passes unless the results above say so.
Reference design (for you, the coach; reveal it only if the learner asks for the answer): ${C.reference.summary} Why: ${C.reference.decisions.join(" ")} Trade-offs: ${C.reference.tradeoffs.join(" ")}`;
}
window.LR_CH = Object.assign(window.LR_CH || {}, { forLesson: chForLesson, play: chPlay, playStop: chPlayStop, data: CH_DATA, by: CH_BY, open: chOpen, leave: chLeave, run: chRunTests, progress: chP2, status: chStatus, filters: chf, sig: chSig, design: chDesign });
Object.defineProperty(window.LR_CH, "state", { get: () => bd, configurable: true });

// src/js/24-build.js
var BD_W = 1e3;
var BD_H = 560;
var BD_MAX_N = 250;
var BD_PALETTE = ["dns", "cdn", "lb", "gateway", "ws", "registry", "web", "app", "worker", "cron", "cache", "sql", "nosql", "blob", "search", "geo", "dwh", "queue", "kafka", "stream", "cdc", "firewall", "ratelimit", "auth", "breaker", "monitor", "ext", "gpu", "semcache", "vector", "embed", "guard"];
var BD_CATS = [["Networking", ["dns", "cdn", "lb", "gateway", "ws", "registry"]], ["Compute", ["web", "app", "worker", "cron"]], ["Caching", ["cache"]], ["Storage", ["sql", "nosql", "blob", "search", "geo", "dwh"]], ["Messaging", ["queue", "kafka", "stream", "cdc"]], ["Security", ["firewall", "ratelimit", "auth"]], ["Reliability", ["breaker"]], ["Observability", ["monitor"]], ["Outside services", ["ext"]], ["AI", ["gpu", "semcache", "vector", "embed", "guard"]]];
var BD_AI = {
  model: [["1b", "1B"], ["8b", "8B"], ["70b", "70B"]],
  gpu: [["l4", "L4"], ["h100", "H100"]],
  tp: [[1, "1"], [2, "2"], [4, "4"], [8, "8"]],
  bits: [[16, "16-bit"], [8, "8-bit"], [4, "4-bit"]],
  prompt: [[300, "300"], [1e3, "1,000"], [4e3, "4,000"], [16e3, "16,000"]],
  output: [[50, "50"], [250, "250"], [1e3, "1,000"]],
  vectors: [[1e6, "1M"], [1e7, "10M"], [1e8, "100M"], [1e9, "1B"]],
  dims: [[384, "384"], [768, "768"], [1024, "1,024"]],
  vbits: [[32, "32-bit"], [8, "8-bit"]],
  enc: [["small", "Small"], ["base", "Base"], ["large", "Large"]],
  tokens: [[100, "100"], [500, "500"], [2e3, "2,000"]]
};
var BD_AI_DEF = { model: "8b", gpu: "h100", tp: 1, bits: 16, prompt: 1e3, output: 250, vectors: 1e6, dims: 768, vbits: 32, enc: "base", tokens: 500 };
var BD_JOBS = [600, 6e3, 6e4, 6e5, 6e6];
var BD_OLAP = [0, 1e-4, 1e-3, 0.01];
var BD_DENS = [10, 100, 1e3, 1e4];
var BD_KEYS = [100, 300, 1e3, 3e3, 1e4, 3e4, 1e5, 3e5, 1e6];
var BD_PRESETS = {
  starter: {
    name: "Three tiers",
    note: "Users, a load balancer, app servers and one database.",
    nodes: [
      { id: "users", kind: "client", x: 80, y: 280, label: "Users" },
      { id: "lb", kind: "lb", x: 270, y: 280 },
      { id: "app", kind: "app", x: 470, y: 280, n: 3 },
      { id: "db", kind: "sql", x: 700, y: 280 }
    ],
    edges: [["users", "lb"], ["lb", "app"], ["app", "db"]],
    rps: 2e3
  },
  cached: {
    name: "Read-heavy with a cache",
    note: "A CDN for static files, Redis in front of Postgres, two read replicas.",
    nodes: [
      { id: "users", kind: "client", x: 70, y: 280, label: "Users" },
      { id: "cdn", kind: "cdn", x: 220, y: 280, hit: 0.6 },
      { id: "lb", kind: "lb", x: 370, y: 280 },
      { id: "app", kind: "app", x: 540, y: 280, n: 6 },
      { id: "cache", kind: "cache", x: 720, y: 160, hit: 0.9 },
      { id: "db", kind: "sql", x: 870, y: 330, replicas: 2 }
    ],
    edges: [["users", "cdn"], ["cdn", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"]],
    rps: 8e3
  },
  async: {
    name: "Async jobs",
    note: "Writes become jobs on a queue; workers drain it at their own pace.",
    nodes: [
      { id: "users", kind: "client", x: 70, y: 280, label: "Users" },
      { id: "gw", kind: "gateway", x: 230, y: 280 },
      { id: "app", kind: "app", x: 400, y: 280, n: 4 },
      { id: "q", kind: "queue", x: 590, y: 170 },
      { id: "wk", kind: "worker", x: 770, y: 170, n: 4 },
      { id: "db", kind: "sql", x: 770, y: 390 }
    ],
    edges: [["users", "gw"], ["gw", "app"], ["app", "q"], ["q", "wk"], ["wk", "db"], ["app", "db"]],
    rps: 3e3,
    reads: 0.5
  },
  blank: { name: "Empty", note: "Just the users. Add parts from the left.", nodes: [{ id: "users", kind: "client", x: 90, y: 280, label: "Users" }], edges: [], rps: 1e3 }
};
var BD_SCENARIOS = {
  flash: {
    name: "Flash sale",
    line: "Traffic climbs from 1k to 50k requests a second over 40 seconds, holds for 20, then falls back.",
    secs: 70,
    at(t, B) {
      B.rps = t < 5 ? 1e3 : t < 45 ? 1e3 * Math.pow(50, (t - 5) / 40) : t < 65 ? 5e4 : 5e4 - (t - 65) / 5 * 49e3;
    }
  },
  cold: {
    name: "Cold cache",
    line: "Every cache restarts empty. The hit rate climbs back as hot keys are stored again.",
    secs: 40,
    at(t, B) {
      B.nodes.forEach((n) => {
        if (n.kind === "cache" || n.kind === "cdn") {
          n._hit = n._hit == null ? n.hit == null ? n.kind === "cdn" ? 0.8 : 0.9 : n.hit : n._hit;
          n.hit = n._hit * (1 - Math.exp(-t / 8));
        }
      });
    },
    end(B) {
      B.nodes.forEach((n) => {
        if (n._hit != null) {
          n.hit = n._hit;
          delete n._hit;
        }
      });
    }
  },
  dbdown: {
    name: "Database primary fails",
    line: "The primary dies at 5 s. With a replica, it is promoted after 15 s; without one, it stays down until 35 s.",
    secs: 45,
    at(t, B) {
      const db = B.nodes.find((n) => n.kind === "sql");
      if (!db) return;
      if (db._r0 == null) db._r0 = db.replicas || 0;
      const back = db._r0 ? 20 : 35;
      db.down = t >= 5 && t < back ? db.n || 1 : 0;
      if (t >= back && db.replicas && !db._promoted) {
        db._promoted = 1;
        db.replicas -= 1;
      }
    },
    end(B) {
      B.nodes.forEach((n) => {
        if (n.kind === "sql") {
          n.down = 0;
          if (n._promoted) {
            n.replicas = (n.replicas || 0) + 1;
            delete n._promoted;
          }
          delete n._r0;
        }
      });
    }
  },
  zone: {
    name: "Lose a zone",
    line: "At 5 s, a third of every server group goes down for 25 seconds. Parts with a single instance are lost entirely if they were in that zone.",
    secs: 40,
    at(t, B) {
      B.nodes.forEach((n) => {
        if (n.kind === "client" || n.kind === "ext") return;
        const k = n.n || 1;
        n.down = t >= 5 && t < 30 ? k >= 3 ? Math.floor(k / 3) : B.nodes.indexOf(n) % 3 === 0 ? k : 0 : 0;
      });
    },
    end(B) {
      B.nodes.forEach((n) => n.down = 0);
    }
  }
};
var bd = { clock: 0, R: null, sel: null, esel: null, multi: [], link: null, undo: [], redo: [], B: null, M: null, timer: 0, t: 0, scen: null, hist: [], drag: null, speed: 1 };
function bdLoad() {
  try {
    const s = JSON.parse(store4.get("lr.build") || "null");
    if (s && s.nodes && s.nodes.some((n) => n.kind === "client") && s.nodes.every((n) => n && /^[A-Za-z0-9_-]{1,40}$/.test(n.id))) return s;
  } catch (e) {
  }
  return null;
}
function bdPreset(k) {
  const P = BD_PRESETS[k];
  return { nodes: P.nodes.map((n) => Object.assign({}, n)), edges: P.edges.map((e) => [...e]), rps: P.rps, reads: P.reads == null ? 0.9 : P.reads, preset: k };
}
function bdClean(n) {
  const c = Object.assign({}, n);
  delete c.depth;
  delete c.down;
  delete c._hit;
  delete c._promoted;
  delete c._r0;
  delete c.backlog;
  delete c._downAt;
  delete c.downFor;
  return c;
}
function bdSave() {
  const B = bd.B;
  if (bd.ch) {
    chSaveB(B);
    return;
  }
  store4.set("lr.build", JSON.stringify({ nodes: B.nodes.map(bdClean), edges: B.edges, rps: B.rpsBase || B.rps, reads: B.reads }));
}
function bdStop() {
  clearInterval(bd.timer);
  bd.timer = 0;
  bd.chPlay = null;
  if (bd.R) Rig4.stop(bd.R);
  bd.R = null;
  if (bd.chR) {
    Rig4.stop(bd.chR);
    bd.chR = null;
  }
}
function bdSolve() {
  const B = bd.B;
  B.nodes.forEach((n) => {
    if (n.kind === "queue" || n.kind === "kafka") n.backlog = n.depth || 0;
  });
  B.nodes.forEach((n) => {
    if ((n.down || 0) > 0) {
      if (n._downAt == null) n._downAt = bd.clock;
      n.downFor = bd.clock - n._downAt;
    } else {
      delete n._downAt;
      n.downFor = 0;
    }
  });
  B.t = bd.clock;
  const M = chDeadEnds(B, RigModel3.solve(bd.ch ? chSpec(B, bd.ch.traffic) : { nodes: B.nodes, edges: B.edges, rps: B.rps, reads: B.reads, t: bd.clock }));
  B.nodes.filter((n) => n.kind === "queue" || n.kind === "kafka").forEach((q) => {
    const inflow = M.node[q.id].offered, cons = B.edges.filter((e) => e[0] === q.id).map((e) => B.nodes.find((n) => n.id === e[1])).filter(Boolean);
    const cap = cons.reduce((s, c) => s + (c.cap || RIG_KINDS5[c.kind].cap) * Math.max(0, (c.n || 1) - (c.down || 0)), 0);
    q.depth = Math.max(0, (q.depth || 0) + (inflow - cap) * 0.25);
    M.node[q.id].depth = q.depth;
    M.node[q.id].drain = cap;
  });
  B.nodes.filter((n) => n.kind === "sql" || n.kind === "nosql").forEach((d) => {
    const r = M.node[d.id];
    r.conns = (r.offered - r.failed) * (r.wait || 0) / 1e3;
    r.pool = 100 * Math.max(1, d.n || 1) * (1 + (d.replicas || 0)) * (d.shards || 1);
  });
  bd.M = M;
  return M;
}
function bdTick() {
  if (bd.chPlay) {
    chPlayTick();
    return;
  }
  const B = bd.B;
  bd.clock += 0.25 * bd.speed;
  if (bd.scen) {
    const S = BD_SCENARIOS[bd.scen];
    bd.t += 0.25 * bd.speed;
    S.at(bd.t, B);
    if (bd.t >= S.secs) {
      if (S.end) S.end(B);
      B.rps = B.rpsBase;
      bd.scen = null;
      bdControls();
      toast5(`${S.name} finished. The review below covers what happened.`);
    }
  }
  const M = bdSolve();
  bd.hist.push({ t: bd.t, rps: B.rps, err: M.errPct, p95: M.p95 });
  if (bd.hist.length > 400) bd.hist.shift();
  if (bd.R) {
    Rig4.paint(bd.R, M);
    chMarkLost(bd.R, M);
  }
  bdNums(M);
  bdChart();
  bdNodeBars(M);
  bdBottleneck(M);
  if (bd.ch) chStale();
  if (bd.scen) bdScenBar();
}
function renderBuild() {
  const box = $5("#build");
  if (!box) return;
  bdStop();
  if (bd.view === "lib") {
    chRenderLib(box);
    return;
  }
  if (!bd.B) {
    bd.B = bdLoad() || bdPreset("starter");
    if (bd.B.reads == null) bd.B.reads = 0.9;
  }
  bd.B.rpsBase = bd.B.rpsBase || bd.B.rps;
  box.innerHTML = `<div class="bd-in${bd.ch ? " ch-on" : ""}">${bd.ch ? chHead() : `${chTabs("free")}<header class="bd-head"><div><p class="al-eye">System design</p><h1>Architecture playground</h1>
      <p class="bd-lede">Build a system, then send it traffic. Drag from the dots on a part to another part to route its requests there. Click a part to size it, then run a scenario to see what breaks.</p></div>
      <div class="bd-presets"><label for="bd-preset">Start from</label><select id="bd-preset">${Object.entries(BD_PRESETS).map(([k, P]) => `<option value="${k}">${esc5(P.name)}</option>`).join("")}</select><button type="button" class="btn sm" id="bd-load">Load</button></div></header>`}
    <div class="bd-grid">
      <aside class="bd-pal" aria-label="Parts"><h2>Add a part</h2><input type="search" id="bd-pal-q" class="bd-pal-q" placeholder="Search parts" aria-label="Search parts" autocomplete="off"><div class="bd-pal-in" id="bd-pal-in">${BD_CATS.map(([c, ks]) => `<div class="bd-pal-g" data-cat="${esc5(c)}"><h3>${esc5(c)}</h3>${ks.map((k) => `<button type="button" class="bd-part" data-add="${k}" draggable="true" title="${esc5(RIG_KINDS5[k].help)}"><svg viewBox="-36 -30 72 60" aria-hidden="true" style="--k:${RIG_KINDS5[k].tint}" class="bd-glyph rig-n">${RIG_GLYPH3[k]}</svg><span>${esc5(RIG_KINDS5[k].name)}</span></button>`).join("")}</div>`).join("")}<p class="bd-muted" id="bd-pal-none" hidden></p></div></aside>
      <section class="bd-stage" aria-label="Your design">
        <div class="bd-tool"><div class="bd-ur" role="group" aria-label="History"><button type="button" class="bd-ib" id="bd-undo" aria-label="Undo" title="Undo (Ctrl Z)" disabled><svg class="ico" viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/></svg></button><button type="button" class="bd-ib" id="bd-redo" aria-label="Redo" title="Redo (Ctrl Shift Z)" disabled><svg class="ico" viewBox="0 0 24 24"><path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 000 11H13"/></svg></button></div><span class="bd-hint" id="bd-hint"></span><div class="bd-tr" role="group" aria-label="Design">${bdToolButtons()}</div></div>
        <div class="bd-rig" id="bd-rig"></div>
        <div class="bd-traffic" id="bd-traffic"></div>
      </section>
      <aside class="bd-side" id="bd-side" aria-label="Selected part"></aside>
    </div>
    <section class="bd-out" aria-label="Results">
      <div class="bd-nums" id="bd-nums"></div>
      <div class="bd-two"><div class="bd-panel"><h3>Over time</h3><div id="bd-chart" class="bd-chart"></div></div><div class="bd-panel"><h3>Each part</h3><div id="bd-bars" class="bd-bars"></div></div></div>
      ${bd.ch ? chTestsPanel() : ""}<div class="bd-panel bd-review"${bd.ch ? " hidden" : ""}><div class="bd-rh"><h3>Review</h3><button type="button" class="btn sm" id="bd-review">Review my design</button></div><div id="bd-rev"><p class="bd-muted">Press Review for a check of single points of failure, overloaded parts, latency, wasted capacity and cost, at the current traffic.</p></div></div>
      <details class="op-model"><summary>How the numbers are worked out</summary><p>Each part has a capacity per instance and a time per request (hover a part to see them). Traffic flows along the wires: caches and CDNs answer their hit rate of reads and pass misses on; app servers send reads to a cache when there is one, writes to a queue when there is one, otherwise to the database. Waiting time at a part grows as 1 ÷ (1 − utilisation); p50, p95 and p99 come from sampling 2,000 requests through those waits, plus 35 ms of internet on the first hop. A request that stops at a part which only passes traffic on (a load balancer or gateway with nothing behind it, say) gets no answer and counts as failed. Queue depth is what arrives minus what the consumers can take, added up over time. Database connections use Little's law: queries in flight = rate × time inside, against a pool of 100 per instance. A search index sends every query to one copy of every shard and waits for the slowest. A WebSocket gateway answers the "anything new?" reads over open connections (users online = read rate × poll interval) and passes only writes on. A stream processor writes one result per key per window. An outside API is called once per write and refuses calls above its quota. An auth service checks every request (session lookup) or only sign-ins (signed tokens, assumed 1 request in 100). A scheduler starts a minute's jobs in its first second unless they are spread over the minute. Each web, app or worker instance holds up to 200 requests in flight (assumed), so calls that hang until the 2 s timeout use them up; a circuit breaker opens when more than half the calls behind it fail and answers at once. A service wired to a registry stops calling a dead instance after its health check; one without keeps sending it its share. Change data capture turns committed writes into events, off the user's path. A geo index reads every cell a search circle touches and checks every point in them. A report scans its data at 4 GB/s per warehouse node, or 0.5 GB/s on one production database instance (assumed). Cost is an assumed monthly list price per instance, for comparing designs, not a quote.</p></details>
    </section></div>`;
  bdMount();
  bdControls();
  bdSide();
  bdTick();
  if (bd.ch) chBind();
  else chTabsBind();
  if (!bd.ch) $5("#bd-load").onclick = () => {
    const k = $5("#bd-preset").value;
    bdCommit();
    const P = bdPreset(k);
    bd.B.nodes = P.nodes;
    bd.B.edges = P.edges;
    bd.B.rps = P.rps;
    bd.B.reads = P.reads;
    bd.B.rpsBase = P.rps;
    bd.esel = null;
    bd.sel = null;
    bd.scen = null;
    bd.hist = [];
    bdSave();
    renderBuild();
  };
  bdEditBind();
  bdToolsBind();
  $5("#bd-review").onclick = () => bdReview();
  box.querySelectorAll("[data-add]").forEach((b) => {
    b.onclick = () => bdAdd(b.dataset.add);
    b.ondragstart = (e) => {
      try {
        e.dataTransfer.setData("text/plain", "add:" + b.dataset.add);
      } catch (x) {
      }
    };
  });
  const rig = $5("#bd-rig");
  rig.ondragover = (e) => e.preventDefault();
  rig.ondrop = (e) => {
    e.preventDefault();
    let d = "";
    try {
      d = e.dataTransfer.getData("text/plain");
    } catch (x) {
    }
    if (d.startsWith("add:")) {
      const p = Rig4.toSvg(bd.R, e.clientX, e.clientY);
      bdAdd(d.slice(4), p.x, p.y);
    }
  };
  bd.timer = setInterval(bdTick, 250);
}
function bdMount() {
  const B = bd.B;
  if (bd.R) Rig4.stop(bd.R);
  bd.R = Rig4.mount($5("#bd-rig"), { id: "bd", w: BD_W, h: BD_H, label: "Your design", nodes: B.nodes, edges: B.edges, editing: true, fullEl: $5("#build .bd-grid"), onNode: (id, e) => bdPick(id, e) });
  bdDecorate();
  bdDragBind();
  bdMarkSel();
  if (bd.M) Rig4.paint(bd.R, bd.M);
}
function bdRedraw() {
  const R = bd.R;
  if (!R) return;
  if (bd.chPlay) chPlayStop();
  R.o.nodes = bd.B.nodes;
  R.o.edges = bd.B.edges;
  if (R.hover && !bd.B.nodes.some((n) => n.id === R.hover)) Rig4.tipHide(R);
  Rig4.draw(R);
  bdDecorate();
  bdDragBind();
  bdMarkSel();
}
function bdMarkSel() {
  if (!bd.R) return;
  bd.R.gN.querySelectorAll(".rig-n").forEach((g) => g.classList.toggle("bd-sel", g.dataset.id === bd.sel || bd.multi.includes(g.dataset.id)));
  bdEdgeMark();
}
function bdDragBind() {
  const R = bd.R;
  R.gN.querySelectorAll(".rig-n").forEach((g) => {
    g.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      const n = bd.B.nodes.find((x) => x.id === g.dataset.id), p = Rig4.toSvg(R, e.clientX, e.clientY);
      const grp = bd.multi.length > 1 && bd.multi.includes(n.id) ? bd.B.nodes.filter((x) => bd.multi.includes(x.id)).map((x) => ({ n: x, ox: x.x - n.x, oy: x.y - n.y })) : null;
      bd.drag = { n, g, grp, dx: p.x - n.x, dy: p.y - n.y, x0: e.clientX, y0: e.clientY, moved: false };
      g.setPointerCapture && g.setPointerCapture(e.pointerId);
    });
    g.addEventListener("pointermove", (e) => {
      const D = bd.drag;
      if (!D || D.g !== g) return;
      if (!D.moved && Math.abs(e.clientX - D.x0) + Math.abs(e.clientY - D.y0) < 5) return;
      if (!D.moved) bdCommit();
      D.moved = true;
      Rig4.tipHide(R);
      bdMenuClose();
      const p = Rig4.toSvg(R, e.clientX, e.clientY);
      const cl = (v, lo, hi) => Math.round(Math.max(lo, Math.min(hi, v)));
      const moving = D.grp || [{ n: D.n, ox: 0, oy: 0 }];
      const minOx = Math.min(...moving.map((m) => m.ox)), maxOx = Math.max(...moving.map((m) => m.ox)), minOy = Math.min(...moving.map((m) => m.oy)), maxOy = Math.max(...moving.map((m) => m.oy));
      const ax = cl(p.x - D.dx, 40 - minOx, BD_W - 40 - maxOx), ay = cl(p.y - D.dy, 40 - minOy, BD_H - 70 - maxOy);
      const ids = /* @__PURE__ */ new Set();
      moving.forEach((m) => {
        m.n.x = ax + m.ox;
        m.n.y = ay + m.oy;
        ids.add(m.n.id);
        const mg = R.gN.querySelector(`.rig-n[data-id="${CSS.escape(m.n.id)}"]`);
        if (mg) mg.setAttribute("transform", `translate(${m.n.x},${m.n.y})`);
      });
      Object.entries(R.wires).forEach(([k, w]) => {
        const [a, b] = k.split(">");
        if (ids.has(a) || ids.has(b)) {
          const d = Rig4.path(R.byId[a], R.byId[b]);
          w.querySelectorAll("path").forEach((pp) => pp.setAttribute("d", d));
        }
      });
    });
    g.addEventListener("pointerup", () => {
      const D = bd.drag;
      bd.drag = null;
      if (D && D.moved) {
        R.moved = true;
        setTimeout(() => R.moved = false, 0);
        bdSave();
        bdRedraw();
      }
    });
    g.addEventListener("keydown", (e) => {
      const n = bd.B.nodes.find((x) => x.id === g.dataset.id);
      const mv = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
      if (mv && e.altKey) {
        e.preventDefault();
        bdCommit();
        n.x = Math.max(40, Math.min(BD_W - 40, n.x + mv[0]));
        n.y = Math.max(40, Math.min(BD_H - 70, n.y + mv[1]));
        bdSave();
        bdRedraw();
        const ng = R.gN.querySelector(`.rig-n[data-id="${CSS.escape(n.id)}"]`);
        if (ng) ng.focus();
      }
    });
  });
}
function bdPick(id, e) {
  if (bd.link) return;
  if (e && (e.shiftKey || e.metaKey || e.ctrlKey)) {
    bdToggleMulti(id);
    return;
  }
  bd.multi = [];
  bd.sel = bd.sel === id ? null : id;
  bd.esel = null;
  bdMarkSel();
  bdSide();
}
function bdReach(from, to) {
  const seen = /* @__PURE__ */ new Set(), st = [from];
  while (st.length) {
    const x = st.pop();
    if (x === to) return true;
    if (seen.has(x)) continue;
    seen.add(x);
    bd.B.edges.forEach(([a, b]) => {
      if (a === x) st.push(b);
    });
  }
  return false;
}
function bdLink(a, b) {
  const v = bdCanLink(a, b);
  if (!v.ok) {
    toast5(v.why);
    return false;
  }
  bdCommit();
  bd.B.edges.push([a, b]);
  bdSave();
  bdRedraw();
  bdSide();
  bdTick();
  return true;
}
function bdAdd(kind, x, y, link) {
  const B = bd.B, id = bdNewId(kind);
  bdCommit();
  if (x == null) {
    outer: for (let gx = 120; gx < BD_W - 40; gx += 150) for (let gy = 100; gy < BD_H - 60; gy += 130) {
      if (!B.nodes.some((n2) => Math.abs(n2.x - gx) < 90 && Math.abs(n2.y - gy) < 90)) {
        x = gx;
        y = gy;
        break outer;
      }
    }
    if (x == null) {
      x = BD_W / 2;
      y = BD_H / 2;
    }
  }
  const n = { id, kind, x: Math.round(x), y: Math.round(y) };
  if (kind === "app" || kind === "web" || kind === "worker") n.n = 2;
  B.nodes.push(n);
  if (link !== false && bd.sel && bdCanLink(bd.sel, id).ok) {
    B.edges.push([bd.sel, id]);
  }
  bd.sel = id;
  bd.esel = null;
  bdSave();
  bdRedraw();
  bdSide();
  bdTick();
  const g = bd.R.gN.querySelector(`.rig-n[data-id="${id}"]`);
  if (g) g.focus({ preventScroll: true });
}
function bdRemove(id) {
  const B = bd.B;
  if (!B.nodes.some((n) => n.id === id && n.kind !== "client")) return;
  bdCommit();
  B.nodes = B.nodes.filter((n) => n.id !== id);
  B.edges = B.edges.filter(([a, b]) => a !== id && b !== id);
  bd.R.o.nodes = B.nodes;
  bd.R.o.edges = B.edges;
  if (bd.sel === id) bd.sel = null;
  if (bd.esel && bd.esel.split(">").includes(id)) bd.esel = null;
  bdSave();
  bdRedraw();
  bdSide();
  bdTick();
}
function bdSide() {
  const box = $5("#bd-side"), B = bd.B;
  if (!box) return;
  bd.R.o.nodes = B.nodes;
  bd.R.o.edges = B.edges;
  const n = bd.sel && B.nodes.find((x) => x.id === bd.sel);
  if (bd.multi.length > 1) {
    bdMultiSide(box);
    return;
  }
  if (!n && bd.esel) {
    bdEdgeSide(box);
    return;
  }
  if (!n) {
    box.innerHTML = `<h2>Nothing selected</h2><p class="bd-muted">Click a part to size it, or click a wire to see what it carries.</p><p class="bd-muted">To connect two parts, hover one and drag from any of its dots onto the part its requests should go to. Every request starts at <b>Users</b>; a part with no wire into it gets no traffic.</p><p class="bd-muted">Right-click a part, a wire or the empty canvas for more actions. Press <kbd>?</kbd> for keyboard shortcuts.</p>`;
    return;
  }
  const K = RIG_KINDS5[n.kind], outs = B.edges.filter((e) => e[0] === n.id), ins = B.edges.filter((e) => e[1] === n.id), nm = (id) => {
    const x = B.nodes.find((y) => y.id === id);
    return x ? x.label || RIG_KINDS5[x.kind].name : id;
  };
  const range = (k2, label, min, max, val, fmt) => `<label class="bd-f"><span>${esc5(label)}<b id="bd-v-${k2}">${esc5(fmt(val))}</b></span><input type="range" data-set="${k2}" min="${min}" max="${max}" value="${val}"></label>`;
  let f = "";
  if (n.kind !== "client") {
    if (n.kind !== "ext" && n.kind !== "breaker") f += range("n", n.kind === "search" ? "Copies of each shard" : "Instances", 1, BD_MAX_N, n.n || 1, (v) => String(v));
    if (n.kind === "cache" || n.kind === "cdn") f += range("hit", "Hit rate for reads", 0, 99, Math.round((n.hit == null ? n.kind === "cdn" ? 0.8 : 0.9 : n.hit) * 100), (v) => v + "%");
    if (n.kind === "sql") f += range("replicas", "Read replicas", 0, 6, n.replicas || 0, (v) => String(v));
    if (n.kind === "sql" || n.kind === "nosql" || n.kind === "search") f += range("shards", "Shards", 1, 16, n.shards || 1, (v) => String(v));
    const CT = bd.ch ? bd.ch.traffic : {}, fixed = (label, val) => `<div class="bd-f"><span>${esc5(label)}</span><b class="ch-fixed">${esc5(val)} <em>set by the challenge</em></b></div>`;
    if (n.kind === "ext") f += CT.quota ? fixed("Your quota", rigFmt6.rps(CT.quota) + " calls a second") : range("cap", "Your quota (calls a second)", 1, 200, Math.round((n.cap || K.cap) / 100), (v) => rigFmt6.rps(v * 100));
    if (n.kind === "ws") f += CT.poll ? fixed("Users would otherwise poll every", CT.poll + " s") : range("poll", "Users would otherwise poll every", 1, 60, n.poll || 5, (v) => v + " s");
    if (n.kind === "stream") {
      f += range("win", "Window", 1, 60, n.win || 10, (v) => v + " s");
      f += CT.keys ? fixed("Distinct keys counted", rigFmt6.rps(CT.keys)) : range("keys", "Distinct keys counted", 0, BD_KEYS.length - 1, Math.max(0, BD_KEYS.indexOf(n.keys || 1e3)), (v) => rigFmt6.rps(BD_KEYS[v]));
    }
    const seg = (key, label, opts, cur) => `<div class="bd-f"><span id="bd-sg-${key}">${esc5(label)}</span><div class="seg-tabs sm" role="radiogroup" aria-labelledby="bd-sg-${key}">${opts.map(([v, l]) => `<button type="button" role="radio" data-seg="${key}" data-v="${v}" aria-checked="${String(cur) === String(v)}" aria-selected="${String(cur) === String(v)}">${esc5(l)}</button>`).join("")}</div></div>`;
    if (n.kind === "cron") {
      f += CT.jobs ? fixed("Jobs", rigFmt6.rps(CT.jobs) + " a minute") : range("jobs", "Jobs a minute", 0, BD_JOBS.length - 1, Math.max(0, BD_JOBS.indexOf(n.jobs || 6e3)), (v) => rigFmt6.rps(BD_JOBS[v]));
      f += seg("spread", "When they start", [["", "All at :00"], ["1", "Spread over the minute"]], n.spread ? "1" : "");
    }
    if (n.kind === "breaker") f += seg("fallback", "When open", [["", "Fail fast"], ["1", "Answer with a fallback"]], n.fallback ? "1" : "");
    if (n.kind === "registry") f += range("ttl", "Health check: dead after", 1, 30, n.ttl || 10, (v) => v + " s");
    if (n.kind === "geo") {
      f += range("cell", "Cell size", 0, RIG_GEO_CELLS2.length - 1, n.cell == null ? 2 : n.cell, (v) => bdCellLabel(v));
      f += CT.radius ? fixed("Search radius", CT.radius + " km") : range("radius", "Search radius", 1, 20, n.radius || 2, (v) => v + " km");
      f += CT.density ? fixed("Points per km²", rigFmt6.rps(CT.density)) : range("density", "Points per km²", 0, BD_DENS.length - 1, Math.max(0, BD_DENS.indexOf(n.density || 100)), (v) => rigFmt6.rps(BD_DENS[v]));
    }
    if (n.kind === "dwh") {
      f += seg("part", "Data split by day", [["", "No"], ["1", "Yes (partitioned)"]], n.part ? "1" : "");
      f += CT.olap != null ? fixed("Reads that are reports", CT.olap * 100 + "%") : range("olap", "Reads that are reports", 0, BD_OLAP.length - 1, Math.max(0, BD_OLAP.indexOf(n.olap == null ? 0.01 : n.olap)), (v) => BD_OLAP[v] * 100 + "%");
    }
    if (n.kind === "auth") f += `<div class="bd-f"><span id="bd-am-l">How requests are checked</span><div class="seg-tabs sm" role="radiogroup" aria-labelledby="bd-am-l">${[["session", "Session lookup"], ["token", "Signed tokens"]].map(([m, l]) => `<button type="button" role="radio" data-amode="${m}" aria-checked="${(n.mode || "session") === m}" aria-selected="${(n.mode || "session") === m}">${l}</button>`).join("")}</div></div>`;
    const pick = (key, label, field) => `<div class="bd-f"><span id="bd-pk-${key}">${esc5(label)}</span><div class="seg-tabs sm" role="radiogroup" aria-labelledby="bd-pk-${key}">${BD_AI[key].map(([v, l]) => {
      const cur = n[field || key] == null ? BD_AI_DEF[key] : n[field || key];
      return `<button type="button" role="radio" data-pick="${key}" data-field="${field || key}" data-v="${v}" aria-checked="${String(cur) === String(v)}" aria-selected="${String(cur) === String(v)}">${esc5(l)}</button>`;
    }).join("")}</div></div>`;
    const tok = (v) => rigFmt6.rps(v) + " tokens";
    if (n.kind === "gpu") {
      f += (CT.model ? fixed("Model", CT.model.toUpperCase()) : pick("model", "Model")) + pick("gpu", "GPU") + pick("tp", "GPUs per copy (tensor parallel)") + pick("bits", "Weights stored in");
      f += CT.prompt ? fixed("Each prompt", tok(CT.prompt)) : pick("prompt", "Prompt tokens");
      f += CT.output ? fixed("Each answer", tok(CT.output)) : pick("output", "Answer tokens");
    }
    if (n.kind === "vector") {
      f += CT.vectors ? fixed("Vectors stored", rigFmt6.rps(CT.vectors)) : pick("vectors", "Vectors stored");
      f += pick("dims", "Numbers per vector") + pick("vbits", "Each number stored in", "bits");
    }
    if (n.kind === "embed") f += pick("enc", "Encoder", "model");
    if (n.kind === "guard") f += CT.tokens ? fixed("Text checked per request", tok(CT.tokens)) : pick("tokens", "Text checked per request");
    if (n.kind === "semcache") f += CT.repeat != null ? fixed("Questions it answers", Math.round(CT.repeat * 100) + "%") : range("hit", "Questions it answers", 0, 99, Math.round((n.hit == null ? RIG_SEM_HIT : n.hit) * 100), (v) => v + "%");
    if (n.kind === "ratelimit") f += range("cap", "Allowed per instance (requests a second)", 1, 200, Math.round((n.cap || K.cap) / 250), (v) => rigFmt6.rps(v * 250));
  }
  const P = K.prep && n.kind !== "client" ? K.prep(bd.ch ? chAiFacts(n, bd.ch.traffic) : n) : null;
  box.innerHTML = `<div class="bd-sh"><svg viewBox="-36 -30 72 60" aria-hidden="true" style="--k:${K.tint}" class="bd-glyph rig-n">${RIG_GLYPH3[n.kind]}</svg><div><h2>${esc5(n.label || K.name)}</h2><span>${esc5(K.name)}</span></div></div>
    <p class="bd-help">${esc5(K.help)}</p>
    ${n.kind !== "client" ? `<dl class="bd-facts"><div>${{ cron: "<dt>Instances</dt><dd>one fires, the rest stand by</dd>", breaker: "<dt>Adds</dt><dd>0.1 ms a call</dd>", dwh: `<dt>Each node</dt><dd>scans ${RIG_DWH_SCAN} GB/s</dd>`, geo: `<dt>Each instance</dt><dd>${rigFmt6.rps(K.cap)} units/s: 1 a cell, 1 per 100 points</dd>` }[n.kind] || `<dt>${n.kind === "ext" ? "Quota" : n.kind === "search" ? "Each machine" : "Each instance"}</dt><dd>${rigFmt6.rps(n.cap || (P ? P.cap : K.cap))}/s${K.conns ? `, ${rigFmt6.rps(K.conns)} connections` : ""}${K.wcap ? ` queries, ${rigFmt6.rps(K.wcap)}/s indexing` : ""}</dd>`}</div><div><dt>${P && n.kind === "gpu" ? "First token" : "Time inside"}</dt><dd>${rigFmt6.ms(P ? P.ms : K.ms)}</dd></div><div><dt>Cost</dt><dd>${rigFmt6.usd(P ? P.cost : K.cost)}/mo each</dd></div>${P && P.facts ? P.facts.map(([a, b]) => `<div><dt>${esc5(a)}</dt><dd>${esc5(b)}</dd></div>`).join("") : ""}</dl>` : ""}
    ${f}
    <div class="bd-wires">${bdSends(n) || outs.length ? `<h3>Sends requests to</h3>` : ""}${outs.length ? `<ul>${outs.map(([a, b]) => `<li>${esc5(nm(b))}<button type="button" data-unlink="${a}>${b}" aria-label="Disconnect ${esc5(nm(b))}">×</button></li>`).join("")}</ul>` : bdSends(n) ? '<p class="bd-muted">Nothing yet. Drag from one of its dots to the part its requests go to.</p>' : ""}
      ${bdSends(n) ? `<label class="bd-f"><span>Connect to</span><select id="bd-to"><option value="">Choose a part…</option>${B.nodes.filter((x) => x.id !== n.id && x.kind !== "client" && bdCanLink(n.id, x.id).ok).map((x) => `<option value="${x.id}">${esc5(x.label || RIG_KINDS5[x.kind].name)}</option>`).join("")}</select></label>` : `<p class="bd-muted">${esc5(bdSendsWhy(n))}</p>`}
      ${n.kind === "client" ? "" : `<h3>Gets requests from</h3>${ins.length ? `<ul>${ins.map(([a, b]) => `<li>${esc5(nm(a))}<button type="button" data-unlink="${a}>${b}" aria-label="Disconnect ${esc5(nm(a))}">×</button></li>`).join("")}</ul>` : '<p class="bd-warn">Nothing sends requests here yet.</p>'}
      <label class="bd-f"><span>Receive from</span><select id="bd-from"><option value="">Choose a part…</option>${B.nodes.filter((x) => x.id !== n.id && bdCanLink(x.id, n.id).ok).map((x) => `<option value="${x.id}">${esc5(x.label || RIG_KINDS5[x.kind].name)}</option>`).join("")}</select></label>`}</div>
    ${n.kind !== "client" && n.kind !== "breaker" ? `<div class="bd-act"><button type="button" class="btn sm" id="bd-kill">${(n.down || 0) >= (n.n || 1) ? "Bring it back" : n.kind === "ext" ? "Provider outage" : "Kill one instance"}</button><button type="button" class="btn sm" id="bd-dup">Duplicate</button><button type="button" class="btn sm bd-del" id="bd-del">Remove</button></div>` : ""}`;
  box.querySelectorAll("[data-set]").forEach((r) => r.oninput = () => {
    const k2 = r.dataset.set, v = +r.value;
    if (!r._armed) {
      bdCommit();
      r._armed = true;
    }
    const capStep = n.kind === "ext" ? 100 : 250;
    const LIST = { keys: BD_KEYS, jobs: BD_JOBS, olap: BD_OLAP, density: BD_DENS };
    if (k2 === "hit") n.hit = v / 100;
    else if (k2 === "cap") n.cap = v * capStep;
    else if (LIST[k2]) n[k2] = LIST[k2][v];
    else n[k2] = v;
    if (k2 === "n") bdRedrawSoon();
    $5("#bd-v-" + k2).textContent = k2 === "hit" ? v + "%" : k2 === "cap" ? rigFmt6.rps(v * capStep) : k2 === "olap" ? BD_OLAP[v] * 100 + "%" : LIST[k2] ? rigFmt6.rps(LIST[k2][v]) : k2 === "cell" ? bdCellLabel(v) : k2 === "radius" ? v + " km" : ["poll", "win", "ttl"].includes(k2) ? v + " s" : String(v);
    bdSave();
    bdTick();
  });
  box.querySelectorAll("[data-set]").forEach((r) => r.onchange = () => {
    r._armed = false;
  });
  box.querySelectorAll("[data-unlink]").forEach((b) => b.onclick = () => bdUnlink(b.dataset.unlink));
  box.querySelectorAll("[data-seg]").forEach((b) => b.onclick = () => {
    const k2 = b.dataset.seg, v = !!b.dataset.v;
    if (!!n[k2] === v) return;
    bdCommit();
    if (v) n[k2] = true;
    else delete n[k2];
    bdSave();
    bdTick();
    bdSide();
  });
  box.querySelectorAll("[data-pick]").forEach((b) => b.onclick = () => {
    const key = b.dataset.pick, fld = b.dataset.field, opt = BD_AI[key].find(([v]) => String(v) === b.dataset.v);
    if (!opt) return;
    const cur = n[fld] == null ? BD_AI_DEF[key] : n[fld];
    if (String(cur) === String(opt[0])) return;
    bdCommit();
    n[fld] = opt[0];
    bdSave();
    bdTick();
    bdSide();
  });
  box.querySelectorAll("[data-amode]").forEach((b) => b.onclick = () => {
    if ((n.mode || "session") === b.dataset.amode) return;
    bdCommit();
    n.mode = b.dataset.amode;
    bdSave();
    bdTick();
    bdSide();
  });
  const to = $5("#bd-to");
  if (to) to.onchange = () => {
    if (to.value) bdLink(n.id, to.value);
  };
  const fr = $5("#bd-from");
  if (fr) fr.onchange = () => {
    if (fr.value) bdLink(fr.value, n.id);
  };
  const k = $5("#bd-kill");
  if (k) k.onclick = () => {
    n.down = (n.down || 0) >= (n.n || 1) ? 0 : (n.down || 0) + 1;
    bdTick();
    bdSide();
  };
  const d = $5("#bd-del");
  if (d) d.onclick = () => bdRemove(n.id);
  const du = $5("#bd-dup");
  if (du) du.onclick = () => bdDuplicate(n.id);
}
var bdRT = 0;
function bdRedrawSoon() {
  clearTimeout(bdRT);
  bdRT = setTimeout(() => {
    if (bd.R) {
      bdRedraw();
    }
  }, 120);
}
function bdControls() {
  const box = $5("#bd-traffic"), B = bd.B;
  if (!box) return;
  const lg = (v) => Math.round(Math.log10(v) * 100), un = (x) => Math.round(Math.pow(10, x / 100) / 100) * 100;
  if (bd.ch) B.reads = bd.ch.traffic.reads;
  box.innerHTML = `<label class="bd-f bd-rps"><span>Traffic<b id="bd-rps-v">${rigFmt6.rps(B.rps)}/s</b></span><input type="range" id="bd-rps" min="${lg(100)}" max="${lg(2e5)}" value="${lg(B.rps)}" ${bd.scen || bd.chPlay ? "disabled" : ""}></label>
    ${bd.ch ? `<div class="bd-f"><span id="ch-tr-l">Challenge traffic</span><div class="seg-tabs sm" role="radiogroup" aria-labelledby="ch-tr-l">${[["rps", "Normal"], ["peak", "Peak"], ["spike", "Spike"]].map(([k, l]) => `<button type="button" role="radio" data-chrps="${bd.ch.traffic[k]}" aria-checked="${B.rps === bd.ch.traffic[k]}" aria-selected="${B.rps === bd.ch.traffic[k]}">${l} ${rigFmt6.rps(bd.ch.traffic[k])}</button>`).join("")}</div></div><div class="bd-f"><span>Reads</span><b class="ch-fixed">${Math.round(B.reads * 100)}% <em>set by the challenge</em></b></div>` : `<div class="bd-f"><span id="bd-rd-l">Reads</span><div class="seg-tabs sm" role="radiogroup" aria-labelledby="bd-rd-l">${[[0.5, "50%"], [0.9, "90%"], [0.99, "99%"]].map(([v, l]) => `<button type="button" role="radio" data-reads="${v}" aria-checked="${B.reads === v}" aria-selected="${B.reads === v}">${l}</button>`).join("")}</div></div>`}
    <div class="bd-scen"><span>Scenario</span>${Object.entries(BD_SCENARIOS).map(([k, S]) => `<button type="button" class="btn sm${bd.scen === k ? " on" : ""}" data-scen="${k}" title="${esc5(S.line)}">${esc5(S.name)}</button>`).join("")}${bd.scen || bd.chPlay ? '<button type="button" class="btn sm" id="bd-stop">Stop</button>' : ""}</div>
    <div class="bd-scenbar" id="bd-scenbar" ${bd.scen || bd.chPlay ? "" : "hidden"}></div>`;
  $5("#bd-rps").oninput = (e) => {
    B.rps = B.rpsBase = Math.max(100, un(+e.target.value));
    $5("#bd-rps-v").textContent = rigFmt6.rps(B.rps) + "/s";
    bdSave();
  };
  box.querySelectorAll("[data-reads]").forEach((b) => b.onclick = () => {
    B.reads = +b.dataset.reads;
    bdSave();
    bdControls();
  });
  box.querySelectorAll("[data-scen]").forEach((b) => b.onclick = () => {
    if (bd.chPlay) chPlayStop(true);
    const S0 = bd.scen && BD_SCENARIOS[bd.scen];
    if (S0 && S0.end) S0.end(B);
    bd.scen = b.dataset.scen;
    bd.t = 0;
    bd.hist = [];
    B.nodes.forEach((n) => {
      if (n.kind === "queue" || n.kind === "kafka") n.depth = 0;
    });
    bdControls();
  });
  box.querySelectorAll("[data-chrps]").forEach((b) => b.onclick = () => {
    B.rps = B.rpsBase = +b.dataset.chrps;
    bdSave();
    bdControls();
  });
  const st = $5("#bd-stop");
  if (st && bd.chPlay) {
    st.onclick = () => {
      chPlayStop();
      bdTick();
    };
    return;
  }
  if (st) st.onclick = () => {
    const S = BD_SCENARIOS[bd.scen];
    if (S.end) S.end(B);
    bd.scen = null;
    B.rps = B.rpsBase;
    bdControls();
  };
  if (bd.scen) bdScenBar();
}
function bdScenBar() {
  const el = $5("#bd-scenbar"), S = BD_SCENARIOS[bd.scen];
  if (!el || !S) return;
  el.hidden = false;
  el.innerHTML = `<b>${esc5(S.name)}</b><span>${esc5(S.line)}</span><i style="--w:${Math.min(100, bd.t / S.secs * 100).toFixed(1)}%"></i><em>${Math.floor(bd.t)} s of ${S.secs} s · ${rigFmt6.rps(bd.B.rps)}/s</em>`;
}
function bdNums(M) {
  const el = $5("#bd-nums");
  if (!el) return;
  const B = bd.B, caches = B.nodes.filter((n) => n.kind === "cache" || n.kind === "cdn"), dbs = B.nodes.filter((n) => n.kind === "sql" || n.kind === "nosql"), qs = B.nodes.filter((n) => n.kind === "queue" || n.kind === "kafka");
  const hits = caches.reduce((s, n) => s + (M.node[n.id].hits || 0), 0), reads = B.rps * B.reads;
  const conns = dbs.reduce((s, n) => s + (M.node[n.id].conns || 0), 0), pool = dbs.reduce((s, n) => s + (M.node[n.id].pool || 0), 0);
  const depth = qs.reduce((s, n) => s + (n.depth || 0), 0);
  const cell = (k, v, c = "") => `<div class="bd-num ${c}"><span>${esc5(k)}</span><b>${v}</b></div>`;
  el.innerHTML = cell("Served", rigFmt6.rps(M.ok) + "/s") + cell("Failed", rigFmt6.pct(M.errPct), M.errPct >= 1 ? "bad" : M.errPct > 0 ? "warn" : "") + cell("p50", rigFmt6.ms(M.p50)) + cell("p95", rigFmt6.ms(M.p95), M.p95 > 500 ? "bad" : M.p95 > 200 ? "warn" : "") + cell("p99", rigFmt6.ms(M.p99), M.p99 > 1e3 ? "bad" : M.p99 > 400 ? "warn" : "") + cell("Cache hits", caches.length ? rigFmt6.pct(reads ? Math.min(100, hits / reads * 100) : 0) : "no cache") + cell("DB connections", dbs.length ? `${Math.round(conns)} / ${pool}` : "no database", dbs.length && conns > pool ? "bad" : dbs.length && conns > pool * 0.8 ? "warn" : "") + cell("Queue depth", qs.length ? Math.round(depth).toLocaleString("en-US") : "no queue", depth > 1e4 ? "bad" : depth > 1e3 ? "warn" : "") + cell("Cost", rigFmt6.usd(M.cost) + "/mo");
}
function bdChart() {
  const el = $5("#bd-chart");
  if (!el) return;
  const H = bd.hist.slice(-160);
  if (H.length < 2) {
    el.innerHTML = '<p class="bd-muted">Collecting…</p>';
    return;
  }
  const W = 560, Ht = 150, n = H.length, x = (i) => 30 + i * (W - 40) / (160 - 1);
  const maxP = Math.max(300, ...H.map((h) => Math.min(3e3, h.p95))), maxR = Math.max(1e3, ...H.map((h) => h.rps));
  const line = (f, max) => H.map((h, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + (Ht - 18 - Math.min(1, f(h) / max) * (Ht - 30)).toFixed(1)).join("");
  el.innerHTML = `<svg viewBox="0 0 ${W} ${Ht}" role="img" aria-label="Traffic, p95 and failures over time">
    <path class="bd-c-rps" d="${line((h) => h.rps, maxR)}"/><path class="bd-c-p95" d="${line((h) => Math.min(3e3, h.p95), maxP)}"/><path class="bd-c-err" d="${line((h) => h.err, 100)}"/>
    <line class="bd-c-ax" x1="30" x2="${W - 10}" y1="${Ht - 18}" y2="${Ht - 18}"/></svg>
    <p class="bd-leg"><span class="rps"></span>traffic (up to ${rigFmt6.rps(maxR)}/s) <span class="p95"></span>p95 (up to ${rigFmt6.ms(maxP)}) <span class="err"></span>failed (0–100%)</p>`;
}
function bdNodeBars(M) {
  const el = $5("#bd-bars");
  if (!el) return;
  const nodes = bd.B.nodes.filter((n) => n.kind !== "client");
  const row = (n) => {
    const r = M.node[n.id], u = r.util || 0;
    return { st: rigState(u, (n.n || 1) - (n.down || 0) <= 0), name: (n.label || RIG_KINDS5[n.kind].name) + ((n.n || 1) > 1 ? ` ×${n.n}` : ""), w: Math.min(100, u * 100).toFixed(1) + "%", v: (n.down || 0) >= (n.n || 1) ? "down" : rigFmt6.pct(Math.min(999, u * 100)) };
  };
  const have = [...el.querySelectorAll("[data-pick]")];
  if (nodes.length && have.length === nodes.length && have.every((b, i) => b.dataset.pick === nodes[i].id)) {
    nodes.forEach((n, i) => {
      const b = have[i], R = row(n);
      b.className = "bd-bar s-" + R.st;
      if (b.firstChild.textContent !== R.name) b.firstChild.textContent = R.name;
      b.children[1].style.setProperty("--w", R.w);
      if (b.lastChild.textContent !== R.v) b.lastChild.textContent = R.v;
    });
    return;
  }
  el.innerHTML = nodes.map((n) => {
    const R = row(n);
    return `<button type="button" class="bd-bar s-${R.st}" data-pick="${esc5(n.id)}"><span>${esc5(R.name)}</span><i style="--w:${R.w}"></i><b>${R.v}</b></button>`;
  }).join("") || '<p class="bd-muted">Add parts to see how busy each one is.</p>';
  el.querySelectorAll("[data-pick]").forEach((b) => b.onclick = () => {
    bd.sel = b.dataset.pick;
    bd.esel = null;
    bdMarkSel();
    bdSide();
  });
}
function bdCellLabel(i) {
  const c = RIG_GEO_CELLS2[i];
  return c ? `${c.km >= 1 ? c.km + " km" : Math.round(c.km * 1e3) + " m"} (geohash ${c.p})` : "";
}
function bdOverAdvice(n, B) {
  const from = B.edges.filter((e) => e[1] === n.id).map((e) => B.nodes.find((x) => x.id === e[0])).filter(Boolean);
  if (n.kind === "sql") return "Add a cache in front for reads, read replicas, or shards for writes.";
  if (n.kind === "search") return "Every query asks every shard, so more shards do not add query capacity: add copies of each shard, or a results cache in front. If indexing is the problem, more shards spread it.";
  if (n.kind === "ws") return "Its limit is open connections (users online), not requests. Add instances so every online user has a connection.";
  if (n.kind === "ext") return from.some((x) => x.kind === "app" || x.kind === "web") ? "You cannot add servers to someone else's API. Put a queue and workers in front so calls above the quota wait instead of failing, and size the workers to the quota." : "You cannot add servers to someone else's API. Size the workers to the quota (or buy a bigger one), so the queue holds the excess instead of the provider refusing it.";
  if (n.kind === "auth") return n.mode === "token" ? "Add instances: sign-ins and refreshes are all that reach it." : "Every request is checked here. Switch to signed tokens, which callers check themselves, or add instances.";
  if (n.kind === "stream") return "Add instances: each one processes a share of the log's partitions.";
  if (n.kind === "geo") return "Check the cell size first: too small and every search reads hundreds of cells, too big and it scans thousands of points. Then add instances.";
  if (n.kind === "dwh") return n.part ? "Add nodes: every report is split across all of them." : "Every report reads all the data. Split it by day (partitioning) so a report of last week reads only last week, then add nodes if needed.";
  if (n.kind === "registry") return "Add instances: every service instance sends it a heartbeat each second.";
  if (n.kind === "cdc") return "Add instances: change events wait in the database log until it catches up, so search and caches fall behind.";
  return "Add instances, or put a cache or CDN in front so less reaches it.";
}
function bdReview() {
  const B = bd.B, M = bdSolve(), out = [], nm = (n) => n.label || RIG_KINDS5[n.kind].name;
  const fed = new Set(B.edges.map((e) => e[1]));
  B.nodes.filter((n) => n.kind !== "client" && n.kind !== "cron" && !fed.has(n.id)).forEach((n) => out.push(["warn", `${nm(n)} gets no traffic`, "Nothing sends requests to it, so it costs money and does nothing. Connect it or remove it."]));
  const users = B.nodes.find((n) => n.kind === "client");
  if (!B.edges.some((e) => e[0] === users.id)) out.push(["bad", "Users are not connected", "Connect Users to the first part requests reach, such as a CDN, load balancer or API gateway."]);
  B.nodes.filter((n) => n.kind !== "client" && (M.node[n.id].lost || 0) > 0.5).forEach((n) => out.push(["bad", `${nm(n)} has nothing behind it`, `A ${RIG_KINDS5[n.kind].name.toLowerCase()} only passes requests on. About ${rigFmt6.rps(M.node[n.id].lost)} a second stop here and nobody answers them. Wire it to the part that does the work.`]));
  B.nodes.filter((n) => n.kind !== "client" && n.kind !== "dns" && n.kind !== "blob" && n.kind !== "monitor" && n.kind !== "ext" && n.kind !== "breaker" && (fed.has(n.id) || n.kind === "cron") && (n.n || 1) === 1 && !(n.kind === "sql" && n.replicas)).forEach((n) => out.push(["warn", `${nm(n)} is a single point of failure`, n.kind === "sql" ? "One database with no replica: if it dies, every write and read fails until it is restored. Add a read replica so one can be promoted." : `Only one instance. If it dies, everything behind it is cut off. Run at least two${n.kind === "lb" ? " (managed load balancers do this for you)" : ""}.`]));
  B.nodes.filter((n) => n.kind !== "client").forEach((n) => {
    const u = M.node[n.id].util || 0;
    if (u > 1) out.push(["bad", `${nm(n)} is overloaded (${Math.round(u * 100)}%)`, `It gets ${rigFmt6.rps(M.node[n.id].offered)}/s and can serve ${rigFmt6.rps(M.node[n.id].offered / u)}/s, so it drops the rest. ${bdOverAdvice(n, B)}`]);
    else if (u > 0.85) out.push(["warn", `${nm(n)} is near its limit (${Math.round(u * 100)}%)`, "Waiting time grows fast near 100%: at 90% a request waits about ten times its work. Leave headroom for spikes."]);
    else if (u < 0.15 && (n.n || 1) > 2 && M.rps > 0) out.push(["info", `${nm(n)} is mostly idle (${Math.round(u * 100)}%)`, `${n.n} instances for this traffic. Fewer would cost ${rigFmt6.usd(RIG_KINDS5[n.kind].cost * ((n.n || 1) - Math.max(2, Math.ceil((n.n || 1) * u / 0.6))))} a month less, if you keep two for safety.`]);
  });
  const dbs = B.nodes.filter((n) => (n.kind === "sql" || n.kind === "nosql") && fed.has(n.id));
  if (dbs.length && B.reads >= 0.9 && !B.nodes.some((n) => n.kind === "cache") && M.rps > 3e3) out.push(["warn", "No cache for a read-heavy load", `${Math.round(B.reads * 100)}% of requests are reads, and every one reaches the database. A cache in front usually answers most of them in under a millisecond.`]);
  dbs.forEach((d) => {
    const r = M.node[d.id];
    if (r.conns > r.pool) out.push(["bad", `${nm(d)} has run out of connections`, `About ${Math.round(r.conns)} queries are in flight at once (rate × time inside) against a pool of ${r.pool}. Slow queries hold connections longer, so this goes with high latency.`]);
  });
  B.edges.forEach(([a, b]) => {
    const na = B.nodes.find((x) => x.id === a), nb = B.nodes.find((x) => x.id === b);
    if (na && nb && nb.kind === "ext" && (na.kind === "app" || na.kind === "web") && (M.node[b].util || 0) <= 1) out.push(["info", `Users wait on ${nm(nb)}`, `${nm(na)} calls it while the user waits, so every write takes about ${rigFmt6.ms(RIG_KINDS5.ext.ms)} longer, and a surge above the quota fails. A queue and workers in front let the user get an answer at once.`]);
  });
  B.nodes.filter((n) => n.kind === "queue" || n.kind === "kafka").forEach((q) => {
    const r = M.node[q.id];
    if (!B.edges.some((e) => e[0] === q.id)) out.push(["bad", `${nm(q)} has no consumers`, "Jobs go in and nothing takes them out. Connect workers to it."]);
    else if (r.offered > (r.drain || 0)) out.push(["warn", `${nm(q)} is growing`, `${rigFmt6.rps(r.offered)} jobs a second arrive and the consumers take ${rigFmt6.rps(r.drain || 0)}. The backlog grows without limit. Add workers.`]);
  });
  if (M.p95 > 500) out.push(["bad", `p95 is ${rigFmt6.ms(M.p95)}`, "One request in twenty takes this long or longer. Look for the busiest part on the path: queueing there is usually the cause."]);
  else if (M.p95 > 200) out.push(["warn", `p95 is ${rigFmt6.ms(M.p95)}`, "Fine for many pages, slow for an API that other calls wait on."]);
  if (M.errPct >= 1) out.push(["bad", `${rigFmt6.pct(M.errPct)} of requests fail`, "See the overloaded or down parts above."]);
  if (!out.some((x) => x[0] === "bad" || x[0] === "warn")) out.unshift(["good", "This design holds at the current traffic", `Nothing is overloaded, p95 is ${rigFmt6.ms(M.p95)}, and every part has a backup. Try the flash sale scenario next.`]);
  $5("#bd-rev").innerHTML = `<p class="bd-muted">At ${rigFmt6.rps(B.rps)} requests a second, ${Math.round(B.reads * 100)}% reads, costing about ${rigFmt6.usd(M.cost)} a month.</p><ul class="bd-revl">${out.map(([k, h, w]) => `<li class="r-${k}"><b>${esc5(h)}</b><span>${esc5(w)}</span></li>`).join("")}</ul>`;
}
PAGES.build = {
  el: "#build",
  tab: "design",
  render: renderBuild,
  stop: bdStop,
  home() {
    renderBuild();
  },
  route() {
    return bd.view === "lib" ? "/challenges" : bd.daily ? "/daily" : bd.ch ? "/c/" + bd.ch.id : "";
  },
  open(sub) {
    chRoute(sub);
  },
  search(add) {
    add("Architecture playground", "System design · build a system and send it traffic", () => setMode3("build"));
  }
};
window.LR_BUILD = Object.assign(window.LR_BUILD || {}, { state: bd, solve: bdSolve, presets: BD_PRESETS, scenarios: BD_SCENARIOS, review: bdReview, add: bdAdd, link: bdLink, unlink: bdUnlink, canLink: bdCanLink, undo: bdUndo, redo: bdRedo, remove: bdRemove, duplicate: bdDuplicate, reverse: bdReverse });
export {
  BD_AI,
  BD_AI_CALLED,
  BD_AI_DEF,
  BD_CATS,
  BD_COMPUTE,
  BD_DATA,
  BD_DENS,
  BD_H,
  BD_HISTORY,
  BD_JOBS,
  BD_KEYS,
  BD_MAX_N,
  BD_OLAP,
  BD_PALETTE,
  BD_PORTS,
  BD_PRESETS,
  BD_SAVED_KEY,
  BD_SAVED_MAX,
  BD_SCENARIOS,
  BD_STORE,
  BD_STREAM_TO,
  BD_W,
  CH_BTABS,
  CH_BY,
  CH_COMPUTE,
  CH_CONF,
  CH_CROSS,
  CH_DAILY_POOL,
  CH_DATA,
  CH_EXP,
  CH_FLOW,
  CH_IV_RUNS,
  CH_JOBS,
  CH_KEEP,
  CH_MANAGED,
  CH_PASS,
  CH_SCEN,
  CH_SLOW,
  CH_STORE,
  CH_TICK,
  CH_TIMES,
  CH_TM,
  CH_UNITS,
  CH_UNSUPPORTED,
  bd,
  bdAdd,
  bdAlign,
  bdAnchor,
  bdAnnounce,
  bdBottleneck,
  bdCanLink,
  bdCanvasMenu,
  bdCat,
  bdCellLabel,
  bdChart,
  bdCheckDesign,
  bdClean,
  bdCommit,
  bdControls,
  bdDecorate,
  bdDesignNow,
  bdDesigns,
  bdDownload,
  bdDragBind,
  bdDuplicate,
  bdDuplicateMany,
  bdEdgeMark,
  bdEdgeMenu,
  bdEdgePick,
  bdEdgeRule,
  bdEdgeSide,
  bdEditBind,
  bdExportJson,
  bdExportPng,
  bdExportSvg,
  bdFileName,
  bdFree,
  bdHint,
  bdHistUI,
  bdKindOk,
  bdLink,
  bdLinkCancel,
  bdLinkClear,
  bdLinkEnd,
  bdLinkKbdShow,
  bdLinkKeys,
  bdLinkMove,
  bdLinkStart,
  bdLinkTarget,
  bdLoad,
  bdMarkSel,
  bdMenu,
  bdMenuClose,
  bdMenuKeys,
  bdMenuPlace,
  bdMount,
  bdMultiSide,
  bdName,
  bdNewId,
  bdNodeBars,
  bdNodeMenu,
  bdNums,
  bdOpenDesign,
  bdOverAdvice,
  bdOverlay,
  bdPalFilter,
  bdPartMenu,
  bdPick,
  bdPreset,
  bdRT,
  bdReach,
  bdRedo,
  bdRedraw,
  bdRedrawSoon,
  bdRemove,
  bdRemoveMany,
  bdReset,
  bdRestore,
  bdReverse,
  bdReview,
  bdRewire,
  bdSave,
  bdSaveAs,
  bdSaved,
  bdScenBar,
  bdSelectConnected,
  bdSelectMany,
  bdSends,
  bdSendsWhy,
  bdSide,
  bdSnap,
  bdSolve,
  bdStop,
  bdSvgString,
  bdTick,
  bdTidy,
  bdToggleMulti,
  bdToolButtons,
  bdToolsBind,
  bdUndo,
  bdUnlink,
  chAiFacts,
  chAssess,
  chBind,
  chBlame,
  chBrief,
  chBriefBind,
  chChecks,
  chClock,
  chClone,
  chCoList,
  chCompanies,
  chConceptList,
  chDKey,
  chDailyBanner,
  chDailyCard,
  chDailyOpen,
  chDailyPick,
  chDailyRecord,
  chDailySet,
  chDailyStreak,
  chDeadEnds,
  chDesign,
  chDot,
  chEvaluate,
  chFlowChecks,
  chFlowStop,
  chFlows,
  chFmt,
  chFmtTarget,
  chForLesson,
  chGuideBind,
  chHead,
  chHow,
  chIvAbandon,
  chIvFinish,
  chIvKeep,
  chIvLeft,
  chIvReport,
  chIvStart,
  chIvTick,
  chLeave,
  chLessons,
  chLibByCompany,
  chLibByLevel,
  chLight,
  chListWords,
  chLoadB,
  chMarkLost,
  chMetric,
  chModeBar,
  chModeBind,
  chMoreCount,
  chMountRef,
  chOpen,
  chOrigin,
  chPaintCmp,
  chPaintFlow,
  chPaintRef,
  chPaintRes,
  chPath,
  chPaused,
  chPlay,
  chPlayStop,
  chPlayTick,
  chProgLine,
  chRefBind,
  chRefHtml,
  chRenderLib,
  chResHtml,
  chReset,
  chRoute,
  chRow,
  chRows,
  chRun,
  chRunTests,
  chSaveB,
  chScens,
  chSent,
  chSetMode,
  chSetP,
  chShape,
  chSig,
  chSpec,
  chStale,
  chStart,
  chStatus,
  chStopRef,
  chTabs,
  chTabsBind,
  chTestsPanel,
  chTimeline,
  chf,
  cxDesignEval,
  cxDesignText,
  renderBuild
};
