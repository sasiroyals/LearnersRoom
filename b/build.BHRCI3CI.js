import {
  CH_DATA
} from "./c.M2X5NQPP.js";
import {
  sdOpen
} from "./c.3Y4KLDJP.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import {
  SD_PROBLEMS
} from "./c.IAK4DNZ4.js";
import "./c.DFV54LCO.js";

// src/js/24-build.js
import { $ as $6, esc as esc6, store as store4 } from "lr-shell";
import { PAGES, setMode as setMode3 } from "lr-shell";
import { toast as toast5 } from "lr-shell";
import { RIG_DWH_SCAN, RIG_GEO_CELLS as RIG_GEO_CELLS2, RIG_GLYPH as RIG_GLYPH3, RIG_KINDS as RIG_KINDS6, RIG_SEM_HIT, Rig as Rig5, RigModel as RigModel3, rigFmt as rigFmt7, rigState } from "lr-shell";
import { s3Floor } from "lr-shell";

// src/js/24a-build-edit.js
import { $ as $3, esc as esc3 } from "lr-shell";
import { mode } from "lr-shell";
import { toast as toast2 } from "lr-shell";
import { RIG_GLYPH as RIG_GLYPH2, RIG_KINDS as RIG_KINDS3, RIG_SVG as RIG_SVG2, Rig as Rig3, rigFmt as rigFmt3 } from "lr-shell";

// src/js/24b-build-tools.js
import { $, esc, store } from "lr-shell";
import { toast } from "lr-shell";
import { RIG_GEO_CELLS, RIG_GLYPH, RIG_KINDS, RIG_SVG, Rig, rigFmt } from "lr-shell";
var BD_SAVED_KEY = "lr.build.saved";
var BD_SAVED_MAX = 40;
function bdToolButtons() {
  return `<button type="button" class="btn sm" id="bd-tidy" title="Arrange parts in columns, users on the left">Tidy up</button>
    <button type="button" class="btn sm" id="bd-designs" aria-haspopup="dialog" title="Save this design, or open one you saved">Save</button>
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
  const ids = bd.B.nodes.filter((n) => {
    const p = Rig.at(bd.R, n);
    return p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1;
  }).map((n) => n.id);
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
    Object.assign(c, bdRoom(n.x + 40, n.y + 100));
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
    const c = col.length, gap = Math.min(150, (BD_H - 110) / Math.max(1, c - 1)), mid = (BD_H - 30) / 2;
    col.forEach((n, j) => {
      n.x = xs(i);
      n.y = Math.round(Math.max(40, Math.min(BD_H - 70, mid + (j - (c - 1) / 2) * gap)));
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
  bd.busy = top && !bd.link ? top.id : null;
  if (!top || bd.link) {
    g.innerHTML = "";
    return;
  }
  const dead = tu === 99, txt = dead ? "Down: requests fail here" : `Bottleneck · ${Math.round(tu * 100)}% busy`, w = txt.length * 6.3 + 18;
  const at = Rig.at(bd.R, top);
  g.innerHTML = `<g transform="translate(${at.x},${at.y - bd.R.F.top - 12})" class="${dead || tu > 1 ? "bad" : "warn"}"><rect x="${-w / 2}" y="-11" width="${w}" height="22" rx="11"/><text text-anchor="middle" y="4">${esc(txt)}</text></g>`;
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
  const at = bd.B.nodes.map((n) => Rig.at(R, n)), xs = at.map((p) => p.x), ys = at.map((p) => p.y);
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

// src/js/24f-build-servers.js
import { $ as $2, esc as esc2 } from "lr-shell";
import { RIG_KINDS as RIG_KINDS2, Rig as Rig2, rigFmt as rigFmt2 } from "lr-shell";
var bdHasServers = (n) => !!n && !["client", "breaker", "ext"].includes(n.kind);
var bdOne = (n) => n.kind === "gpu" ? "GPU server" : n.kind === "worker" ? "worker" : n.kind === "search" ? "copy" : "server";
function bdDeadList(n) {
  const all = n.n || 1, down = Math.min(all, n.down || 0), L = (n._dead || []).filter((i) => i < all);
  while (L.length > down) L.pop();
  for (let i = all - 1; i >= 0 && L.length < down; i--) if (!L.includes(i)) L.push(i);
  n._dead = L;
  return L;
}
function bdChanged(n, say) {
  bdTick();
  bdSide();
  bdBarPlace();
  bdAnnounce(say);
}
function bdKill(n, i) {
  const L = bdDeadList(n), all = n.n || 1;
  if (L.length >= all) return;
  if (i == null) {
    i = all - 1;
    while (L.includes(i)) i--;
  }
  L.push(i);
  n.down = L.length;
  bdChanged(n, `${bdName(n)}: ${all - n.down} of ${all} running`);
}
function bdHeal(n, i) {
  if (i == null) n._dead = [];
  else n._dead = bdDeadList(n).filter((x) => x !== i);
  n.down = n._dead.length;
  bdChanged(n, `${bdName(n)}: ${(n.n || 1) - n.down} of ${n.n || 1} running`);
}
function bdGrow(n, by) {
  const v = Math.max(1, Math.min(BD_MAX_N, (n.n || 1) + by));
  if (v === (n.n || 1)) return;
  const L = bdDeadList(n);
  bdCommit();
  n.n = v;
  n._dead = L.filter((i) => i < v);
  n.down = n._dead.length;
  bdSave();
  bdRedraw();
  bdChanged(n, `${bdName(n)}: ${v} ${v === 1 ? bdOne(n) : bdMany(n)}`);
}
var bdMany = (n) => n.kind === "search" ? "copies" : bdOne(n) + "s";
var BD_TILES = 23;
function bdTiles(n) {
  const all = n.n || 1, dead = bdDeadList(n), one = bdOne(n), show = all > BD_TILES ? BD_TILES - 1 : all;
  const face = '<svg viewBox="0 0 20 22" aria-hidden="true"><rect x="3" y="1.5" width="14" height="19" rx="2.5"/><path d="M6.5 6.5h3M6.5 11h3M6.5 15.5h3M13 6.5h.1M13 11h.1M13 15.5h.1"/></svg>';
  return Array.from({ length: show }, (_, i) => {
    const x = dead.includes(i);
    return `<button type="button" class="${x ? "x" : ""}" data-srv="${i}" aria-pressed="${!x}" aria-label="${esc2(one)} ${i + 1}, ${x ? "down" : "running"}" title="${x ? "Bring it back" : "Kill it"}">${face}<span>${x ? "down" : i + 1}</span></button>`;
  }).join("") + (all > show ? `<span class="bd-more">+${all - show}</span>` : "") + `<button type="button" class="add" id="bd-tile-add" aria-label="Add a ${esc2(one)}" title="Add a ${esc2(one)}"${all >= BD_MAX_N ? " disabled" : ""}>+</button>`;
}
function bdServers(n) {
  if (n.kind === "ext") return `<div class="bd-act"><button type="button" class="btn sm bd-del" id="bd-kill">${n.down ? "Bring it back" : "Provider outage"}</button></div>`;
  if (!bdHasServers(n)) return "";
  const all = n.n || 1, one = bdOne(n);
  return `<div class="bd-srv" role="group" aria-label="Its ${esc2(bdMany(n))}" id="bd-srv">${bdTiles(n)}</div><p class="bd-muted">Click one to kill it or bring it back</p>
    <div class="bd-many"><label for="bd-n">How many</label><div class="bd-step"><button type="button" id="bd-less" aria-label="One fewer">−</button><b id="bd-v-n">${all}</b><button type="button" id="bd-one-more" aria-label="One more">+</button></div>
      <input type="range" id="bd-n" data-set="n" min="1" max="${BD_MAX_N}" value="${all}"></div>
    <div class="bd-act bd-act2"><button type="button" class="btn sm bd-pri" id="bd-add1">Add a ${esc2(one)}</button><button type="button" class="btn sm bd-kill" id="bd-kill">Kill one</button><button type="button" class="btn sm bd-heal" id="bd-heal"></button></div>`;
}
function bdServersBind(n) {
  const on = (id, f) => {
    const b = $2(id);
    if (b) b.onclick = f;
  };
  on("#bd-kill", () => n.kind === "ext" && n.down ? bdHeal(n) : bdKill(n));
  on("#bd-heal", () => bdHeal(n));
  on("#bd-add1", () => bdGrow(n, 1));
  on("#bd-one-more", () => bdGrow(n, 1));
  on("#bd-less", () => bdGrow(n, -1));
  const box = $2("#bd-srv");
  if (!box) return;
  box._key = bdServersKey(n);
  box.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "bd-tile-add") {
      bdGrow(n, 1);
      const a2 = $2("#bd-tile-add");
      if (a2) a2.focus({ preventScroll: true });
      return;
    }
    const i = +b.dataset.srv;
    bdDeadList(n).includes(i) ? bdHeal(n, i) : bdKill(n, i);
    const a = $2(`#bd-srv [data-srv="${i}"]`);
    if (a) a.focus({ preventScroll: true });
  };
}
var bdServersKey = (n) => (n.n || 1) + ":" + bdDeadList(n).join(".");
function bdServersLive(M) {
  const n = bd.sel && bd.B.nodes.find((x) => x.id === bd.sel), s = $2("#bd-state");
  if (!n || !s) return;
  const all = n.n || 1, down = bdHasServers(n) ? bdDeadList(n).length : n.down || 0, r = M.node[n.id] || {}, busy = Math.round(Math.min(999, (r.util || 0) * 100));
  const t = n.kind === "client" ? `${rigFmt2.rps(bd.B.rps)} requests a second` : (bdHasServers(n) ? `${all - down} of ${all} running · ` : n.kind === "ext" && down ? "Down · " : "") + `${busy}% busy`;
  if (s.textContent !== t) s.textContent = t;
  s.classList.toggle("bad", n.kind !== "client" && ((r.util || 0) > 1 || down >= all && r.offered > 0.5));
  const box = $2("#bd-srv");
  if (!box) return;
  const k = bdServersKey(n);
  if (box._key !== k) {
    box._key = k;
    box.innerHTML = bdTiles(n);
    const v = $2("#bd-v-n");
    if (v) v.textContent = all;
    const rg = $2("#bd-n");
    if (rg && +rg.value !== all) rg.value = all;
  }
  const h = $2("#bd-heal"), kb = $2("#bd-kill");
  h.hidden = !down;
  h.textContent = down > 1 ? `Bring all ${down} back` : "Bring it back";
  kb.disabled = down >= all;
  $2("#bd-less").disabled = all <= 1;
}
function bdBarBind() {
  const host = $2("#bd-rig"), old = $2("#bd-bar");
  if (!host) return;
  if (old) old.remove();
  host.insertAdjacentHTML("beforeend", '<div class="bd-bar3" id="bd-bar" role="toolbar" aria-label="The selected part" hidden><button type="button" class="a" data-bar="add">+ Add</button><button type="button" class="k" data-bar="kill">Kill one</button><button type="button" data-bar="heal">Bring back</button></div>');
  $2("#bd-bar").onclick = (e) => {
    const b = e.target.closest("[data-bar]"), n = bd.B.nodes.find((x) => x.id === bd.sel);
    if (!b || !n) return;
    ({ add: () => bdGrow(n, 1), kill: () => bdKill(n), heal: () => bdHeal(n) })[b.dataset.bar]();
  };
  bdBarPlace();
}
function bdBarPlace() {
  const bar = $2("#bd-bar"), R = bd.R;
  if (!bar || !R || !R.F) return;
  const n = bd.sel && bd.multi.length < 2 && bd.B.nodes.find((x2) => x2.id === bd.sel);
  if (!bdHasServers(n) || bd.link || bd.chPlay || bd.drag && bd.drag.moved) {
    bar.hidden = true;
    return;
  }
  const all = n.n || 1, down = bdDeadList(n).length, [a, k, h] = bar.children;
  a.disabled = all >= BD_MAX_N;
  k.disabled = down >= all;
  h.hidden = !down;
  bar.hidden = false;
  const p = Rig2.at(R, n), s = R.svg.getBoundingClientRect(), o = $2("#bd-rig").getBoundingClientRect(), z = s.width / R.view.w;
  const x = s.left - o.left + (p.x - R.view.x) * z, top = s.top - o.top + (p.y - R.view.y - R.F.top) * z - (bd.busy === n.id ? 30 * z : 6) - bar.offsetHeight, w = bar.offsetWidth / 2 + 6;
  const y = top >= 4 ? top : s.top - o.top + (p.y - R.view.y + R.F.foot) * z + 40 * z;
  bar.style.left = Math.max(w, Math.min(o.width - w, x)).toFixed(1) + "px";
  bar.style.top = y.toFixed(1) + "px";
}
function bdVerdict(M) {
  const B = bd.B, U = B.nodes.find((n) => n.kind === "client"), k = rigFmt2.rps, of = (n) => M.node[n.id] || {}, nm = (n) => esc2(bdName(n));
  if (!B.edges.some((e) => e[0] === U.id)) return ["", "<b>Nothing is connected yet.</b> Drag from a dot on Users to the first part."];
  const P = B.nodes.filter((n) => n.kind !== "client" && n.kind !== "monitor"), dead = P.find((n) => (n.down || 0) >= (n.n || 1) && of(n).offered > 0.5);
  if (dead) return ["bad", `<b>${nm(dead)} is down.</b> ${k(of(dead).offered)} requests a second reach it and nobody answers.`];
  const lost = P.find((n) => (of(n).lost || 0) > 0.5);
  if (lost) return ["bad", `<b>${nm(lost)} has nothing behind it.</b> Connect it to the part that does the work.`];
  const top = P.reduce((a, n) => !a || (of(n).util || 0) > (of(a).util || 0) ? n : a, null);
  if (!top) return ["", ""];
  const u = of(top).util || 0;
  if (u > 1) return ["bad", `<b>${nm(top)} is the bottleneck.</b> ${k(of(top).offered)} a second arrive and it can take ${k(of(top).offered / u)}.`];
  if (M.errPct >= 1) return ["bad", `<b>${rigFmt2.pct(M.errPct)} of requests fail.</b> Press Review below to see why.`];
  if (u > 0.85) return ["warn", `<b>${nm(top)} is near its limit.</b> It is ${Math.round(u * 100)}% busy, so waiting time is climbing.`];
  return ["good", `<b>All calm.</b> The busiest part, ${nm(top)}, is at ${Math.round(u * 100)}%. Push the traffic up.`];
}
function bdScore(M) {
  const el = $2("#bd-score");
  if (!el) return;
  if (!el.firstChild) el.innerHTML = `<div class="bd-sc">${["Requests answered", "p95 latency", "Busiest part", "Cost a month"].map((t) => `<div><span>${t}</span><b></b></div>`).join("")}</div><p class="bd-say"></p>`;
  const slow = bd.B.nodes.some((n) => n.kind === "gpu") ? 4e3 : 500, max = Math.max(0, ...bd.B.nodes.filter((n) => n.kind !== "client").map((n) => (M.node[n.id] || {}).util || 0));
  const [st, say] = bdVerdict(M), on = Math.max(0, 100 - M.errPct);
  const V = [[(M.errPct >= 0.05 && M.errPct < 99.95 ? on.toFixed(1) : Math.round(on)) + "%", M.errPct >= 1 ? "bad" : "good"], [rigFmt2.ms(M.p95), M.p95 > slow ? "bad" : ""], [Math.round(Math.min(9.99, max) * 100) + "%", max > 1 ? "bad" : ""], [rigFmt2.usd(M.cost), ""]];
  el.querySelectorAll(".bd-sc>div").forEach((d, i) => {
    const b = d.lastChild;
    if (b.textContent !== V[i][0]) b.textContent = V[i][0];
    d.className = V[i][1];
  });
  const p = el.lastChild;
  if (p._say !== say) {
    p._say = say;
    p.innerHTML = say;
    p.className = "bd-say " + st;
  }
}

// src/js/24a-build-edit.js
function bdPorts() {
  const F = bd.R.F, h = 0.72 * F.K;
  return [["r", h, 0], ["l", -h, 0], ["t", 0, -h], ["b", 0, h]].map(([s, a, b]) => [s, +(a * F.ex[0] + b * F.ey[0]).toFixed(1), +(a * F.ex[1] + b * F.ey[1]).toFixed(1)]);
}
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
  return n ? n.label || RIG_KINDS3[n.kind].name : String(id);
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
  const u = $3("#bd-undo"), r = $3("#bd-redo");
  if (u) u.disabled = !bd.undo.length;
  if (r) r.disabled = !bd.redo.length;
}
function bdAnnounce(t) {
  const el = $3("#bd-live");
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
  Object.assign(c, bdRoom(n.x + 36, n.y + 100));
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
    g.insertAdjacentHTML("beforeend", `<g class="bd-ports">${bdPorts().map(([s, x, y]) => `<g class="rig-port" data-side="${s}" transform="translate(${x},${y})"><circle class="bd-port-hit" r="13"/><circle class="bd-port" r="5"/></g>`).join("")}</g>`);
    g.querySelectorAll(".rig-port").forEach((p) => p.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      e.preventDefault();
      Rig3.tipHide(R);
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
  box.innerHTML = `<h2>Wire</h2><p class="bd-edge-h"><b>${esc3(bdName(na))}</b><svg class="ico" viewBox="0 0 24 24" aria-label="sends requests to"><path d="M5 12h14M13 6l6 6-6 6"/></svg><b>${esc3(bdName(nb))}</b></p>
    <dl class="bd-facts bd-facts2"><div><dt>Carrying now</dt><dd>${rigFmt3.rps(e.rate)}/s</dd></div><div><dt>Failing at ${esc3(bdName(nb))}</dt><dd>${rigFmt3.rps(e.fail)}/s</dd></div></dl>
    <p class="bd-help">${esc3(bdEdgeRule(na, nb))}</p>
    <div class="bd-act"><button type="button" class="btn sm" id="bd-rev-w">Reverse direction</button><button type="button" class="btn sm bd-del" id="bd-del-w">Delete wire</button></div>
    <p class="bd-muted">Drag either end handle onto another part to move that end.</p>`;
  $3("#bd-rev-w").onclick = () => bdReverse(bd.esel);
  $3("#bd-del-w").onclick = () => bdUnlink(bd.esel);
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
  const p = bdPorts().find((x) => x[0] === side), q = Rig3.at(bd.R, n);
  return p ? { x: q.x + p[1], y: q.y + p[2] } : q;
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
  $3("#bd-rig").classList.add("linking");
  bdHint();
}
function bdLinkMove(cx, cy) {
  const L = bd.link, R = bd.R;
  if (!L) return;
  if (!L.moved && Math.abs(cx - L.x0) + Math.abs(cy - L.y0) > 6) L.moved = true;
  const p = Rig3.toFlat(R, cx, cy), F = bd.B.nodes.find((n) => n.id === L.fixed);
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
  if (T && L.ok[tid]) d = L.src ? Rig3.path(F, T, R) : Rig3.path(T, F, R);
  else {
    const A = L.port ? bdAnchor(F, L.port) : Rig3.at(R, F), q = Rig3.toSvg(R, cx, cy);
    d = L.src ? bdFree(A, q) : bdFree(q, A);
  }
  pv.setAttribute("d", d);
  pv.removeAttribute("hidden");
  pv.classList.toggle("snap", !!(T && L.ok[tid]));
  pv.classList.toggle("bad", !!(T && !L.ok[tid]));
  pv.setAttribute("marker-end", "url(#bd-arrow-on)");
  const why = $3("#bd-why"), sb = $3("#bd-rig").getBoundingClientRect();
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
  const tid = L.target, p = cx == null ? null : Rig3.toFlat(bd.R, cx, cy);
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
  const why = $3("#bd-why");
  if (why) why.hidden = true;
  const rig = $3("#bd-rig");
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
  const h = $3("#bd-hint");
  if (!h) return;
  const L = bd.link;
  h.textContent = L ? L.rewire ? "Drop the end on the part it should connect to. Esc cancels." : L.kbd ? `Connecting from ${bdName(L.fixed)}: arrow keys choose a part, Enter connects, Esc cancels.` : L.src ? `Drop on a highlighted part to send ${bdName(L.fixed)}'s requests there, or on empty canvas to add a new part. Esc cancels.` : "Drop on the part that should send requests here." : "Click a part to change it. Drag from one of its dots to connect it. Right-click for more.";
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
  pv.setAttribute("d", Rig3.path(F, T, bd.R));
  pv.removeAttribute("hidden");
  pv.classList.add("snap");
  pv.setAttribute("marker-end", "url(#bd-arrow-on)");
  bdAnnounce(`${bdName(T)}. Enter to connect.`);
}
function bdMenuClose() {
  const m = $3("#bd-menu");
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
  m.innerHTML = (head ? `<p class="bd-menu-h">${esc3(head)}</p>` : "") + items.map((it, i) => it === "-" ? "<hr>" : `<button type="button" role="menuitem" data-i="${i}" ${it.off ? "disabled" : ""}><span>${esc3(it.label)}</span>${it.key ? `<kbd>${esc3(it.key)}</kbd>` : ""}</button>`).join("");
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
  m.innerHTML = `<p class="bd-menu-h">${from ? `Add a part that ${esc3(bdName(from))} sends to` : "Add a part here"}</p><input type="search" class="bd-menu-q" placeholder="Search parts" aria-label="Search parts"><div class="bd-menu-l" role="listbox" aria-label="Parts"></div>`;
  document.body.append(m);
  const q = m.querySelector("input"), list = m.querySelector(".bd-menu-l");
  const okFor = (k) => !from || bdKindOk(from, k);
  const draw = () => {
    const t = q.value.trim().toLowerCase();
    const has = (txt) => (" " + txt.toLowerCase()).includes(" " + t);
    const score = (k) => {
      if (!t) return 1;
      const K = RIG_KINDS3[k];
      return has(K.name + " " + K.short) ? 3 : has(bdCat(k)) ? 2 : has(K.help.replace(/[^a-z ]/gi, " ")) ? 1 : 0;
    };
    const ks = BD_PALETTE.filter((k) => okFor(k) && score(k) > 0).sort((a, b) => score(b) - score(a));
    list.innerHTML = ks.length ? ks.map((k, i) => `<button type="button" role="option" data-k="${k}" aria-selected="${i === 0}"><svg viewBox="-36 -30 72 60" aria-hidden="true" style="--k:${RIG_KINDS3[k].tint}" class="bd-glyph rig-n">${RIG_GLYPH2[k]}</svg><span>${esc3(RIG_KINDS3[k].name)}</span></button>`).join("") : `<p class="bd-muted">No part matches “${esc3(q.value)}”.</p>`;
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
        bdAnnounce(`Added ${RIG_KINDS3[k].name}, connected from ${bdName(from)}`);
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
    { label: `Add a ${bdOne(n)}`, off: !bdHasServers(n), run: () => bdGrow(n, 1) },
    { label: n.kind === "ext" ? dead ? "Bring it back" : "Provider outage" : `Kill one ${bdOne(n)}`, off: user || n.kind === "breaker" || dead && n.kind !== "ext", run: () => dead ? bdHeal(n) : bdKill(n) },
    { label: "Bring all back", off: !n.down, run: () => bdHeal(n) },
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
  const p = Rig3.toFlat(bd.R, cx, cy);
  bdMenu(cx, cy, [
    { label: "Add a part here…", run: () => bdPartMenu(cx, cy, { x: p.x, y: p.y }) },
    { label: "Select all", key: "Ctrl A", run: () => bdSelectMany(bd.B.nodes.map((n) => n.id)) },
    { label: "Tidy the layout", run: () => bdTidy() },
    "-",
    { label: "Undo", key: "Ctrl Z", off: !bd.undo.length, run: bdUndo },
    { label: "Redo", key: "Ctrl Shift Z", off: !bd.redo.length, run: bdRedo },
    "-",
    { label: "Fit to view", key: "0", run: () => Rig3.setView(bd.R, bd.R.base) }
  ]);
}
function bdEditBind() {
  const R = bd.R, rig = $3("#bd-rig");
  $3("#bd-undo").onclick = bdUndo;
  $3("#bd-redo").onclick = bdRedo;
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
    Rig3.tipHide(R);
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
  const m = $3("#bd-menu");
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
  if ($3("#bd-menu") || $3("#ws-keysbox")) return;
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
import { RIG_KINDS as RIG_KINDS4, RIG_TIMEOUT, RigModel, rigFmt as rigFmt4, rigTopo } from "lr-shell";
var CH_COMPUTE = ["web", "app", "worker"];
var CH_STORE = ["sql", "nosql", "blob"];
var CH_MANAGED = ["dns", "cdn", "blob", "ext"];
var CH_SLOW = ["sql", "nosql", "blob", "search", "ext"];
var CH_SCEN = {
  normal: { name: "Normal traffic", secs: 10, line: (T) => `${rigFmt4.rps(T.rps)} requests a second, steady.`, at(t, D, T) {
    D.rps = T.rps;
  } },
  peak: { name: "Peak traffic", secs: 10, line: (T) => `The daily peak: ${rigFmt4.rps(T.peak)} requests a second, steady.`, at(t, D, T) {
    D.rps = T.peak;
  } },
  spike: {
    name: "Sudden spike",
    secs: 60,
    line: (T) => `Traffic jumps from ${rigFmt4.rps(T.rps)} to ${rigFmt4.rps(T.spike)} a second in 5 seconds, holds for 30, then falls back.`,
    at(t, D, T) {
      D.rps = t < 5 ? T.rps : t < 10 ? T.rps + (T.spike - T.rps) * (t - 5) / 5 : t < 40 ? T.spike : T.rps;
    }
  },
  cold: {
    name: "Cold cache",
    secs: 40,
    line: (T) => `Every cache and CDN restarts empty at ${rigFmt4.rps(T.rps)} a second; hit rates climb back as keys return.`,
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
    line: (T) => `One instance of every web, app and worker group dies at ${rigFmt4.rps(T.rps)} a second. A group of one is gone entirely.`,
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
    line: (T) => `For 30 seconds every queue consumer runs at half speed (a slow downstream API), at ${rigFmt4.rps(T.rps)} a second. Then it recovers.`,
    at(t, D, T) {
      D.rps = T.rps;
      if (t < 5 || t >= 35) return;
      const cons = new Set(D.edges.filter(([a]) => D.nodes.some((n) => n.id === a && (n.kind === "queue" || n.kind === "kafka"))).map((e) => e[1]));
      D.nodes.forEach((n) => {
        if (cons.has(n.id)) n.cap = (n._cap0 || RIG_KINDS4[n.kind].cap) * 0.5;
      });
    }
  },
  viral: {
    name: "Viral moment",
    secs: 40,
    line: (T) => `At 5 s one item goes viral: for 30 seconds ${Math.round((T.viral || 0) * 100)}% of all traffic to sharded stores and cache clusters is for that one key (normally ${Math.round((T.hot || 0) * 100)}%), at ${rigFmt4.rps(T.rps)} a second.`,
    at(t, D, T) {
      D.rps = T.rps;
      D.hot = t >= 5 && t < 35 ? T.viral || 0 : T.hot || 0;
    }
  },
  authfail: {
    name: "Auth service outage",
    secs: 40,
    line: (T) => `Every auth service is down from 5 s to 25 s, at ${rigFmt4.rps(T.rps)} a second. Requests that must be checked there fail; requests carrying a signed token do not need it.`,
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
    line: (T) => `Every outside API stops answering from 5 s to 25 s, at ${rigFmt4.rps(T.rps)} a second: calls to it hang until the 2 s timeout unless a circuit breaker answers first.`,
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
    line: (T) => `Every search index is down from 5 s to 25 s, at ${rigFmt4.rps(T.rps)} a second. Then it comes back and must catch up.`,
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
    line: (T) => `Every database, search index, object store and outside API takes five times longer per request, at ${rigFmt4.rps(T.rps)} a second.`,
    at(t, D, T) {
      D.rps = T.rps;
      D.nodes.forEach((n) => {
        if (CH_SLOW.includes(n.kind)) n.ms = RIG_KINDS4[n.kind].ms * 5;
      });
    }
  }
};
CH_SCEN.flow = {
  name: "Does it work?",
  secs: 3,
  line: (T) => `A light load first, ${rigFmt4.rps(chLight(T))} requests a second: every request must reach your design, get an answer, and do the jobs this challenge needs, before speed, availability, busy-ness or cost are judged.`,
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
      const cap = D.edges.filter((e) => e[0] === qn.id).map((e) => D.nodes.find((n) => n.id === e[1])).filter(Boolean).reduce((s, c) => s + (chPaused(D, c) ? 0 : (c.cap || RIG_KINDS4[c.kind].cap) * Math.max(0, (c.n || 1) - (c.down || 0))), 0);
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
var CH_UNITS = { flow_in: (v) => rigFmt4.rps(v) + "/s", flow_unanswered: (v) => v < 0.01 ? "none" : rigFmt4.rps(v) + "/s unanswered", reach_keep: (v) => rigFmt4.rps(v) + "/s", avail: (v) => v >= 99.995 ? "100%" : Math.floor(v * 100) / 100 + "%", p95: (v) => rigFmt4.ms(v), p99: (v) => rigFmt4.ms(v), err: (v) => rigFmt4.pct(v), cost: (v) => rigFmt4.usd(v) + "/mo", depth_max: (v) => Math.round(v).toLocaleString("en-US") + " jobs", drain_s: (v) => v === Infinity ? "never" : Math.round(v) + " s", stream_lag: (v) => Math.round(v) + " s" };
function chFmt(metric, v) {
  if (CH_UNITS[metric]) return CH_UNITS[metric](v);
  if (metric.startsWith("util:")) return v >= 9 ? "down" : Math.round(v * 100) + "%";
  if (metric.startsWith("reach:")) return rigFmt4.rps(v) + "/s";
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
import { $ as $5, RM as RM2, esc as esc5, store as store3 } from "lr-shell";
import { lrSteps } from "lr-shell";
import { lrHas as lrHas2, lrWith as lrWith2 } from "lr-shell";
import { lrTabOf, mode as mode3, setMode as setMode2 } from "lr-shell";
import { pd as pd2, toast as toast4 } from "lr-shell";
import { tnAskAbout } from "lr-shell";
import { CH_LEVELS, chJSON as chJSON2, chKey as chKey2, chLevelName, chP as chP2 } from "lr-shell";
import { routeSync as routeSync2 } from "lr-shell";
import { RIG_KINDS as RIG_KINDS5, Rig as Rig4, RigModel as RigModel2, rigFmt as rigFmt6 } from "lr-shell";

// src/js/24e-challenge-modes.js
import { $ as $4, RM, esc as esc4, store as store2 } from "lr-shell";
import { lrHas, lrWith } from "lr-shell";
import { mode as mode2, setMode } from "lr-shell";
import { pd, toast as toast3 } from "lr-shell";
import { CH_DAILY_D, CH_DAILY_KEY, CH_IVLOG, chDailyLog, chJSON, chKey, chP } from "lr-shell";
import { routeSync } from "lr-shell";
import { rigFmt as rigFmt5 } from "lr-shell";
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
  const C = bd.ch, iv = C && chP(C.id).iv, el = $4("#ch-clock");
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
  const tt = $4("#ch-tests");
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
  const g = $4("#ch-ivgo");
  if (g) g.onclick = chIvStart;
  const d = $4("#ch-ivdone");
  if (d) d.onclick = () => chIvFinish(false);
  const q = $4("#ch-ivquit");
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
    <div><dt>Test runs before the end</dt><dd class="tnum">${r.runs} of ${CH_IV_RUNS}</dd></div><div><dt>Monthly cost</dt><dd class="tnum">${rigFmt5.usd(r.cost)}</dd></div></dl>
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
  const steps = `<ol class="ch-path">${st.map((x, i) => `<li class="${x.run ? x.ok === x.n ? "p-ok" : "p-no" : ""}${i === cur ? " p-cur" : ""}"><span class="ch-pi">${x.run && x.ok === x.n ? CH_TICK : i + 1}</span><span>${esc4(CH_SCEN[x.s].name)}<em class="tnum">${x.run ? `${x.ok}/${x.n}` : `${x.n} test${x.n > 1 ? "s" : ""}`}</em></span></li>`).join("")}</ol>`;
  if (!E) return `<div class="ch-guide">${steps}<p><b>Start with “${esc4(CH_SCEN[scens[0]].name)}”</b> ${esc4(CH_SCEN[scens[0]].line(C.traffic))} Build until you think it holds, then run the tests.</p></div>`;
  if (cur < 0) return `<div class="ch-guide">${steps}<p><b>Every scenario passes.</b> Compare with the reference to see another way, or try it in Interview mode.</p></div>`;
  const c = E.checks.find((x) => x.scen === st[cur].s && !x.pass), k = chP(C.id).hints || 0;
  return `<div class="ch-guide">${steps}<p><b>Next: ${esc4(chSent(CH_SCEN[c.scen].name))}</b> “${esc4(c.label)}” measured <span class="tnum">${esc4(chFmt(c.metric, c.measured))}</span> and needs ${esc4(chFmtTarget(c))}. ${esc4(c.fix)}</p>
    <span class="ch-tlb"><button type="button" class="ch-tl-b" data-play="${c.scen}">Watch this run on your canvas</button>${k < C.hints.length ? `<button type="button" class="ch-tl-b" id="ch-ghint">Still stuck? Hint ${k + 1} of ${C.hints.length}</button>` : ""}</span></div>`;
}
function chGuideBind() {
  const h = $4("#ch-ghint");
  if (!h) return;
  h.onclick = () => {
    const C = bd.ch;
    chSetP(C.id, (p) => {
      p.hints = Math.min(C.hints.length, (p.hints || 0) + 1);
    });
    bd.chTab = "hints";
    document.querySelectorAll("#build [data-bt]").forEach((x) => x.setAttribute("aria-selected", x.dataset.bt === "hints"));
    $4("#ch-bp").innerHTML = chBrief("hints");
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
  if (C._b && !lrHas(C._b)) return lrWith(C._b, chDailyOpen);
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
  return `<div class="ch-daily-b${r.solved ? " ok" : ""}"><p><b>${r.solved ? "Fixed." : "Someone built this, and it breaks."}</b> ${r.solved ? `Every test passes after ${r.runs} run${r.runs === 1 ? "" : "s"}. A new broken design arrives tomorrow.` : `The design on the canvas is “${esc4(bad.name)}”. Run the tests to see what fails, watch the failing run on your canvas, then change the design until every test passes.`}</p>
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
  return `<section class="ch-daily" aria-label="Daily fix"><div><p class="al-eye">Daily fix · ${esc4(pd.fmt(T))}</p><h2>${esc4(C.title)}</h2>
    <p>${r.solved ? `Fixed in ${r.runs} run${r.runs === 1 ? "" : "s"}. Come back tomorrow for another broken design.` : `A broken design is waiting: “${esc4(C.bad[P.bad].name)}”. Find what fails under the challenge's tests and fix it.`}</p></div>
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
  return `<div class="ch-orig"><b>Reported in interviews by candidates</b><ul>${R.map((r) => `<li><span class="ch-co">${esc5(r.company)}</span> ${esc5(r.asked)} <span class="ch-own">(in our words)</span> · <a href="${esc5(r.url)}" target="_blank" rel="noopener">${esc5(r.source)}</a>${r.date ? `, ${esc5(r.date)}` : ""} · ${esc5(conf[r.confidence] || r.confidence)}</li>`).join("")}</ul>
    <p>These are candidates' own accounts, collected by the source named and checked by us on ${esc5(R[0].verified || "")}. They are not questions confirmed or published by the company, and the company did not write, review or endorse this challenge. The brief, numbers, tests and reference here are written independently for Learners Room.</p>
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
  return pick(all.filter((C) => C.lessons[0] === key)) || pick(all);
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
  if (C._b && !lrHas2(C._b)) return lrWith2(C._b, () => chOpen(id));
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
    bd.B = bdLoad() || bdFirst();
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
  const v = sub === "challenges" ? "lib" : "free", ai = sub === "ai", other = v === "free" && !!bd.ai !== ai;
  if (other) {
    bdStop();
    chReset();
    bd.ai = ai;
    if (!bd.ch) bd.B = null;
  }
  if (bd.ch || bd.view !== v || other) {
    bdStop();
    if (bd.ch) {
      chReset();
      bd.ch = null;
      bd.daily = null;
      bd.B = bdLoad() || bdFirst();
      bd.B.rpsBase = bd.B.rps;
    }
    bd.view = v;
    renderBuild();
  }
  lrTabOf("build");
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
  return `<li><button type="button" data-ch="${C.id}">${chDot(C.id)}<span class="ch-rt"><span class="ix-t">${esc5(C.title)}${C.source === "lesson" ? '<span class="ix-tag">after a lesson</span>' : ""}</span><span class="ch-rm">${meta}</span></span>${p.best ? `<span class="ch-best tnum">${p.best}/${p.total} tests</span>` : ""}<span class="ch-min tnum">${C.minutes} min</span><span class="ix-lv ${C.level}">${ln}</span></button></li>`;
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
    return `<section class="ix-group"><h2>${ln}<span class="tnum">${ps.filter((C) => chP2(C.id).solved).length}/${ps.length}</span></h2><ol class="ix-rows ch-rows">${ps.map((C) => chRow(C, `${chCompanies(C).length ? `<span class="ch-rep">Reported: ${esc5(chCompanies(C).join(", "))}</span> · ` : ""}${esc5((C.topics || []).join(" · "))}`)).join("")}</ol></section>`;
  }).join("");
}
function chLibByCompany(rows) {
  const cos = chCoList().filter(([c]) => chf.co === "all" || chf.co === c);
  const part = (key, name, ps, sub, meta) => {
    if (!ps.length) return "";
    const P = chProgLine(ps);
    return `<section class="ix-group ch-co-g" data-co="${esc5(key)}"><h2>${esc5(name)}${P.html}</h2><p class="ch-co-sub">${sub}</p>
      <div class="ds-bar ch-co-bar" role="img" aria-label="${P.d} of ${ps.length} passed"><i style="width:${Math.round(100 * P.d / ps.length)}%"></i></div>
      <ol class="ix-rows ch-rows">${ps.map((C) => chRow(C, meta(C))).join("")}</ol></section>`;
  };
  const out = cos.map(([co]) => {
    const ps = rows.filter((C) => chCompanies(C).includes(co));
    return part(co, co, ps, `${ps.length} ${ps.length === 1 ? "question" : "questions"} that candidates say they were asked at ${esc5(co)}, in our words. Each one names its source; none is confirmed by ${esc5(co)}.`, (C) => {
      const r = (C.reported || []).filter((x) => x.company === co);
      return r.map((x) => `<span class="ch-asked">${esc5(x.asked)}</span> <span class="ch-conf c-${esc5(x.confidence)}">${esc5(CH_CONF[x.confidence] || x.confidence)}</span>`).join(" · ");
    });
  }).join("");
  const gen = chf.co === "all" || chf.co === "general" ? part(
    "general",
    "General practice",
    rows.filter((C) => !chCompanies(C).length),
    "Written for Learners Room. No report links these to a particular company.",
    (C) => esc5((C.topics || []).join(" · "))
  ) : "";
  return out + gen;
}
function chRenderLib(box) {
  const done = CH_DATA.filter((C) => chP2(C.id).solved).length, rows = chRows();
  const seg = (key, opts, label) => `<div class="seg" role="radiogroup" aria-label="${label}" style="grid-template-columns:repeat(${opts.length},auto)">${opts.map(([v, l]) => `<button type="button" role="radio" data-f="${key}" data-v="${v}" aria-checked="${chf[key] === v}">${l}</button>`).join("")}</div>`;
  const chips = (key, opts, label) => `<div class="ch-fg" role="group" aria-label="${label}"><span class="ch-fl">${label}</span><span class="ch-fo">${opts.map(([v, l, n]) => `<button type="button" class="chip" data-fc="${key}" data-v="${esc5(v)}" aria-pressed="${key === "cc" ? chf.cc.includes(v) : chf[key] === v}">${esc5(l)}${n != null ? ` <span class="tnum">${n}</span>` : ""}</button>`).join("")}</span></div>`;
  const cos = chCoList(), more = chMoreCount(), cnt = rows.length;
  const levels = CH_LEVELS.filter(([l]) => CH_DATA.some((C) => C.level === l));
  box.innerHTML = `<div class="bd-in ch-lib">
    <header class="bd-head"><div><p class="al-eye">System design</p><h1>Interview challenges</h1>
      <p class="bd-lede">Each challenge gives you a brief, real numbers and an empty canvas. Build the system, then run the tests: your design is sent through normal traffic, peaks, spikes and failures, and every requirement is measured. Any architecture that meets the numbers passes.</p></div></header>
    <div class="ds-prog"><div class="ds-prog-t"><b class="tnum">${done}</b> of ${CH_DATA.length} passed<span>· results come from running your own design, step by step</span></div><div class="ds-bar"><i style="width:${Math.round(100 * done / CH_DATA.length)}%"></i></div></div>
    ${chDailyCard()}
    <div class="ch-view">${seg("view", [["all", "By difficulty"], ["co", "By company"]], "Group challenges")}</div>
    <div class="ix-filters ch-filters"><div class="ix-frow"><label class="ds-search"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input type="search" id="ch-q" placeholder="Find a challenge or topic" value="${esc5(chf.q)}" autocomplete="off" aria-label="Find a challenge"></label>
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
  box.querySelectorAll("[data-ch]").forEach((b) => b.onclick = () => chOpen(b.dataset.ch));
  const dg = $5("#ch-dgo");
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
  $5("#ch-more").onclick = () => {
    chf.more = !chf.more;
    chRenderLib(box);
    $5("#ch-more").focus();
  };
  const cl = $5("#ch-clear");
  if (cl) cl.onclick = () => {
    Object.assign(chf, { lvl: "all", st: "all", src: "all", q: "", co: "all", time: "all", exp: "all", cc: [] });
    chRenderLib(box);
  };
  const qi = $5("#ch-q");
  qi.oninput = () => {
    chf.q = qi.value;
    const pos = qi.selectionStart;
    chRenderLib(box);
    const n = $5("#ch-q");
    n.focus();
    n.setSelectionRange(pos, pos);
  };
}
var CH_BTABS = [["problem", "Problem"], ["req", "Requirements"], ["nums", "Numbers"], ["tests", "How it is tested"], ["hints", "Hints"]];
function chHead() {
  const C = bd.ch, ls = chLessons(C);
  const iv = bd.chMode === "interview", ivOn = iv && !!chP2(C.id).iv, runs = ivOn ? CH_IV_RUNS - (chP2(C.id).iv.runs || 0) : 1;
  return `<div class="ch-top"><button type="button" class="ch-back" id="ch-back"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>All challenges</button></div>
    <header class="bd-head ch-head"><div><p class="al-eye">${bd.daily ? `Daily fix · ${esc5(pd2.fmt(bd.daily.date))}` : "Interview challenge"} · ${chLevelName(C.level)} · about ${C.minutes} min${chCompanies(C).length ? ` · reported at ${esc5(chListWords(chCompanies(C)))}` : ""}</p><h1>${esc5(C.title)}</h1>
      ${ls.length ? `<p class="ch-ls">Background: ${ls.map((L) => `<button type="button" class="ch-l" data-lesson="${esc5(L.id)}">${esc5(L.title)}</button>`).join(", ")}</p>` : ""}</div>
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
  if (tab === "req") return `<div class="ch-cols"><div><h3>Functional</h3><ul>${C.functional.map((t) => `<li>${esc5(t)}</li>`).join("")}</ul></div><div><h3>Non-functional</h3><ul>${C.nonfunctional.map((t) => `<li>${esc5(t)}</li>`).join("")}</ul></div></div>`;
  if (tab === "nums") {
    const row = (k, v) => `<div><dt>${esc5(k)}</dt><dd>${v}</dd></div>`;
    return `<dl class="ch-nums">${row("Normal traffic", rigFmt6.rps(T.rps) + " requests/s")}${row("Daily peak", rigFmt6.rps(T.peak) + " requests/s")}${row("Spike", rigFmt6.rps(T.spike) + " requests/s")}
      ${row("Reads : writes", `${Math.round(T.reads * 100)} : ${Math.round((1 - T.reads) * 100)}`)}${row("Latency target", `p95 ≤ ${rigFmt6.ms(T.p95)}, p99 ≤ ${rigFmt6.ms(T.p99)}`)}${row("Availability", esc5(T.availability))}${row("Budget", rigFmt6.usd(T.budget) + " a month")}</dl>
      <p class="ch-store"><b>Storage.</b> ${esc5(T.storage)}</p>${chShape(T)}`;
  }
  if (tab === "tests") {
    const by = chScens(C).map((s) => ({ s, S: CH_SCEN[s], cs: chChecks(C).filter((c) => c.scen === s) }));
    return `<p class="bd-muted">Your design is run through ${by.length} scenario${by.length > 1 ? "s" : ""}, one second at a time. Each test reads a number from that run and compares it with the target.</p>
      <ol class="ch-scl">${by.map((g) => `<li><b>${esc5(g.S.name)}</b><span>${esc5(g.S.line(T))}</span><ul>${g.cs.map((c) => `<li>${esc5(c.label)} <em class="tnum">${esc5(chFmtTarget(c))}</em></li>`).join("")}</ul></li>`).join("")}</ol>
      <p class="ch-lim"><b>What the simulator leaves out.</b> ${esc5(C.limits)} ${esc5(CH_UNSUPPORTED.region)}</p>`;
  }
  if (tab === "hints" && bd.chMode === "interview") return '<p class="bd-muted">Hints are closed in Interview mode, as they would be in the room. Switch to Guided to use them; your interview canvas is kept.</p>';
  if (tab === "hints") {
    const k = Math.min(chP2(C.id).hints || 0, C.hints.length);
    return `<p class="bd-muted">Each hint goes one step further. Interviewers notice how much help you needed, so try the next step on the canvas before opening another.</p>
      ${k ? `<ol class="ch-hl">${C.hints.slice(0, k).map((h) => `<li>${esc5(h)}</li>`).join("")}</ol>` : ""}
      ${k < C.hints.length ? `<button type="button" class="btn sm" id="ch-hint">Show hint ${k + 1} of ${C.hints.length}</button>` : '<p class="bd-muted">That was the last hint. The reference design, under the tests, shows a full answer.</p>'}`;
  }
  return `<p class="ch-bt">${esc5(C.brief)}</p>${chOrigin(C)}<p class="bd-muted">${bd.daily ? "The canvas starts with the broken design. Change, resize, add or remove parts and wires, and run the tests as often as you like." : bd.chMode === "interview" ? `Start from Users: drag parts in from the left, connect them and size them. You can run the tests ${CH_IV_RUNS} times before you finish, so say to yourself what you expect before each run.` : "Start from Users: drag parts in from the left, connect them, size them, and press Run the tests when you think the design meets the brief. You can run as often as you like."}</p>`;
}
function chBriefBind() {
  const C = bd.ch;
  document.querySelectorAll("#build [data-bt]").forEach((b) => b.onclick = () => {
    bd.chTab = b.dataset.bt;
    document.querySelectorAll("#build [data-bt]").forEach((x) => x.setAttribute("aria-selected", x === b));
    $5("#ch-bp").innerHTML = chBrief(bd.chTab);
    chBriefBind();
  });
  const h = $5("#ch-hint");
  if (h) h.onclick = () => {
    chSetP(C.id, (p) => {
      p.hints = Math.min(C.hints.length, (p.hints || 0) + 1);
    });
    $5("#ch-bp").innerHTML = chBrief("hints");
    const t = document.querySelector('#build [data-bt="hints"] .tnum');
    if (t) t.textContent = `${chP2(C.id).hints}/${C.hints.length}`;
    chBriefBind();
    const n = $5("#ch-hint") || $5("#ch-bp");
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
    const t = $5("#ch-tests");
    if (t) t.scrollIntoView({ behavior: RM2 ? "auto" : "smooth", block: "start" });
    return;
  }
  if (bd.chMode === "interview") {
    chSetP(C.id, (p) => {
      if (p.iv) p.iv.runs = (p.iv.runs || 0) + 1;
    });
    renderBuild();
    const t = $5("#ch-tests");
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
  const tt = $5("#ch-tests");
  if (tt) tt.scrollIntoView({ behavior: RM2 ? "auto" : "smooth", block: "start" });
}
function chStale() {
  const el = $5("#ch-stale");
  if (el && bd.chRes) el.hidden = chSig(chDesign()) === bd.chRes.sig;
}
function chTestsPanel() {
  return `<div class="bd-panel ch-tests" id="ch-tests"><div class="bd-rh"><h3>Tests</h3><button type="button" class="btn sm" id="ch-run2">Run the tests</button></div><div id="ch-res" aria-live="polite">${chResHtml()}</div></div><div class="bd-panel ch-refp" id="ch-ref">${chRefHtml()}</div>`;
}
function chResHtml() {
  const C = bd.ch, p = chP2(C.id), R = bd.chRes;
  if (bd.chBusy) {
    const b = bd.chBusy;
    return `<div class="ch-busy"><b>Running ${esc5(b.name)}</b><span class="tnum">scenario ${b.i + 1} of ${b.n}</span><i style="--w:${Math.round(100 * b.i / b.n)}%"></i></div>`;
  }
  const guide = bd.chMode !== "interview" ? chPath(C, R && R.E) : "";
  if (bd.chMode === "interview" && !chP2(C.id).iv && !bd.chIvRep) return `<p class="bd-muted">Start the clock above to begin. ${chChecks(C).length} tests in ${chScens(C).length} scenarios will run on your final design.</p>`;
  if (!R) return `${guide}<p class="bd-muted">${chChecks(C).length} tests in ${chScens(C).length} scenarios. Open “How it is tested” in the brief to see each one.${p.runs ? ` Your best so far: ${p.best} of ${p.total} tests${p.solved ? ", all passing" : ""}.` : ""}</p>
    <ul class="ch-cl">${chChecks(C).map((c) => `<li class="c-wait"><span class="ch-ci" aria-hidden="true"></span><span class="ch-cb"><b>${esc5(c.label)}</b><em>${esc5(CH_SCEN[c.scen].name)} · needs ${esc5(chFmtTarget(c))}</em></span></li>`).join("")}</ul>${chHow()}`;
  const E = R.E;
  return `${chIvReport()}${guide}<p class="ch-sum ${E.ok ? "ok" : "no"}"><b class="tnum">${E.passed} of ${E.total}</b> tests pass${E.ok ? ". Your design meets every requirement the simulator checks." : E.broken ? ". Your design does not work yet at light traffic, so speed, availability and cost are not judged. Fix the first failing test." : "."}</p>
    <p class="ch-stale" id="ch-stale" hidden>Your design has changed since this run. Run the tests again to check it.</p>
    <ul class="ch-cl">${E.checks.map((c, i) => `<li class="${c.pass ? "c-ok" : c.blocked ? "c-wait" : "c-no"}"><span class="ch-ci"${c.blocked ? ' aria-hidden="true"' : ""}>${c.pass ? CH_TICK : c.blocked ? "" : CH_CROSS}</span><span class="ch-cb"><b>${esc5(c.label)}</b><em>${esc5(CH_SCEN[c.scen].name)} · ${c.blocked ? `not judged yet: your design must work first (needs ${esc5(chFmtTarget(c))})` : `measured <span class="tnum">${esc5(chFmt(c.metric, c.measured))}</span>, needs ${esc5(chFmtTarget(c))}`}</em>${c.pass || c.blocked ? "" : `<span class="ch-fix">${esc5(c.fix)}</span>`}
      <span class="ch-tlb"><button type="button" class="ch-tl-b" data-play="${c.scen}">Watch it on your canvas</button><button type="button" class="ch-tl-b" data-tl="${i}" aria-expanded="false">Show the chart</button></span><span class="ch-tl" id="ch-tl-${i}" hidden></span></span></li>`).join("")}</ul>
    <div class="ch-assess"><h4>Assessment</h4><ul>${chAssess(C, E, R.D).map((t) => `<li>${t}</li>`).join("")}</ul></div>${chHow()}`;
}
function chHow() {
  return `<p class="ch-disc">These are educational estimates from a simple, stated model, meant for comparing designs. They are not measurements of real systems.</p>
    <details class="op-model"><summary>How tests are run</summary><p>Time moves in one-second steps. Each step sets the traffic and any failure for that second, sends the requests along your wires with the same model as the playground (capacity per instance, waiting time that grows as 1 ÷ (1 − utilisation), latency percentiles from 2,000 sampled requests, a 2-second timeout), and carries queue backlogs into the next second. A request that stops at a part which only passes traffic on (Users, DNS, a load balancer, a gateway, a firewall or a rate limiter with nothing behind it) never gets an answer, so it counts as failed and timed out. Availability is requests answered ÷ requests sent over the whole scenario; latency and failure checks use the worst second. Cost is the monthly list price the model assumes for every instance. The same design always gets the same result.</p><p>Some hard challenges add a traffic shape, listed under Numbers. <b>Hottest key</b>: keys are hashed to shards (or to nodes of a NoSQL or Redis cluster), so the one holding the hot key gets that share plus its even part of the rest, and fills first; usable capacity is total ÷ (units × hot share + 1 − hot share). Read replicas multiply it and a CDN is not affected. <b>Fan-out</b>: every write a server sends to a database or cache becomes that many writes; writes put on a queue are copied by the worker that takes them. <b>Scatter reads</b>: every read asks every shard, so read capacity does not grow with shards and a read waits for the slowest one.</p><p>${esc5(CH_UNSUPPORTED.region)}</p></details>`;
}
function chAssess(C, E, D) {
  const out = [], T = C.traffic, nm = (n) => esc5(n.label || RIG_KINDS5[n.kind].name) + ((n.n || 1) > 1 ? ` ×${n.n}` : "");
  const failS = [...new Set(E.checks.filter((c) => !c.pass).map((c) => c.scen))];
  failS.forEach((s) => {
    const run = E.runs[s], bl = chBlame(run), S = CH_SCEN[s];
    if (!bl.length) {
      out.push(`<b>${esc5(S.name)}:</b> no part was overloaded or down at the end, so the failing test is about the shape of the design. Read its hint above.`);
      return;
    }
    out.push(`<b>${esc5(S.name)}:</b> ` + bl.map((x) => x.lost ? `${x.n.kind === "client" ? "Users are not connected to anything, so" : nm(x.n) + " has nothing behind it, so"} about ${rigFmt6.rps(x.lost)} requests a second get no answer` : x.u >= 9 ? `${nm(x.n)} was down` : `${nm(x.n)} reached ${Math.round(x.u * 100)}% busy${x.failed > 0.5 ? ` and dropped about ${rigFmt6.rps(x.failed)} requests a second` : ""}`).join("; ") + ".");
  });
  const base = E.runs.normal || E.runs[Object.keys(E.runs)[0]], fl = chFlows(base.D, T, base.M);
  const has = (k) => D.nodes.some((n) => n.kind === k);
  if (has("cache") || has("cdn")) out.push(`Caches and CDNs answer ${Math.round(fl.reads_cached * 100)}% of reads, so ${rigFmt6.rps(base.M.rps * T.reads * (1 - fl.reads_cached))} reads a second go further in.`);
  else if (T.reads >= 0.9) out.push(`Nothing caches reads, and ${Math.round(T.reads * 100)}% of traffic is reads: every one reaches a database or store.`);
  out.push(`${Math.round(fl.writes_stored * 100)}% of writes reach durable storage${fl.writes_queued > 0.01 ? `, ${Math.round(fl.writes_queued * 100)}% through a queue or log` : ""}.`);
  if (has("ratelimit")) out.push(`${Math.round(fl.guarded * 100)}% of the traffic reaching web and app servers has passed a rate limiter.`);
  const pk = E.runs.peak;
  if (pk) {
    const top = D.nodes.filter((n) => n.kind !== "client" && n.kind !== "monitor").map((n) => [n, pk.peakU[n.id] || 0]).sort((a, b) => b[1] - a[1])[0];
    if (top && top[1] >= 0.01) out.push(`Busiest part at the peak: ${nm(top[0])} at ${top[1] >= 9 ? "down" : Math.round(top[1] * 100) + "%"}.`);
  }
  out.push(`Cost: ${rigFmt6.usd(base.cost)} a month, ${Math.round(100 * base.cost / T.budget)}% of the ${rigFmt6.usd(T.budget)} budget.`);
  return out;
}
function chTimeline(run, c) {
  const L = run.line, W = 520, H = 120, n = L.length, x = (i) => 26 + i * (W - 36) / Math.max(1, n - 1);
  const maxR = Math.max(...L.map((l) => l.rps), 1), maxP = Math.max(300, ...L.map((l) => Math.min(3e3, l.p95)));
  const path = (f, max) => L.map((l, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + (H - 16 - Math.min(1, f(l) / max) * (H - 26)).toFixed(1)).join("");
  const lim = c.metric === "p95" || c.metric === "p99" ? `<line class="ch-lim-l" x1="26" x2="${W - 10}" y1="${(H - 16 - Math.min(1, c.value / maxP) * (H - 26)).toFixed(1)}" y2="${(H - 16 - Math.min(1, c.value / maxP) * (H - 26)).toFixed(1)}"/>` : "";
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc5(CH_SCEN[run.scen].name)}, second by second"><path class="bd-c-rps" d="${path((l) => l.rps, maxR)}"/><path class="bd-c-p95" d="${path((l) => Math.min(3e3, l.p95), maxP)}"/><path class="bd-c-err" d="${path((l) => l.err, 100)}"/>${lim}<line class="bd-c-ax" x1="26" x2="${W - 10}" y1="${H - 16}" y2="${H - 16}"/></svg>
    <span class="bd-leg"><span class="rps"></span>traffic (up to ${rigFmt6.rps(maxR)}/s) <span class="p95"></span>p95 (up to ${rigFmt6.ms(maxP)}) <span class="err"></span>failed (0–100%) · ${n} s</span>`;
}
function chPaintRes() {
  const el = $5("#ch-res");
  if (!el) return;
  el.innerHTML = chResHtml();
  const iv = bd.chMode === "interview" ? chP2(bd.ch.id).iv : null, left = iv ? CH_IV_RUNS - (iv.runs || 0) : 1, ivOff = bd.chMode === "interview" && !iv;
  ["#ch-run", "#ch-run2"].forEach((s) => {
    const b = $5(s);
    if (b) {
      b.hidden = ivOff;
      b.disabled = !!bd.chBusy || left <= 0;
      b.textContent = bd.chBusy ? "Running…" : left <= 0 ? "No test runs left" : iv ? `Run the tests (${left} left)` : "Run the tests";
    }
  });
  el.querySelectorAll("[data-tl]").forEach((b) => b.onclick = () => {
    const i = +b.dataset.tl, box = $5("#ch-tl-" + i), c = bd.chRes.E.checks[i], open = box.hidden;
    if (open && !box.innerHTML) box.innerHTML = chTimeline(bd.chRes.E.runs[c.scen], c);
    box.hidden = !open;
    b.setAttribute("aria-expanded", open);
    b.textContent = open ? "Hide the chart" : "Show the chart";
  });
  el.querySelectorAll("[data-play]").forEach((b) => b.onclick = () => chPlay(b.dataset.play));
  const k = $5("#ch-ivkeep");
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
    <p>${esc5(R.summary)}</p>
    <div class="ch-ref-rig" id="ch-ref-rig"></div>
    <div class="ch-flow" id="ch-flow"></div>
    <div id="ch-cmp"></div>
    <div class="ch-cols"><div><h3>Why it is built this way</h3><ul>${R.decisions.map((t) => `<li>${esc5(t)}</li>`).join("")}</ul></div><div><h3>Trade-offs to discuss</h3><ul>${R.tradeoffs.map((t) => `<li>${esc5(t)}</li>`).join("")}</ul></div></div>
    <p class="bd-muted">This is one good answer, not the only one. Your design passes on its own numbers, whatever shape it takes.</p>`;
}
function chRefBind() {
  const s = $5("#ch-ref-show");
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
    $5("#ch-ref").innerHTML = chRefHtml();
    chRefBind();
    chMountRef();
    chPaintRef();
  };
  const h = $5("#ch-ref-hide");
  if (h) h.onclick = () => {
    chStopRef();
    bd.chRef = false;
    $5("#ch-ref").innerHTML = chRefHtml();
    chRefBind();
  };
}
function chStopRef() {
  chFlowStop();
  if (bd.chR) {
    Rig4.stop(bd.chR);
    bd.chR = null;
  }
}
function chMountRef() {
  const C = bd.ch, R = C.reference, host = $5("#ch-ref-rig");
  if (!host) return;
  chStopRef();
  const nodes = R.nodes.map((n) => Object.assign({}, n)), edges = R.edges.map((e) => [...e]);
  const x0 = Math.min(...nodes.map((n) => n.x)), y0 = Math.min(...nodes.map((n) => n.y));
  nodes.forEach((n) => {
    n.x = n.x - x0 + 80;
    n.y = n.y - y0 + 70;
  });
  const w = Math.max(600, Math.max(...nodes.map((n) => n.x)) + 80), h = Math.max(260, Math.max(...nodes.map((n) => n.y)) + 90);
  bd.chR = Rig4.mount(host, { id: "chref", solid: true, w, h, label: "Reference design for " + C.title, nodes, edges, onNode: (id) => {
    const i = R.flow.findIndex((f) => f.node === id);
    if (i >= 0) {
      bd.chStep = i;
      chPaintFlow();
    }
  } });
  Rig4.paint(bd.chR, RigModel2.solve(chSpec({ nodes, edges, rps: C.traffic.rps, reads: C.traffic.reads }, C.traffic)));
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
  const el = $5("#ch-flow"), C = bd.ch;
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
          if (!$5("#ch-flow") || bd.chStep >= bd.ch.reference.flow.length - 1) {
            chFlowStop();
            if ($5("#ch-flow")) chPaintFlow();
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
        return M ? M.label || RIG_KINDS5[M.kind].name : "";
      }
    });
  }
  el.querySelector("p").innerHTML = `<b>${esc5(N ? N.label || RIG_KINDS5[N.kind].name : f.node)}</b>${esc5(f.say)}`;
  bd.chBar.sync({ k: i + 1, n: F.length, playing: !!bd.chPlay, title: esc5(N ? N.label || RIG_KINDS5[N.kind].name : f.node) });
}
function chPaintCmp() {
  const el = $5("#ch-cmp"), C = bd.ch, RE = bd.chRefE;
  if (!el || !RE) return;
  const Y = bd.chRes && bd.chRes.E, cost = (E) => (E.runs.normal || E.runs[Object.keys(E.runs)[0]]).cost;
  const cell = (c) => c ? `<span class="${c.pass ? "ok" : "no"}">${c.pass ? CH_TICK : CH_CROSS}<span class="tnum">${esc5(chFmt(c.metric, c.measured))}</span></span>` : '<span class="bd-muted">not run</span>';
  el.innerHTML = `<table class="ch-cmp"><caption>Your last run next to the reference, on the same tests</caption><thead><tr><th scope="col">Test</th><th scope="col">Yours</th><th scope="col">Reference</th></tr></thead><tbody>
    ${RE.checks.map((c, i) => `<tr><th scope="row">${esc5(c.label)}</th><td>${cell(Y && Y.checks[i])}</td><td>${cell(c)}</td></tr>`).join("")}
    <tr class="ch-cmp-t"><th scope="row">Tests passed · monthly cost</th><td class="tnum">${Y ? `${Y.passed}/${Y.total} · ${rigFmt6.usd(cost(Y))}` : "–"}</td><td class="tnum">${RE.passed}/${RE.total} · ${rigFmt6.usd(cost(RE))}</td></tr></tbody></table>`;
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
  const st = $5("#bd-rig");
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
  Rig4.paint(bd.R, M);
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
  const el = $5("#bd-scenbar");
  if (el) {
    el.hidden = false;
    el.innerHTML = `<b>Test: ${esc5(P.S.name)}</b><span>${esc5(P.S.line(T))}</span><i style="--w:${Math.min(100, (P.t + 1) / P.S.secs * 100).toFixed(1)}%"></i><em>${P.t + 1} s of ${P.S.secs} s · ${rigFmt6.rps(M.rps)}/s · ${rigFmt6.pct(M.errPct)} failed</em>`;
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
  chBriefBind();
  chRefBind();
  chModeBind();
  $5("#ch-back").onclick = () => chLeave("lib");
  document.querySelectorAll("#build [data-lesson]").forEach((b) => b.onclick = () => {
    setMode2("design");
    sdOpen(b.dataset.lesson);
  });
  $5("#ch-run").onclick = () => chRunTests();
  $5("#ch-run2").onclick = () => chRunTests();
  const ask = $5("#ch-coach");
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
    return `- ${n.id}: ${RIG_KINDS5[n.kind].name}${n.label ? ' "' + n.label + '"' : ""}${a.length ? " (" + a.join(", ") + ")" : ""}`;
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
      { id: "users", kind: "client", x: 110, y: 270, label: "Users" },
      { id: "lb", kind: "lb", x: 350, y: 270 },
      { id: "app", kind: "app", x: 610, y: 270, n: 3 },
      { id: "db", kind: "sql", x: 870, y: 270 }
    ],
    edges: [["users", "lb"], ["lb", "app"], ["app", "db"]],
    rps: 2e3
  },
  cached: {
    name: "Read-heavy with a cache",
    note: "A CDN for static files, Redis in front of Postgres, two read replicas.",
    nodes: [
      { id: "users", kind: "client", x: 60, y: 250, label: "Users" },
      { id: "cdn", kind: "cdn", x: 240, y: 250, hit: 0.6 },
      { id: "lb", kind: "lb", x: 420, y: 250 },
      { id: "app", kind: "app", x: 610, y: 250, n: 6 },
      { id: "cache", kind: "cache", x: 725, y: 80, hit: 0.9 },
      { id: "db", kind: "sql", x: 925, y: 200, replicas: 2 }
    ],
    edges: [["users", "cdn"], ["cdn", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"]],
    rps: 8e3
  },
  async: {
    name: "Async jobs",
    note: "Writes become jobs on a queue; workers drain it at their own pace.",
    nodes: [
      { id: "users", kind: "client", x: 60, y: 250, label: "Users" },
      { id: "gw", kind: "gateway", x: 260, y: 250 },
      { id: "app", kind: "app", x: 470, y: 250, n: 4 },
      { id: "q", kind: "queue", x: 690, y: 90 },
      { id: "wk", kind: "worker", x: 920, y: 90, n: 4 },
      { id: "db", kind: "sql", x: 850, y: 370 }
    ],
    edges: [["users", "gw"], ["gw", "app"], ["app", "q"], ["q", "wk"], ["wk", "db"], ["app", "db"]],
    rps: 3e3,
    reads: 0.5
  },
  /* the AI playground's own start (#/build/ai) */
  assistant: {
    name: "AI assistant",
    ai: true,
    note: "A chat product: the app looks up notes in a vector store, then a model on GPU servers writes the answer.",
    nodes: [
      { id: "users", kind: "client", x: 80, y: 260, label: "Users" },
      { id: "gw", kind: "gateway", x: 310, y: 260 },
      { id: "app", kind: "app", x: 550, y: 260, n: 3 },
      { id: "vec", kind: "vector", x: 800, y: 90 },
      { id: "gpu", kind: "gpu", x: 860, y: 370, n: 3 }
    ],
    edges: [["users", "gw"], ["gw", "app"], ["app", "vec"], ["app", "gpu"]],
    rps: 20
  },
  blank: { name: "Empty", note: "Just the users. Add parts from the left.", nodes: [{ id: "users", kind: "client", x: 90, y: 280, label: "Users" }], edges: [], rps: 1e3 }
};
var bdPresetKeys = () => bd.ai ? ["assistant", "starter", "blank"] : ["starter", "cached", "async", "blank"];
var BD_SCENARIOS = {
  flash: {
    name: "Flash sale",
    short: "Flash sale",
    aiLine: "Traffic climbs from 5 to 250 requests a second over 40 seconds, holds for 20, then falls back.",
    line: "Traffic climbs from 1k to 50k requests a second over 40 seconds, holds for 20, then falls back.",
    secs: 70,
    at(t, B) {
      B.rps = (bd.ai && !bd.ch ? 5e-3 : 1) * (t < 5 ? 1e3 : t < 45 ? 1e3 * Math.pow(50, (t - 5) / 40) : t < 65 ? 5e4 : 5e4 - (t - 65) / 5 * 49e3);
    }
  },
  cold: {
    name: "Cold cache",
    short: "Cold cache",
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
    short: "Kill database",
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
    short: "Lose a zone",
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
var bdKey = () => bd.ai ? "lr.build.ai" : "lr.build";
var bdFirst = () => bdPreset(bdPresetKeys()[0]);
function bdLoad() {
  try {
    const s = JSON.parse(store4.get(bdKey()) || "null");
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
  delete c._dead;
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
  store4.set(bdKey(), JSON.stringify({ nodes: B.nodes.map(bdClean), edges: B.edges, rps: B.rpsBase || B.rps, reads: B.reads }));
  bdPresetMark();
}
function bdStop() {
  clearInterval(bd.timer);
  bd.timer = 0;
  bd.chPlay = null;
  bdSizeWatch.disconnect();
  if (bd.R) Rig5.stop(bd.R);
  bd.R = null;
  if (bd.chR) {
    Rig5.stop(bd.chR);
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
    const cap = cons.reduce((s, c) => s + (c.cap || RIG_KINDS6[c.kind].cap) * Math.max(0, (c.n || 1) - (c.down || 0)), 0);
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
    Rig5.paint(bd.R, M);
    chMarkLost(bd.R, M);
  }
  bdNums(M);
  bdScore(M);
  bdServersLive(M);
  bdBarPlace();
  bdChart();
  bdNodeBars(M);
  bdBottleneck(M);
  if (bd.ch) chStale();
  if (bd.scen) bdScenBar();
}
function renderBuild() {
  const box = $6("#build");
  if (!box) return;
  bdStop();
  if (bd.view === "lib") {
    chRenderLib(box);
    return;
  }
  if (!bd.B) {
    bd.B = bdLoad() || bdFirst();
    if (bd.B.reads == null) bd.B.reads = 0.9;
  }
  bd.B.rpsBase = bd.B.rpsBase || bd.B.rps;
  box.innerHTML = `<div class="bd-in${bd.ch ? " ch-on" : ""}">${bd.ch ? chHead() : ""}
    <div class="bd-grid">
      <aside class="bd-pal" aria-label="Parts"><h2>Add a part</h2><p class="bd-pal-s">Drag it onto the floor, or click it</p><input type="search" id="bd-pal-q" class="bd-pal-q" placeholder="Search ${BD_PALETTE.length} parts" aria-label="Search parts" autocomplete="off"><div class="bd-pal-in" id="bd-pal-in">${bdCats().map(([c, ks]) => `<div class="bd-pal-g" data-cat="${esc6(c)}"><h3>${esc6(c)}</h3><div class="bd-pal-r">${ks.map((k) => `<button type="button" class="bd-part" data-add="${k}" draggable="true" aria-label="${esc6(bdTileSay(k))}" title="${esc6(RIG_KINDS6[k].name + ": " + RIG_KINDS6[k].help)}"><svg viewBox="-36 -30 72 60" aria-hidden="true" style="--k:${RIG_KINDS6[k].tint}" class="bd-glyph rig-n">${RIG_GLYPH3[k]}</svg><span>${esc6(BD_TILE[k] || RIG_KINDS6[k].short || RIG_KINDS6[k].name)}</span></button>`).join("")}</div></div>`).join("")}<p class="bd-muted" id="bd-pal-none" hidden></p></div></aside>
      <section class="bd-stage" aria-label="Your design">
        <div class="bd-top"><div class="bd-top-t">${bd.ch ? "" : "<h1>Playground</h1>"}<p class="bd-hint" id="bd-hint"></p></div>
          <div class="bd-tool"><div class="bd-ur" role="group" aria-label="History"><button type="button" class="bd-ib" id="bd-undo" aria-label="Undo" title="Undo (Ctrl Z)" disabled><svg class="ico" viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/></svg></button><button type="button" class="bd-ib" id="bd-redo" aria-label="Redo" title="Redo (Ctrl Shift Z)" disabled><svg class="ico" viewBox="0 0 24 24"><path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 000 11H13"/></svg></button></div><div class="bd-tr" role="group" aria-label="Design">${bdToolButtons()}</div></div>
          ${bd.ch ? "" : `<div class="bd-presets seg-tabs" role="group" aria-label="Start from">${bdPresetKeys().map((k) => `<button type="button" data-preset="${k}" title="${esc6(BD_PRESETS[k].note)}">${esc6(BD_PRESETS[k].name)}</button>`).join("")}</div>`}</div>
        <div class="bd-rig" id="bd-rig"></div>
        <div class="bd-traffic" id="bd-traffic"></div>
      </section>
      <div class="bd-right">
        <section class="bd-card bd-score" id="bd-score" aria-label="How it is doing"></section>
        <aside class="bd-side" id="bd-side" aria-label="Selected part"></aside>
        <section class="bd-card bd-break" id="bd-break" aria-label="Try to break it"></section>
      </div>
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
  box.querySelectorAll("[data-preset]").forEach((b) => b.onclick = () => {
    bdCommit();
    const P = bdPreset(b.dataset.preset);
    bd.B.nodes = P.nodes;
    bd.B.edges = P.edges;
    bd.B.rps = P.rps;
    bd.B.reads = P.reads;
    bd.B.rpsBase = P.rps;
    bd.esel = null;
    bd.sel = null;
    bd.multi = [];
    bd.scen = null;
    bd.hist = [];
    bdSave();
    renderBuild();
    const x = box.querySelector(`[data-preset="${b.dataset.preset}"]`);
    if (x) x.focus({ preventScroll: true });
  });
  bdPresetMark();
  bdEditBind();
  bdToolsBind();
  bdBarBind();
  $6("#bd-review").onclick = () => bdReview();
  box.querySelectorAll("[data-add]").forEach((b) => {
    b.onclick = () => bdAdd(b.dataset.add);
    b.ondragstart = (e) => {
      try {
        e.dataTransfer.setData("text/plain", "add:" + b.dataset.add);
      } catch (x) {
      }
    };
  });
  const rig = $6("#bd-rig");
  rig.ondragover = (e) => e.preventDefault();
  rig.ondrop = (e) => {
    e.preventDefault();
    let d = "";
    try {
      d = e.dataTransfer.getData("text/plain");
    } catch (x) {
    }
    if (d.startsWith("add:")) {
      const p = Rig5.toFlat(bd.R, e.clientX, e.clientY);
      bdAdd(d.slice(4), Math.max(40, Math.min(BD_W - 40, p.x)), Math.max(40, Math.min(BD_H - 70, p.y)));
    }
  };
  bdSizeWatch.disconnect();
  bdSizeWatch.observe(rig);
  bd.timer = setInterval(bdTick, 250);
}
var bdCats = () => bd.ai ? [...BD_CATS].sort((a, b) => (b[0] === "AI") - (a[0] === "AI")) : BD_CATS;
var BD_TILE = { lb: "Balancer", registry: "Registry", ws: "WebSocket", ratelimit: "Rate limit", semcache: "Answers" };
var bdTileSay = (k) => {
  const s = BD_TILE[k] || RIG_KINDS6[k].short, N = RIG_KINDS6[k].name;
  return !s || N.toLowerCase().includes(s.toLowerCase()) ? N : s + ", " + N;
};
function bdPresetMark() {
  const shape = (D) => JSON.stringify([D.nodes.map((n) => {
    const c = bdClean(n);
    delete c.x;
    delete c.y;
    return c;
  }), D.edges]), now = shape(bd.B);
  document.querySelectorAll("#build [data-preset]").forEach((b) => b.setAttribute("aria-pressed", String(shape(BD_PRESETS[b.dataset.preset]) === now)));
}
function bdFloor(w, h) {
  const at = (ox, oy) => s3Floor(90, 0.2, 0.95, 1.3, ox, oy), F = at(0, 0), a = F.at(40, 40), b = F.at(BD_W - 40, BD_H - 70), l = F.at(40, BD_H - 70), r = F.at(BD_W - 40, 40);
  return at(w / 2 - (l.x + r.x) / 2, h / 2 + 14 - (a.y + b.y) / 2);
}
function bdMount() {
  const B = bd.B;
  if (bd.R) Rig5.stop(bd.R);
  const host = $6("#bd-rig"), k = host.clientWidth && host.clientHeight ? host.clientWidth / host.clientHeight : BD_W / BD_H;
  const w = Math.round(Math.max(BD_W, BD_H * k)), h = Math.round(w / k);
  bd.size = host.clientWidth + "x" + host.clientHeight;
  bd.R = Rig5.mount(host, { id: "bd", solid: true, floor: bdFloor(w, h), w, h, label: "Your design", nodes: B.nodes, edges: B.edges, editing: true, fullEl: $6("#build .bd-grid"), onNode: (id, e) => bdPick(id, e) });
  bdDecorate();
  bdDragBind();
  bdMarkSel();
  if (bd.M) Rig5.paint(bd.R, bd.M);
}
var bdSizeT = 0;
var bdSizeWatch = new ResizeObserver(() => {
  clearTimeout(bdSizeT);
  bdSizeT = setTimeout(() => {
    const h = $6("#bd-rig");
    if (!h || !bd.R || bd.drag || bd.link || !h.clientHeight || bd.size === h.clientWidth + "x" + h.clientHeight) return;
    bdMount();
    bdEditBind();
    bdToolsBind();
    bdBarBind();
    bdTick();
  }, 150);
});
function bdRedraw() {
  const R = bd.R;
  if (!R) return;
  if (bd.chPlay) chPlayStop();
  R.o.nodes = bd.B.nodes;
  R.o.edges = bd.B.edges;
  if (R.hover && !bd.B.nodes.some((n) => n.id === R.hover)) Rig5.tipHide(R);
  Rig5.draw(R);
  bdDecorate();
  bdDragBind();
  bdMarkSel();
}
function bdMarkSel() {
  if (!bd.R) return;
  bdBarPlace();
  bd.R.gN.querySelectorAll(".rig-n").forEach((g) => g.classList.toggle("bd-sel", g.dataset.id === bd.sel || bd.multi.includes(g.dataset.id)));
  bdEdgeMark();
}
function bdDragBind() {
  const R = bd.R;
  R.gN.querySelectorAll(".rig-n").forEach((g) => {
    g.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      const n = bd.B.nodes.find((x) => x.id === g.dataset.id), p = Rig5.toFlat(R, e.clientX, e.clientY);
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
      Rig5.tipHide(R);
      bdMenuClose();
      const p = Rig5.toFlat(R, e.clientX, e.clientY);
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
        if (mg) {
          const q = Rig5.at(R, m.n);
          mg.setAttribute("transform", `translate(${q.x.toFixed(1)},${q.y.toFixed(1)})`);
        }
      });
      Object.entries(R.wires).forEach(([k, w]) => {
        const [a, b] = k.split(">");
        if (ids.has(a) || ids.has(b)) {
          const d = Rig5.path(R.byId[a], R.byId[b], R);
          w.querySelectorAll("path").forEach((pp) => pp.setAttribute("d", d));
        }
      });
    });
    g.addEventListener("pointerup", () => {
      const D = bd.drag;
      bd.drag = null;
      if (D && D.moved) {
        if (!D.grp) Object.assign(D.n, bdRoom(D.n.x, D.n.y, [D.n.id]));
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
function bdRoom(x, y, skip = []) {
  const N = bd.B.nodes.filter((n) => !skip.includes(n.id)), X = (v) => Math.round(Math.max(40, Math.min(BD_W - 40, v))), Y = (v) => Math.round(Math.max(40, Math.min(BD_H - 70, v)));
  const free = (a, b) => !N.some((n) => Math.abs(n.x - a) < 118 && Math.abs(n.y - b) < 98);
  x = X(x);
  y = Y(y);
  if (free(x, y)) return { x, y };
  let best = null;
  for (let a = 40; a <= BD_W - 40; a += 10) for (let b = 40; b <= BD_H - 70; b += 10) {
    const d = (a - x) ** 2 + (b - y) ** 2 * 1.6;
    if ((!best || d < best.d) && free(a, b)) best = { x: a, y: b, d };
  }
  return best || { x, y };
}
function bdAdd(kind, x, y, link) {
  const B = bd.B, id = bdNewId(kind);
  bdCommit();
  if (x == null) {
    const at = bd.sel && B.nodes.find((n2) => n2.id === bd.sel);
    x = at ? at.x + 170 : BD_W / 2;
    y = at ? at.y : (BD_H - 30) / 2;
  }
  ({ x, y } = bdRoom(x, y));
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
  const box = $6("#bd-side"), B = bd.B;
  if (!box) return;
  bd.R.o.nodes = B.nodes;
  bd.R.o.edges = B.edges;
  const n = bd.sel && B.nodes.find((x) => x.id === bd.sel);
  if (bd.multi.length > 1) {
    box.classList.remove("none");
    bdMultiSide(box);
    return;
  }
  if (!n && bd.esel) {
    box.classList.remove("none");
    bdEdgeSide(box);
    return;
  }
  box.classList.toggle("none", !n);
  if (!n) {
    box.innerHTML = `<h2>How to build</h2><ul class="bd-tips"><li>Click a part to change it, add servers to it or kill them.</li><li>Drag from a dot on a part to another part to connect them. Every request starts at <b>Users</b>.</li><li>Right-click anything for more. Press <kbd>?</kbd> for the keys.</li></ul>`;
    return;
  }
  const K = RIG_KINDS6[n.kind], outs = B.edges.filter((e) => e[0] === n.id), ins = B.edges.filter((e) => e[1] === n.id), nm = (id) => {
    const x = B.nodes.find((y) => y.id === id);
    return x ? x.label || RIG_KINDS6[x.kind].name : id;
  };
  const range = (k, label, min, max, val, fmt) => `<label class="bd-f"><span>${esc6(label)}<b id="bd-v-${k}">${esc6(fmt(val))}</b></span><input type="range" data-set="${k}" min="${min}" max="${max}" value="${val}"></label>`;
  let f = "";
  if (n.kind !== "client") {
    if (n.kind === "cache" || n.kind === "cdn") f += range("hit", "Hit rate for reads", 0, 99, Math.round((n.hit == null ? n.kind === "cdn" ? 0.8 : 0.9 : n.hit) * 100), (v) => v + "%");
    if (n.kind === "sql") f += range("replicas", "Read replicas", 0, 6, n.replicas || 0, (v) => String(v));
    if (n.kind === "sql" || n.kind === "nosql" || n.kind === "search") f += range("shards", "Shards", 1, 16, n.shards || 1, (v) => String(v));
    const CT = bd.ch ? bd.ch.traffic : {}, fixed = (label, val) => `<div class="bd-f"><span>${esc6(label)}</span><b class="ch-fixed">${esc6(val)} <em>set by the challenge</em></b></div>`;
    if (n.kind === "ext") f += CT.quota ? fixed("Your quota", rigFmt7.rps(CT.quota) + " calls a second") : range("cap", "Your quota (calls a second)", 1, 200, Math.round((n.cap || K.cap) / 100), (v) => rigFmt7.rps(v * 100));
    if (n.kind === "ws") f += CT.poll ? fixed("Users would otherwise poll every", CT.poll + " s") : range("poll", "Users would otherwise poll every", 1, 60, n.poll || 5, (v) => v + " s");
    if (n.kind === "stream") {
      f += range("win", "Window", 1, 60, n.win || 10, (v) => v + " s");
      f += CT.keys ? fixed("Distinct keys counted", rigFmt7.rps(CT.keys)) : range("keys", "Distinct keys counted", 0, BD_KEYS.length - 1, Math.max(0, BD_KEYS.indexOf(n.keys || 1e3)), (v) => rigFmt7.rps(BD_KEYS[v]));
    }
    const seg = (key, label, opts, cur) => `<div class="bd-f"><span id="bd-sg-${key}">${esc6(label)}</span><div class="seg-tabs sm" role="radiogroup" aria-labelledby="bd-sg-${key}">${opts.map(([v, l]) => `<button type="button" role="radio" data-seg="${key}" data-v="${v}" aria-checked="${String(cur) === String(v)}" aria-selected="${String(cur) === String(v)}">${esc6(l)}</button>`).join("")}</div></div>`;
    if (n.kind === "cron") {
      f += CT.jobs ? fixed("Jobs", rigFmt7.rps(CT.jobs) + " a minute") : range("jobs", "Jobs a minute", 0, BD_JOBS.length - 1, Math.max(0, BD_JOBS.indexOf(n.jobs || 6e3)), (v) => rigFmt7.rps(BD_JOBS[v]));
      f += seg("spread", "When they start", [["", "All at :00"], ["1", "Spread over the minute"]], n.spread ? "1" : "");
    }
    if (n.kind === "breaker") f += seg("fallback", "When open", [["", "Fail fast"], ["1", "Answer with a fallback"]], n.fallback ? "1" : "");
    if (n.kind === "registry") f += range("ttl", "Health check: dead after", 1, 30, n.ttl || 10, (v) => v + " s");
    if (n.kind === "geo") {
      f += range("cell", "Cell size", 0, RIG_GEO_CELLS2.length - 1, n.cell == null ? 2 : n.cell, (v) => bdCellLabel(v));
      f += CT.radius ? fixed("Search radius", CT.radius + " km") : range("radius", "Search radius", 1, 20, n.radius || 2, (v) => v + " km");
      f += CT.density ? fixed("Points per km²", rigFmt7.rps(CT.density)) : range("density", "Points per km²", 0, BD_DENS.length - 1, Math.max(0, BD_DENS.indexOf(n.density || 100)), (v) => rigFmt7.rps(BD_DENS[v]));
    }
    if (n.kind === "dwh") {
      f += seg("part", "Data split by day", [["", "No"], ["1", "Yes (partitioned)"]], n.part ? "1" : "");
      f += CT.olap != null ? fixed("Reads that are reports", CT.olap * 100 + "%") : range("olap", "Reads that are reports", 0, BD_OLAP.length - 1, Math.max(0, BD_OLAP.indexOf(n.olap == null ? 0.01 : n.olap)), (v) => BD_OLAP[v] * 100 + "%");
    }
    if (n.kind === "auth") f += `<div class="bd-f"><span id="bd-am-l">How requests are checked</span><div class="seg-tabs sm" role="radiogroup" aria-labelledby="bd-am-l">${[["session", "Session lookup"], ["token", "Signed tokens"]].map(([m, l]) => `<button type="button" role="radio" data-amode="${m}" aria-checked="${(n.mode || "session") === m}" aria-selected="${(n.mode || "session") === m}">${l}</button>`).join("")}</div></div>`;
    const pick = (key, label, field) => `<div class="bd-f"><span id="bd-pk-${key}">${esc6(label)}</span><div class="seg-tabs sm" role="radiogroup" aria-labelledby="bd-pk-${key}">${BD_AI[key].map(([v, l]) => {
      const cur = n[field || key] == null ? BD_AI_DEF[key] : n[field || key];
      return `<button type="button" role="radio" data-pick="${key}" data-field="${field || key}" data-v="${v}" aria-checked="${String(cur) === String(v)}" aria-selected="${String(cur) === String(v)}">${esc6(l)}</button>`;
    }).join("")}</div></div>`;
    const tok = (v) => rigFmt7.rps(v) + " tokens";
    if (n.kind === "gpu") {
      f += (CT.model ? fixed("Model", CT.model.toUpperCase()) : pick("model", "Model")) + pick("gpu", "GPU") + pick("tp", "GPUs per copy (tensor parallel)") + pick("bits", "Weights stored in");
      f += CT.prompt ? fixed("Each prompt", tok(CT.prompt)) : pick("prompt", "Prompt tokens");
      f += CT.output ? fixed("Each answer", tok(CT.output)) : pick("output", "Answer tokens");
    }
    if (n.kind === "vector") {
      f += CT.vectors ? fixed("Vectors stored", rigFmt7.rps(CT.vectors)) : pick("vectors", "Vectors stored");
      f += pick("dims", "Numbers per vector") + pick("vbits", "Each number stored in", "bits");
    }
    if (n.kind === "embed") f += pick("enc", "Encoder", "model");
    if (n.kind === "guard") f += CT.tokens ? fixed("Text checked per request", tok(CT.tokens)) : pick("tokens", "Text checked per request");
    if (n.kind === "semcache") f += CT.repeat != null ? fixed("Questions it answers", Math.round(CT.repeat * 100) + "%") : range("hit", "Questions it answers", 0, 99, Math.round((n.hit == null ? RIG_SEM_HIT : n.hit) * 100), (v) => v + "%");
    if (n.kind === "ratelimit") f += range("cap", "Allowed per instance (requests a second)", 1, 200, Math.round((n.cap || K.cap) / 250), (v) => rigFmt7.rps(v * 250));
  }
  const P = K.prep && n.kind !== "client" ? K.prep(bd.ch ? chAiFacts(n, bd.ch.traffic) : n) : null;
  box.innerHTML = `<div class="bd-sh"><svg viewBox="-36 -30 72 60" aria-hidden="true" style="--k:${K.tint}" class="bd-glyph rig-n">${RIG_GLYPH3[n.kind]}</svg><div><h2>${esc6(n.label || K.name)}</h2><span id="bd-state"></span></div><button type="button" class="bd-ib bd-close" id="bd-close" aria-label="Close" title="Close (Esc)"><svg class="ico" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    ${bdServers(n)}
    <p class="bd-help">${esc6(K.help)}</p>
    ${n.kind !== "client" ? `<dl class="bd-facts"><div>${{ cron: "<dt>Instances</dt><dd>one fires, the rest stand by</dd>", breaker: "<dt>Adds</dt><dd>0.1 ms a call</dd>", dwh: `<dt>Each node</dt><dd>scans ${RIG_DWH_SCAN} GB/s</dd>`, geo: `<dt>Each instance</dt><dd>${rigFmt7.rps(K.cap)} units/s: 1 a cell, 1 per 100 points</dd>` }[n.kind] || `<dt>${n.kind === "ext" ? "Quota" : n.kind === "search" ? "Each machine" : "Each instance"}</dt><dd>${rigFmt7.rps(n.cap || (P ? P.cap : K.cap))}/s${K.conns ? `, ${rigFmt7.rps(K.conns)} connections` : ""}${K.wcap ? ` queries, ${rigFmt7.rps(K.wcap)}/s indexing` : ""}</dd>`}</div><div><dt>${P && n.kind === "gpu" ? "First token" : "Time inside"}</dt><dd>${rigFmt7.ms(P ? P.ms : K.ms)}</dd></div><div><dt>Cost</dt><dd>${rigFmt7.usd(P ? P.cost : K.cost)}/mo each</dd></div>${P && P.facts ? P.facts.map(([a, b]) => `<div><dt>${esc6(a)}</dt><dd>${esc6(b)}</dd></div>`).join("") : ""}</dl>` : ""}
    ${f}
    <div class="bd-wires">${bdSends(n) || outs.length ? `<h3>Sends requests to</h3>` : ""}${outs.length ? `<ul>${outs.map(([a, b]) => `<li>${esc6(nm(b))}<button type="button" data-unlink="${a}>${b}" aria-label="Disconnect ${esc6(nm(b))}">×</button></li>`).join("")}</ul>` : bdSends(n) ? '<p class="bd-muted">Nothing yet. Drag from one of its dots to the part its requests go to.</p>' : ""}
      ${bdSends(n) ? `<label class="bd-f"><span>Connect to</span><select id="bd-to"><option value="">Choose a part…</option>${B.nodes.filter((x) => x.id !== n.id && x.kind !== "client" && bdCanLink(n.id, x.id).ok).map((x) => `<option value="${x.id}">${esc6(x.label || RIG_KINDS6[x.kind].name)}</option>`).join("")}</select></label>` : `<p class="bd-muted">${esc6(bdSendsWhy(n))}</p>`}
      ${n.kind === "client" ? "" : `<h3>Gets requests from</h3>${ins.length ? `<ul>${ins.map(([a, b]) => `<li>${esc6(nm(a))}<button type="button" data-unlink="${a}>${b}" aria-label="Disconnect ${esc6(nm(a))}">×</button></li>`).join("")}</ul>` : '<p class="bd-warn">Nothing sends requests here yet.</p>'}
      <label class="bd-f"><span>Receive from</span><select id="bd-from"><option value="">Choose a part…</option>${B.nodes.filter((x) => x.id !== n.id && bdCanLink(x.id, n.id).ok).map((x) => `<option value="${x.id}">${esc6(x.label || RIG_KINDS6[x.kind].name)}</option>`).join("")}</select></label>`}</div>
    ${n.kind !== "client" ? `<div class="bd-act bd-act2"><button type="button" class="btn sm" id="bd-dup">Duplicate</button><button type="button" class="btn sm bd-del" id="bd-del">Remove part</button></div>` : ""}`;
  bdServersBind(n);
  if (bd.M) bdServersLive(bd.M);
  $6("#bd-close").onclick = () => {
    bd.sel = null;
    bdMarkSel();
    bdSide();
  };
  box.querySelectorAll("[data-set]").forEach((r) => r.oninput = () => {
    const k = r.dataset.set, v = +r.value;
    if (!r._armed) {
      bdCommit();
      r._armed = true;
    }
    const capStep = n.kind === "ext" ? 100 : 250;
    const LIST = { keys: BD_KEYS, jobs: BD_JOBS, olap: BD_OLAP, density: BD_DENS };
    if (k === "hit") n.hit = v / 100;
    else if (k === "cap") n.cap = v * capStep;
    else if (LIST[k]) n[k] = LIST[k][v];
    else n[k] = v;
    if (k === "n") {
      n.down = Math.min(n.down || 0, v);
      bdRedrawSoon();
    }
    $6("#bd-v-" + k).textContent = k === "hit" ? v + "%" : k === "cap" ? rigFmt7.rps(v * capStep) : k === "olap" ? BD_OLAP[v] * 100 + "%" : LIST[k] ? rigFmt7.rps(LIST[k][v]) : k === "cell" ? bdCellLabel(v) : k === "radius" ? v + " km" : ["poll", "win", "ttl"].includes(k) ? v + " s" : String(v);
    bdSave();
    bdTick();
  });
  box.querySelectorAll("[data-set]").forEach((r) => r.onchange = () => {
    r._armed = false;
  });
  box.querySelectorAll("[data-unlink]").forEach((b) => b.onclick = () => bdUnlink(b.dataset.unlink));
  box.querySelectorAll("[data-seg]").forEach((b) => b.onclick = () => {
    const k = b.dataset.seg, v = !!b.dataset.v;
    if (!!n[k] === v) return;
    bdCommit();
    if (v) n[k] = true;
    else delete n[k];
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
  const to = $6("#bd-to");
  if (to) to.onchange = () => {
    if (to.value) bdLink(n.id, to.value);
  };
  const fr = $6("#bd-from");
  if (fr) fr.onchange = () => {
    if (fr.value) bdLink(fr.value, n.id);
  };
  const d = $6("#bd-del");
  if (d) d.onclick = () => bdRemove(n.id);
  const du = $6("#bd-dup");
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
  const box = $6("#bd-traffic"), B = bd.B;
  if (!box) return;
  const ai = bd.ai && !bd.ch, lo = ai ? 1 : 100, hi = ai ? 1e3 : 2e5, lg = (v) => Math.round(Math.log10(v) * 100), un = (x) => Math.round(Math.pow(10, x / 100) / lo) * lo;
  if (bd.ch) B.reads = bd.ch.traffic.reads;
  box.innerHTML = `<label class="bd-f bd-rps"><span>Traffic<b id="bd-rps-v">${rigFmt7.rps(B.rps)}/s</b></span><input type="range" id="bd-rps" min="${lg(lo)}" max="${lg(hi)}" value="${lg(B.rps)}" ${bd.scen || bd.chPlay ? "disabled" : ""}></label>
    ${bd.ch ? `<div class="bd-f"><span id="ch-tr-l">Challenge traffic</span><div class="seg-tabs sm" role="radiogroup" aria-labelledby="ch-tr-l">${[["rps", "Normal"], ["peak", "Peak"], ["spike", "Spike"]].map(([k, l]) => `<button type="button" role="radio" data-chrps="${bd.ch.traffic[k]}" aria-checked="${B.rps === bd.ch.traffic[k]}" aria-selected="${B.rps === bd.ch.traffic[k]}">${l} ${rigFmt7.rps(bd.ch.traffic[k])}</button>`).join("")}</div></div><div class="bd-f"><span>Reads</span><b class="ch-fixed">${Math.round(B.reads * 100)}% <em>set by the challenge</em></b></div>` : `<div class="bd-f"><span id="bd-rd-l">Reads</span><div class="seg-tabs sm" role="radiogroup" aria-labelledby="bd-rd-l">${[[0.5, "50%"], [0.9, "90%"], [0.99, "99%"]].map(([v, l]) => `<button type="button" role="radio" data-reads="${v}" aria-checked="${B.reads === v}" aria-selected="${B.reads === v}">${l}</button>`).join("")}</div></div>`}`;
  const brk = $6("#bd-break"), run = !!(bd.scen || bd.chPlay);
  brk.innerHTML = `<h2>Try to break it</h2><div class="bd-brk">${Object.entries(BD_SCENARIOS).map(([k, S]) => `<button type="button" class="btn${bd.scen === k ? " on" : ""}" data-scen="${k}" aria-pressed="${bd.scen === k}" title="${esc6(bdScenLine(S))}">${esc6(S.short)}</button>`).join("")}</div>${run ? '<div class="bd-scenbar" id="bd-scenbar"></div><button type="button" class="btn sm" id="bd-stop">Stop</button>' : ""}`;
  brk.classList.toggle("run", run);
  $6("#bd-rps").oninput = (e) => {
    B.rps = B.rpsBase = Math.max(lo, un(+e.target.value));
    $6("#bd-rps-v").textContent = rigFmt7.rps(B.rps) + "/s";
    bdSave();
  };
  box.querySelectorAll("[data-reads]").forEach((b) => b.onclick = () => {
    B.reads = +b.dataset.reads;
    bdSave();
    bdControls();
  });
  brk.querySelectorAll("[data-scen]").forEach((b) => b.onclick = () => {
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
  const st = $6("#bd-stop");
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
var bdScenLine = (S) => bd.ai && !bd.ch && S.aiLine || S.line;
function bdScenBar() {
  const el = $6("#bd-scenbar"), S = BD_SCENARIOS[bd.scen];
  if (!el || !S) return;
  const v = $6("#bd-rps-v"), sl = $6("#bd-rps");
  if (v) v.textContent = rigFmt7.rps(bd.B.rps) + "/s";
  if (sl) sl.value = Math.round(Math.log10(Math.max(1, bd.B.rps)) * 100);
  el.innerHTML = `<b>${esc6(S.name)}</b><span>${esc6(bdScenLine(S))}</span><i style="--w:${Math.min(100, bd.t / S.secs * 100).toFixed(1)}%"></i><em>${Math.floor(bd.t)} s of ${S.secs} s · ${rigFmt7.rps(bd.B.rps)}/s</em>`;
}
function bdNums(M) {
  const el = $6("#bd-nums");
  if (!el) return;
  const B = bd.B, caches = B.nodes.filter((n) => n.kind === "cache" || n.kind === "cdn"), dbs = B.nodes.filter((n) => n.kind === "sql" || n.kind === "nosql"), qs = B.nodes.filter((n) => n.kind === "queue" || n.kind === "kafka");
  const hits = caches.reduce((s, n) => s + (M.node[n.id].hits || 0), 0), reads = B.rps * B.reads;
  const conns = dbs.reduce((s, n) => s + (M.node[n.id].conns || 0), 0), pool = dbs.reduce((s, n) => s + (M.node[n.id].pool || 0), 0);
  const depth = qs.reduce((s, n) => s + (n.depth || 0), 0);
  const cell = (k, v, c = "") => `<div class="bd-num ${c}"><span>${esc6(k)}</span><b>${v}</b></div>`;
  el.innerHTML = cell("Served", rigFmt7.rps(M.ok) + "/s") + cell("Failed", rigFmt7.pct(M.errPct), M.errPct >= 1 ? "bad" : M.errPct > 0 ? "warn" : "") + cell("p50", rigFmt7.ms(M.p50)) + cell("p95", rigFmt7.ms(M.p95), M.p95 > 500 ? "bad" : M.p95 > 200 ? "warn" : "") + cell("p99", rigFmt7.ms(M.p99), M.p99 > 1e3 ? "bad" : M.p99 > 400 ? "warn" : "") + cell("Cache hits", caches.length ? rigFmt7.pct(reads ? Math.min(100, hits / reads * 100) : 0) : "no cache") + cell("DB connections", dbs.length ? `${Math.round(conns)} / ${pool}` : "no database", dbs.length && conns > pool ? "bad" : dbs.length && conns > pool * 0.8 ? "warn" : "") + cell("Queue depth", qs.length ? Math.round(depth).toLocaleString("en-US") : "no queue", depth > 1e4 ? "bad" : depth > 1e3 ? "warn" : "") + cell("Cost", rigFmt7.usd(M.cost) + "/mo");
}
function bdChart() {
  const el = $6("#bd-chart");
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
    <p class="bd-leg"><span class="rps"></span>traffic (up to ${rigFmt7.rps(maxR)}/s) <span class="p95"></span>p95 (up to ${rigFmt7.ms(maxP)}) <span class="err"></span>failed (0–100%)</p>`;
}
function bdNodeBars(M) {
  const el = $6("#bd-bars");
  if (!el) return;
  const nodes = bd.B.nodes.filter((n) => n.kind !== "client");
  const row = (n) => {
    const r = M.node[n.id], u = r.util || 0;
    return { st: rigState(u, (n.n || 1) - (n.down || 0) <= 0), name: (n.label || RIG_KINDS6[n.kind].name) + ((n.n || 1) > 1 ? ` ×${n.n}` : ""), w: Math.min(100, u * 100).toFixed(1) + "%", v: (n.down || 0) >= (n.n || 1) ? "down" : rigFmt7.pct(Math.min(999, u * 100)) };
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
    return `<button type="button" class="bd-bar s-${R.st}" data-pick="${esc6(n.id)}"><span>${esc6(R.name)}</span><i style="--w:${R.w}"></i><b>${R.v}</b></button>`;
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
  const B = bd.B, M = bdSolve(), out = [], nm = (n) => n.label || RIG_KINDS6[n.kind].name;
  const fed = new Set(B.edges.map((e) => e[1]));
  B.nodes.filter((n) => n.kind !== "client" && n.kind !== "cron" && !fed.has(n.id)).forEach((n) => out.push(["warn", `${nm(n)} gets no traffic`, "Nothing sends requests to it, so it costs money and does nothing. Connect it or remove it."]));
  const users = B.nodes.find((n) => n.kind === "client");
  if (!B.edges.some((e) => e[0] === users.id)) out.push(["bad", "Users are not connected", "Connect Users to the first part requests reach, such as a CDN, load balancer or API gateway."]);
  B.nodes.filter((n) => n.kind !== "client" && (M.node[n.id].lost || 0) > 0.5).forEach((n) => out.push(["bad", `${nm(n)} has nothing behind it`, `A ${RIG_KINDS6[n.kind].name.toLowerCase()} only passes requests on. About ${rigFmt7.rps(M.node[n.id].lost)} a second stop here and nobody answers them. Wire it to the part that does the work.`]));
  B.nodes.filter((n) => n.kind !== "client" && n.kind !== "dns" && n.kind !== "blob" && n.kind !== "monitor" && n.kind !== "ext" && n.kind !== "breaker" && (fed.has(n.id) || n.kind === "cron") && (n.n || 1) === 1 && !(n.kind === "sql" && n.replicas)).forEach((n) => out.push(["warn", `${nm(n)} is a single point of failure`, n.kind === "sql" ? "One database with no replica: if it dies, every write and read fails until it is restored. Add a read replica so one can be promoted." : `Only one instance. If it dies, everything behind it is cut off. Run at least two${n.kind === "lb" ? " (managed load balancers do this for you)" : ""}.`]));
  B.nodes.filter((n) => n.kind !== "client").forEach((n) => {
    const u = M.node[n.id].util || 0;
    if (u > 1) out.push(["bad", `${nm(n)} is overloaded (${Math.round(u * 100)}%)`, `It gets ${rigFmt7.rps(M.node[n.id].offered)}/s and can serve ${rigFmt7.rps(M.node[n.id].offered / u)}/s, so it drops the rest. ${bdOverAdvice(n, B)}`]);
    else if (u > 0.85) out.push(["warn", `${nm(n)} is near its limit (${Math.round(u * 100)}%)`, "Waiting time grows fast near 100%: at 90% a request waits about ten times its work. Leave headroom for spikes."]);
    else if (u < 0.15 && (n.n || 1) > 2 && M.rps > 0) out.push(["info", `${nm(n)} is mostly idle (${Math.round(u * 100)}%)`, `${n.n} instances for this traffic. Fewer would cost ${rigFmt7.usd(RIG_KINDS6[n.kind].cost * ((n.n || 1) - Math.max(2, Math.ceil((n.n || 1) * u / 0.6))))} a month less, if you keep two for safety.`]);
  });
  const dbs = B.nodes.filter((n) => (n.kind === "sql" || n.kind === "nosql") && fed.has(n.id));
  if (dbs.length && B.reads >= 0.9 && !B.nodes.some((n) => n.kind === "cache") && M.rps > 3e3) out.push(["warn", "No cache for a read-heavy load", `${Math.round(B.reads * 100)}% of requests are reads, and every one reaches the database. A cache in front usually answers most of them in under a millisecond.`]);
  dbs.forEach((d) => {
    const r = M.node[d.id];
    if (r.conns > r.pool) out.push(["bad", `${nm(d)} has run out of connections`, `About ${Math.round(r.conns)} queries are in flight at once (rate × time inside) against a pool of ${r.pool}. Slow queries hold connections longer, so this goes with high latency.`]);
  });
  B.edges.forEach(([a, b]) => {
    const na = B.nodes.find((x) => x.id === a), nb = B.nodes.find((x) => x.id === b);
    if (na && nb && nb.kind === "ext" && (na.kind === "app" || na.kind === "web") && (M.node[b].util || 0) <= 1) out.push(["info", `Users wait on ${nm(nb)}`, `${nm(na)} calls it while the user waits, so every write takes about ${rigFmt7.ms(RIG_KINDS6.ext.ms)} longer, and a surge above the quota fails. A queue and workers in front let the user get an answer at once.`]);
  });
  B.nodes.filter((n) => n.kind === "queue" || n.kind === "kafka").forEach((q) => {
    const r = M.node[q.id];
    if (!B.edges.some((e) => e[0] === q.id)) out.push(["bad", `${nm(q)} has no consumers`, "Jobs go in and nothing takes them out. Connect workers to it."]);
    else if (r.offered > (r.drain || 0)) out.push(["warn", `${nm(q)} is growing`, `${rigFmt7.rps(r.offered)} jobs a second arrive and the consumers take ${rigFmt7.rps(r.drain || 0)}. The backlog grows without limit. Add workers.`]);
  });
  if (M.p95 > 500) out.push(["bad", `p95 is ${rigFmt7.ms(M.p95)}`, "One request in twenty takes this long or longer. Look for the busiest part on the path: queueing there is usually the cause."]);
  else if (M.p95 > 200) out.push(["warn", `p95 is ${rigFmt7.ms(M.p95)}`, "Fine for many pages, slow for an API that other calls wait on."]);
  if (M.errPct >= 1) out.push(["bad", `${rigFmt7.pct(M.errPct)} of requests fail`, "See the overloaded or down parts above."]);
  if (!out.some((x) => x[0] === "bad" || x[0] === "warn")) out.unshift(["good", "This design holds at the current traffic", `Nothing is overloaded, p95 is ${rigFmt7.ms(M.p95)}, and every part has a backup. Try the flash sale scenario next.`]);
  $6("#bd-rev").innerHTML = `<p class="bd-muted">At ${rigFmt7.rps(B.rps)} requests a second, ${Math.round(B.reads * 100)}% reads, costing about ${rigFmt7.usd(M.cost)} a month.</p><ul class="bd-revl">${out.map(([k, h, w]) => `<li class="r-${k}"><b>${esc6(h)}</b><span>${esc6(w)}</span></li>`).join("")}</ul>`;
}
PAGES.build = {
  el: "#build",
  get tab() {
    return bd.ai && !bd.ch && bd.view !== "lib" ? "ai" : "design";
  },
  render: renderBuild,
  stop: bdStop,
  home() {
    renderBuild();
  },
  route() {
    return bd.view === "lib" ? "/challenges" : bd.daily ? "/daily" : bd.ch ? "/c/" + bd.ch.id : bd.ai ? "/ai" : "";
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
  BD_PRESETS,
  BD_SAVED_KEY,
  BD_SAVED_MAX,
  BD_SCENARIOS,
  BD_STORE,
  BD_STREAM_TO,
  BD_TILE,
  BD_TILES,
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
  bdBarBind,
  bdBarPlace,
  bdBottleneck,
  bdCanLink,
  bdCanvasMenu,
  bdCat,
  bdCats,
  bdCellLabel,
  bdChanged,
  bdChart,
  bdCheckDesign,
  bdClean,
  bdCommit,
  bdControls,
  bdDeadList,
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
  bdFirst,
  bdFloor,
  bdFree,
  bdGrow,
  bdHasServers,
  bdHeal,
  bdHint,
  bdHistUI,
  bdKey,
  bdKill,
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
  bdMany,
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
  bdOne,
  bdOpenDesign,
  bdOverAdvice,
  bdOverlay,
  bdPalFilter,
  bdPartMenu,
  bdPick,
  bdPorts,
  bdPreset,
  bdPresetKeys,
  bdPresetMark,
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
  bdRoom,
  bdSave,
  bdSaveAs,
  bdSaved,
  bdScenBar,
  bdScenLine,
  bdScore,
  bdSelectConnected,
  bdSelectMany,
  bdSends,
  bdSendsWhy,
  bdServers,
  bdServersBind,
  bdServersKey,
  bdServersLive,
  bdSide,
  bdSizeT,
  bdSizeWatch,
  bdSnap,
  bdSolve,
  bdStop,
  bdSvgString,
  bdTick,
  bdTidy,
  bdTileSay,
  bdTiles,
  bdToggleMulti,
  bdToolButtons,
  bdToolsBind,
  bdUndo,
  bdUnlink,
  bdVerdict,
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
  chTestsPanel,
  chTimeline,
  chf,
  cxDesignEval,
  cxDesignText,
  renderBuild
};
