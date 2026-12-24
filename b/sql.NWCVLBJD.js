import {
  SP_NUM,
  SP_SNIP,
  SP_TYPES,
  SQI_LV,
  SQI_RATES,
  SQL_DATASETS,
  SQL_LEVELS,
  SQL_NODE_SAY,
  SQL_ORDER,
  SQL_RUNS,
  SQL_RUN_AT,
  SQL_SIMS,
  SQL_VENDOR,
  SQP_LV,
  SQ_GUIDE,
  SQ_KW,
  SQ_ORDER,
  SQ_PARTS,
  lrSqlRuns,
  renderSql,
  sp,
  spBoot,
  spCaret,
  spComparePlans,
  spCurrent,
  spEdKey,
  spErrBox,
  spExplain,
  spGenOpen,
  spGenSql,
  spHist,
  spHistView,
  spOne,
  spReset,
  spResults,
  spRun,
  spSameRows,
  spSchema,
  spSelected,
  spShow,
  spStarter,
  spState,
  spTables,
  sq,
  sqArrow,
  sqClauses,
  sqColsIn,
  sqDone,
  sqErrTag,
  sqFocus,
  sqGo,
  sqGuide,
  sqHero,
  sqHl,
  sqIdent,
  sqIndex,
  sqLevelOf,
  sqLineOf,
  sqLinesOfClause,
  sqLinkData,
  sqLinkLayout,
  sqLinkRO,
  sqMeta,
  sqNext,
  sqObserve,
  sqOpen,
  sqP,
  sqParen,
  sqPl,
  sqPlayer,
  sqQ,
  sqQuiz,
  sqRecorded,
  sqResolve,
  sqRows,
  sqSave,
  sqSay,
  sqSnap,
  sqSnapAll,
  sqSplitList,
  sqStage,
  sqStmtCard,
  sqStop,
  sqSubs,
  sqTables,
  sqTabs,
  sqTbl,
  sqWireIndex,
  sqWireTabs,
  sqi,
  sqiCard,
  sqiSave,
  sqiSee,
  sqiState,
  sqlBarChart,
  sqlCommand,
  sqlCreate,
  sqlEng,
  sqlEnsureDataset,
  sqlErDiagram,
  sqlErr,
  sqlExplain,
  sqlFmt,
  sqlInterviewList,
  sqlInterviewWire,
  sqlKb,
  sqlLab,
  sqlLabDb,
  sqlLabSnapshot,
  sqlLessonStop,
  sqlLib,
  sqlPlanText,
  sqlPlanTotals,
  sqlPlanView,
  sqlPlayDb,
  sqlPlayground,
  sqlPracticeList,
  sqlPracticeOpen,
  sqlPracticeRoute,
  sqlPracticeWire,
  sqlRelease,
  sqlRenderLesson,
  sqlRunScript,
  sqlSetupOf,
  sqlSplit,
  sqlTryCode,
  sqlVendorUrl,
  sqp,
  sqpById,
  sqpCell,
  sqpCompare,
  sqpGrid,
  sqpNum,
  sqpOutHtml,
  sqpPage,
  sqpRowKey,
  sqpRun,
  sqpRunOn,
  sqpSave,
  sqpSetup,
  sqpState,
  sqx
} from "./c.MGYT4JPF.js";
import "./c.QAXUBL3Y.js";
import {
  SQL_CONCEPTS
} from "./c.QD4M2RO2.js";
import "./c.RWPEW3MO.js";
import "./c.XGWUEWUH.js";
import {
  SQL_PROBLEMS
} from "./c.6IKQB44I.js";

// src/js/46-sql-sims2.js
import { esc } from "lr-shell";
import { sqInline } from "lr-shell";
var SQ_WORDS = ["SELECT", "FROM", "WHERE", "GROUP BY", "HAVING", "WINDOW", "ORDER BY", "LIMIT", "OFFSET", "FETCH", "UNION", "INTERSECT", "EXCEPT"];
var SQ_AGG_RE = /\b(count|sum|avg|min|max|string_agg|array_agg|bool_and|bool_or|every)\s*\(/gi;
var SQ_FAIL = "The simulation could not follow this query exactly. It still runs: try it in the Playground.";
function sqBlankSubs(s) {
  let out = s;
  const re = /\(\s*select\b/gi;
  let m;
  while (m = re.exec(out)) {
    const e = sqParen(out, m.index);
    if (e < 0) break;
    out = out.slice(0, m.index) + " ".repeat(e - m.index + 1) + out.slice(e + 1);
    re.lastIndex = m.index + 1;
  }
  return out;
}
function sqCalls(s, re) {
  const bare = sqBlankSubs(s), out = [];
  re.lastIndex = 0;
  let m;
  while (m = re.exec(bare)) {
    const open = m.index + m[0].length - 1, e = sqParen(s, open);
    if (e < 0) break;
    out.push({ name: m[1].toLowerCase(), text: s.slice(m.index, e + 1), arg: s.slice(open + 1, e).trim() });
  }
  return out;
}
function sqItem(it) {
  const m = it.match(/^([\s\S]*?)\s+as\s+("?)([A-Za-z_][\w$]*)\2\s*$/i);
  return m ? { expr: m[1].trim(), name: m[3] } : { expr: it.trim(), name: "" };
}
async function sqReal(db, s) {
  try {
    return await sqQ(db, s);
  } catch (e) {
    const x = sqlErr(e);
    throw new Error("PostgreSQL rejected the query: " + x.message + (x.hint ? " Hint: " + x.hint : ""));
  }
}
var sqRowKey = (v) => v.map((x) => {
  const f = sqlFmt(x);
  return f === null ? "\0" : f;
}).join("");
function sqSame(real, rows, ordered) {
  const a = real.map(sqRowKey), b = rows.map(sqRowKey);
  return ordered ? a.join("\n") === b.join("\n") : a.slice().sort().join("\n") === b.slice().sort().join("\n");
}
var sqShort = (t, n) => t.length > (n || 34) ? t.slice(0, (n || 34) - 1) + "…" : t;
var sqTail = (K) => K.WHERE ? " WHERE " + K.WHERE : "";
var sqEnd = (K) => (K["ORDER BY"] ? " ORDER BY " + K["ORDER BY"] : "") + (K.LIMIT ? " LIMIT " + K.LIMIT : "") + (K.OFFSET ? " OFFSET " + K.OFFSET : "");
function sqOrderSide(K, cur, extra) {
  const has = { from: true, where: "WHERE" in K, group: "GROUP BY" in K || extra === "agg", having: "HAVING" in K, select: true, window: extra === "window", order: "ORDER BY" in K, limit: "LIMIT" in K || "OFFSET" in K };
  const list = [["from", "FROM / JOIN"], ["where", "WHERE"], ["group", "GROUP BY"], ["having", "HAVING"], ["window", "Window functions"], ["select", "SELECT"], ["order", "ORDER BY"], ["limit", "LIMIT"]].filter(([k]) => has[k]);
  return `<ol class="sq-ord">${list.map(([k, t]) => `<li class="${k === cur ? "on" : ""}">${t}</li>`).join("")}</ol><p class="sq-ord-n">The order PostgreSQL works through a SELECT. It is not the order the clauses are written in.</p>`;
}
var sqKeys = (M, cols) => Object.fromEntries(cols.filter((c) => M.pk.includes(c)).map((c) => [c, "pk"]).concat(cols.filter((c) => M.fks.some((f) => f.cols.includes(c)) && !M.pk.includes(c)).map((c) => [c, "fk"])));
function sqShape(s) {
  if (/^\s*with\s+recursive\b/i.test(s)) return "recursive";
  if (/^\s*with\b/i.test(s)) return "cte";
  if (!/^\s*select\b/i.test(s)) throw new Error("This simulation follows one SELECT query. Other statements run in the Playground.");
  const K = sqClauses(s, SQ_WORDS);
  if ("UNION" in K || "INTERSECT" in K || "EXCEPT" in K) return "setop";
  const sel = sqBlankSubs(K.SELECT || "");
  if (/\bover\s*\(/i.test(sel)) return "window";
  SQ_AGG_RE.lastIndex = 0;
  if ("GROUP BY" in K || "HAVING" in K || SQ_AGG_RE.test(sel)) return "group";
  if (/\bjoin\b/i.test(K.FROM || "") || sqSplitList(K.FROM || "").length > 1) return "join";
  return "pipeline";
}
SQL_SIMS.query = {
  async build(C, sql) {
    const s = sql.trim().replace(/;\s*$/, "");
    if (sqlSplit(s).length !== 1) throw new Error("This simulation follows one SELECT statement. Run several statements in the Playground.");
    const authored = s === C.sql.trim().replace(/;\s*$/, "") ? C.say || {} : {};
    const shape = sqShape(s);
    return sqlLab(sqlSetupOf(C), (db) => SQL_SIMS[shape].run(db, s, authored));
  }
};
function sqParseFrom(from) {
  const f = from.trim().replace(/\s+/g, " ");
  const tbl = `("?[A-Za-z_][\\w.]*"?)(?: (?:AS )?(?!(?:INNER|LEFT|RIGHT|FULL|CROSS|NATURAL|JOIN|ON|USING|OUTER)\\b)([A-Za-z_]\\w*))?`;
  const side = (t, al) => ({ t, al: al || t.replace(/"/g, "").split(".").pop() });
  let m = f.match(new RegExp(`^${tbl} ?, ?${tbl}$`, "i"));
  if (m) return { a: side(m[1], m[2]), b: side(m[3], m[4]), kind: "comma", how: "", cond: "" };
  m = f.match(new RegExp(`^${tbl} (NATURAL )?(?:(INNER|LEFT|RIGHT|FULL|CROSS) )?(?:OUTER )?JOIN ${tbl}(?: (ON|USING) ([\\s\\S]+))?$`, "i"));
  if (!m) return null;
  return { a: side(m[1], m[2]), b: side(m[5], m[6]), natural: !!m[3], kind: (m[4] || "INNER").toUpperCase(), how: (m[7] || "").toUpperCase(), cond: (m[8] || "").trim() };
}
SQL_SIMS.join = {
  async run(db, s, authored) {
    const K = sqClauses(s, SQ_WORDS);
    if (!K.SELECT || !K.FROM) throw new Error("This simulation follows a query of the form SELECT … FROM a JOIN b ON … .");
    if ((K.FROM.match(/\bjoin\b/gi) || []).length + Math.max(0, sqSplitList(K.FROM).length - 1) > 1) throw new Error("This simulation follows one join between two tables. Queries that join three or more tables run in the Playground.");
    if (/^distinct\b/i.test(K.SELECT)) throw new Error("DISTINCT after a join is not drawn here. The query runs in the Playground.");
    if (sqSubs(K.FROM, []).length) throw new Error("A join with a query in brackets in FROM is not drawn here. Put it in a WITH query to see it step by step.");
    const J = sqParseFrom(K.FROM);
    if (!J) throw new Error("This simulation could not read the FROM clause. Write it as FROM a [alias] JOIN b [alias] ON … .");
    const real = await sqReal(db, s);
    const A = await sqResolve(db, J.a.t), B = await sqResolve(db, J.b.t), MA = await sqMeta(db, A), MB = await sqMeta(db, B);
    const a = J.a.al, b = J.b.al, kind = J.kind;
    let cond = J.cond;
    if (J.how === "USING") cond = cond.replace(/^\(|\)$/g, "").split(",").map((x) => x.trim()).map((cn) => `${a}.${cn} = ${b}.${cn}`).join(" AND ");
    if (J.natural) {
      const cs = MA.cols.filter((cn) => MB.cols.includes(cn));
      cond = cs.map((cn) => `${a}.${cn} = ${b}.${cn}`).join(" AND ");
    }
    const cross = kind === "CROSS" || kind === "comma" || !cond;
    const outerL = kind === "LEFT" || kind === "FULL", outerR = kind === "RIGHT" || kind === "FULL";
    const pick = (M, al) => {
      if (M.cols.length <= 4) return M.cols;
      const used = new Set(sqColsIn(s, M.cols)), re = new RegExp(`\\b${al}\\.("?)(\\w+)\\1`, "gi");
      let m;
      while (m = re.exec(s)) used.add(m[2]);
      let cs = M.cols.filter((cn) => M.pk.includes(cn) || used.has(cn));
      if (cs.length < 2) cs = M.cols.slice(0, 3);
      return cs.slice(0, 5);
    };
    const ca = pick(MA, a), cb = pick(MB, b);
    const load = async (T, cs, p) => (await sqQ(db, `SELECT ctid::text, ${cs.map(sqIdent).join(", ")} FROM ${T.q} ORDER BY ctid`)).rows.map((v) => ({ k: p + v[0], ctid: v[0], v: v.slice(1) }));
    const ra = await load(A, ca, "a:"), rb = await load(B, cb, "b:");
    const big = ra.length > 16 ? [A.name, ra.length] : rb.length > 16 ? [B.name, rb.length] : null;
    if (big) throw new Error(`This simulation steps through tables of up to 16 rows, and ${big[0]} has ${big[1]}. The query runs at any size in the Playground.`);
    const V = new Map((await sqQ(db, `SELECT ${a}.ctid::text, ${b}.ctid::text, ${cross ? "true" : `(${cond}) IS TRUE`} FROM ${A.q} ${a} CROSS JOIN ${B.q} ${b}`)).rows.map((v) => [v[0] + "|" + v[1], v[2]]));
    const refs = (al, cs) => {
      const out = [], re = new RegExp(`\\b${al}\\.("?)(\\w+)\\1`, "gi");
      let m;
      while (m = re.exec(cond)) if (cs.includes(m[2]) && !out.includes(m[2])) out.push(m[2]);
      return out;
    };
    const aRefs = refs(a, ca);
    const L = (w) => sqLinesOfClause(s, w), steps = [], res = [];
    const c = { a: ra.length, b: rb.length, cmp: 0, out: 0 };
    const resCols = [...ca.map((x) => a + "." + x), ...cb.map((x) => b + "." + x)];
    const nameOf = (T, al) => T.name + (al !== T.t ? " " + al : "");
    const tA = (cls) => sqTbl({ name: nameOf(A, a), cap: sqPl(ra.length, "row"), cols: ca, keys: sqKeys(MA, ca), rows: ra.map((r) => ({ k: r.k, v: r.v, cls: cls[r.k] || "" })), cls: "src" });
    const tB = (cls, tag) => sqTbl({ name: nameOf(B, b), cap: sqPl(rb.length, "row"), cols: cb, keys: sqKeys(MB, cb), rows: rb.map((r) => ({ k: r.k, v: r.v, cls: cls[r.k] || "", tag: tag[r.k] && tag[r.k][0], tagc: tag[r.k] && tag[r.k][1] })), cls: "src" });
    const tR = (rows2, o = {}) => sqTbl({ name: o.name || "joined rows", cap: o.cap || sqPl(rows2.length, "row"), cols: o.cols || resCols, rows: rows2, cls: "res", empty: "nothing yet" });
    const view = (clsA, clsB, tagB, label, rows2) => sqStage([`<div class="sq-pair">${tA(clsA)}${tB(clsB, tagB)}</div>`, sqArrow(label), tR(rows2 || res)]);
    const jl = kind === "comma" ? "every pair" : kind === "INNER" ? "JOIN" : kind + " JOIN";
    const side = (cur) => sqOrderSide(K, cur);
    const word = kind === "comma" ? "FROM a, b" : (kind === "INNER" ? "" : kind + " ") + "JOIN";
    steps.push({
      view: view({}, {}, {}, jl),
      lines: L("FROM"),
      side: side("from"),
      label: "FROM",
      c: { ...c },
      note: sqSay(authored.from, cross ? `<b>${esc(word)}</b> pairs every row of <b>${esc(a)}</b> with every row of <b>${esc(b)}</b>: ${ra.length} × ${rb.length} = ${ra.length * rb.length} combined rows, before any filter.` : `<b>${esc(word)}</b>: PostgreSQL takes each row of <b>${esc(a)}</b> in turn and compares it with every row of <b>${esc(b)}</b>. A pair joins the result when <code>${esc(cond)}</code> is TRUE.`),
      why: authored.from_why
    });
    ra.forEach((r, i) => {
      const m = rb.filter((x) => V.get(r.ctid + "|" + x.ctid));
      c.cmp += rb.length;
      res.forEach((x) => {
        x.cls = "";
        x.tag = "";
      });
      m.forEach((x) => res.push({ k: `j:${r.ctid}|${x.ctid}`, ka: r.ctid, kb: x.ctid, v: [...r.v, ...x.v], cls: "new" }));
      if (!m.length && outerL) res.push({ k: `j:${r.ctid}|`, ka: r.ctid, kb: null, v: [...r.v, ...cb.map(() => null)], cls: "new", tag: "no match", tagc: "warn" });
      c.out = res.length;
      const clsA = { [r.k]: "cur" }, clsB = {}, tagB = {};
      rb.forEach((x) => {
        if (V.get(r.ctid + "|" + x.ctid)) {
          clsB[x.k] = "cur";
          if (!cross) tagB[x.k] = ["match", "good"];
        } else clsB[x.k] = "fail";
      });
      const vals = aRefs.map((cn) => `${a}.${cn} = ${sqlFmt(r.v[ca.indexOf(cn)]) ?? "NULL"}`).join(", ");
      const who = `Row ${i + 1} of ${esc(a)}${vals ? ` (<code>${esc(vals)}</code>)` : ""}`;
      const note = i === 0 && authored.row ? sqInline(authored.row) : cross ? `${who}: it is paired with all ${rb.length} rows of ${esc(b)}, so ${rb.length} combined rows join the result.` : m.length ? `${who}: ${sqPl(m.length, "row")} of ${esc(b)} make${m.length === 1 ? "s" : ""} the ON test TRUE, so ${m.length === 1 ? "one combined row joins" : m.length + " combined rows join"} the result.` : outerL ? `${who}: no row of ${esc(b)} matches. ${kind} JOIN keeps it anyway, with NULL in every ${esc(b)} column.` : `${who}: no row of ${esc(b)} matches, so this row adds nothing. ${kind === "RIGHT" ? "RIGHT JOIN only keeps unmatched rows of the right table." : "An inner join leaves it out."}`;
      steps.push({ view: view(clsA, clsB, tagB, jl), lines: L("FROM"), side: side("from"), label: `row ${i + 1} of ${a}`, c: { ...c }, note, why: i === 0 ? authored.row_why : "" });
    });
    if (outerR) {
      const used = new Set(res.map((x) => x.kb).filter(Boolean)), um = rb.filter((x) => !used.has(x.ctid));
      res.forEach((x) => {
        x.cls = "";
        x.tag = "";
      });
      um.forEach((x) => res.push({ k: `j:|${x.ctid}`, ka: null, kb: x.ctid, v: [...ca.map(() => null), ...x.v], cls: "new", tag: "no match", tagc: "warn" }));
      c.out = res.length;
      const clsB = {}, tagB = {};
      rb.forEach((x) => {
        clsB[x.k] = used.has(x.ctid) ? "fail" : "cur";
        if (!used.has(x.ctid)) tagB[x.k] = ["no match", "warn"];
      });
      steps.push({
        view: view({}, clsB, tagB, jl),
        lines: L("FROM"),
        side: side("from"),
        label: "unmatched rows of " + b,
        c: { ...c },
        note: sqSay(authored.right, um.length ? `${kind} JOIN also keeps the ${sqPl(um.length, "row")} of ${esc(b)} that no row of ${esc(a)} matched, with NULL in every ${esc(a)} column.` : `Every row of ${esc(b)} found a match, so ${kind} JOIN has nothing more to add.`),
        why: authored.right_why
      });
    }
    const pairs = (await sqQ(db, `SELECT ${a}.ctid::text, ${b}.ctid::text FROM ${K.FROM}`)).rows.map((v) => (v[0] || "") + "|" + (v[1] || "")).sort().join(" ");
    if (pairs !== res.map((x) => (x.ka || "") + "|" + (x.kb || "")).sort().join(" ")) throw new Error(SQ_FAIL);
    let rows = res.map((x) => ({ ...x, cls: "", tag: "" }));
    if (K.WHERE) {
      const W = new Map((await sqQ(db, `SELECT ${a}.ctid::text, ${b}.ctid::text, (${K.WHERE}) IS TRUE, (${K.WHERE}) IS NULL FROM ${K.FROM}`)).rows.map((v) => [(v[0] || "") + "|" + (v[1] || ""), v[2] ? "true" : v[3] ? "unknown" : "false"]));
      const vd = (x) => W.get((x.ka || "") + "|" + (x.kb || ""));
      const tagged = rows.map((x) => ({ ...x, cls: vd(x) === "true" ? "" : "fail", tag: vd(x) === "true" ? "" : vd(x), tagc: vd(x) === "unknown" ? "warn" : "bad" }));
      const keep = rows.filter((x) => vd(x) === "true"), unk = rows.filter((x) => vd(x) === "unknown").length;
      steps.push({
        view: view({}, {}, {}, jl, tagged),
        lines: L("WHERE"),
        side: side("where"),
        label: "WHERE " + sqShort(K.WHERE, 28),
        c: { ...c },
        note: sqSay(authored.where, `<b>WHERE ${esc(K.WHERE)}</b> tests each joined row: ${keep.length} of ${rows.length} pass.${unk ? ` ${unk === 1 ? "One row gives" : unk + " rows give"} UNKNOWN because a NULL from the join was compared, and WHERE drops ${unk === 1 ? "it" : "them"} too.` : ""}`),
        why: authored.where_why
      });
      rows = keep;
    }
    const fq = await sqQ(db, `SELECT ${K.SELECT}, ${a}.ctid::text AS __a, ${b}.ctid::text AS __b FROM ${K.FROM}${sqTail(K)}${sqEnd(K)}`);
    const fcols = fq.fields.slice(0, -2).map((f) => f.name);
    const fin = fq.rows.map((v) => ({ k: `j:${v[v.length - 2] || ""}|${v[v.length - 1] || ""}`, v: v.slice(0, -2), cls: "done" }));
    if (!sqSame(real.rows, fin.map((x) => x.v), "ORDER BY" in K)) throw new Error(SQ_FAIL);
    c.out = fin.length;
    const parts = [K.SELECT.trim() !== "*" ? `<b>SELECT ${esc(sqShort(K.SELECT, 60))}</b> keeps the columns you asked for` : "", K["ORDER BY"] ? `<b>ORDER BY ${esc(K["ORDER BY"])}</b> sorts them` : "", K.LIMIT || K.OFFSET ? "LIMIT and OFFSET keep one slice" : ""].filter(Boolean);
    steps.push({
      view: sqStage([`<div class="sq-pair">${tA({})}${tB({}, {})}</div>`, sqArrow("result"), tR(fin, { name: "result", cap: sqPl(fin.length, "row") + " returned", cols: fcols })]),
      lines: [],
      side: side(K["ORDER BY"] ? "order" : "select"),
      label: "result",
      c: { ...c },
      note: sqSay(authored.done, `${parts.length ? parts.join(", ") + ". " : ""}PostgreSQL returns ${sqPl(fin.length, "row")}.`),
      why: authored.done_why
    });
    return { steps, counters: [["a", `Rows in ${a}`], ["b", `Rows in ${b}`], ["cmp", "Pairs compared"], ["out", "Joined rows"]], sideTitle: "What the database did" };
  }
};
SQL_SIMS.group = {
  async run(db, s, authored) {
    const K = sqClauses(s, SQ_WORDS);
    if (!K.SELECT || !K.FROM) throw new Error("This simulation follows a query of the form SELECT … FROM … GROUP BY … .");
    if (/^distinct\b/i.test(K.SELECT)) throw new Error("DISTINCT together with GROUP BY is not drawn here. The query runs in the Playground.");
    if (/\b(rollup|cube|grouping\s+sets)\b/i.test(K["GROUP BY"] || "")) throw new Error("ROLLUP, CUBE and GROUPING SETS are not drawn here. The query runs in the Playground.");
    const real = await sqReal(db, s);
    const items = sqSplitList(K.SELECT), alias = {};
    items.forEach((it) => {
      const x = sqItem(it);
      if (x.name) alias[x.name.toLowerCase()] = x.expr;
    });
    const gb = K["GROUP BY"] ? sqSplitList(K["GROUP BY"]).map((g) => /^\d+$/.test(g) ? sqItem(items[+g - 1] || g).expr : alias[g.toLowerCase()] || g) : [];
    const aggs = sqCalls(K.SELECT + " , " + (K.HAVING || ""), SQ_AGG_RE);
    const norm = (t) => t.replace(/\s+/g, " ").trim().toLowerCase();
    const disp = [];
    [...gb, ...aggs.map((x) => sqSplitList(x.arg.replace(/^distinct\s+/i, "").replace(/\border\s+by[\s\S]*$/i, ""))[0] || "")].forEach((e) => {
      if (e && e !== "*" && !disp.some((d) => norm(d) === norm(e))) disp.push(e);
    });
    const shown = disp.slice(0, 5), dsql = shown.length ? shown : ["row_number() OVER ()"], dnames = shown.length ? shown.map((e) => sqShort(e, 24)) : ["row"];
    const gkey = gb.length ? `ROW(${gb.join(", ")})::text` : `'all'`;
    const src = await sqQ(db, `SELECT ${dsql.map((e) => `(${e})`).join(", ")}, ${gkey}, ${K.WHERE ? `(${K.WHERE}) IS TRUE` : "true"}${gb.map((g) => `, (${g})`).join("")} FROM ${K.FROM}`);
    const nd = dsql.length;
    if (src.rows.length > 40) throw new Error(`This simulation moves up to 40 rows into groups, and this query starts from ${src.rows.length}. It runs at any size in the Playground.`);
    const rows = src.rows.map((v, i) => ({ k: "s:" + i, v: v.slice(0, nd), g: v[nd], w: v[nd + 1], gv: v.slice(nd + 2) }));
    const kept = rows.filter((r) => r.w);
    const groups = [];
    kept.forEach((r) => {
      let g = groups.find((x) => x.g === r.g);
      if (!g) {
        g = { g: r.g, rows: [], label: gb.length ? gb.map((e, j) => `${sqShort(e, 18)} = ${sqlFmt(r.gv[j]) ?? "NULL"}`).join(", ") : "all rows" };
        groups.push(g);
      }
      g.rows.push(r);
    });
    if (!gb.length && !groups.length) groups.push({ g: "all", rows: [], label: "all rows" });
    const gq = await sqQ(db, `SELECT ${K.SELECT}, ${gkey} AS __g${K.HAVING ? `, (${K.HAVING}) IS TRUE AS __h` : ""} FROM ${K.FROM}${sqTail(K)}${gb.length ? " GROUP BY " + K["GROUP BY"] : ""}${K["ORDER BY"] ? " ORDER BY " + K["ORDER BY"] : ""}`);
    const nOut = gq.fields.length - (K.HAVING ? 2 : 1), outCols = gq.fields.slice(0, nOut).map((f) => f.name);
    const summary = new Map(gq.rows.map((v) => [v[nOut], { v: v.slice(0, nOut), h: K.HAVING ? v[nOut + 1] : true }]));
    if (groups.length !== gq.rows.length || groups.some((g) => !summary.has(g.g))) throw new Error(SQ_FAIL);
    if (groups.length > 14) throw new Error(`This query makes ${groups.length} groups, more than this simulation can lay out (14). It runs in the Playground.`);
    const L = (w) => sqLinesOfClause(s, w), steps = [], c = { read: rows.length, kept: kept.length, groups: 0, out: 0 };
    const side = (cur) => sqOrderSide(K, cur, "agg");
    const srcT = (left2, cls, tag) => sqTbl({ name: "rows", cap: `${left2.length} of ${rows.length}`, cols: dnames, rows: left2.map((r) => ({ k: r.k, v: r.v, cls: cls && cls[r.k] || "", tag: tag && tag[r.k], tagc: "bad" })), cls: "src", empty: "all grouped" });
    const bucketsT = (bs, o = {}) => bs.length ? `<div class="sq-bk">${bs.map((b) => o.sum ? sqTbl({ name: b.label, cap: o.cap ? o.cap(b) : "1 row", cols: outCols, rows: [{ k: "g:" + b.g, v: summary.get(b.g).v, cls: o.cls ? o.cls(b) : "upd", tag: o.tag && o.tag(b), tagc: o.tagc && o.tagc(b) }], cls: "bucket" + (o.dim && o.dim(b) ? " dim" : "") }) : sqTbl({ name: b.label, cap: sqPl(b.rows.length, "row"), cols: dnames, rows: b.rows.map((r) => ({ k: r.k, v: r.v, cls: b.fresh ? "new" : "" })), cls: "bucket", empty: "no rows" })).join("")}</div>` : '<div class="sq-bk"><p class="sq-bk-e">groups appear here</p></div>';
    steps.push({
      view: sqStage([srcT(rows), sqArrow(gb.length ? "GROUP BY" : "one group"), bucketsT([])]),
      lines: L("FROM"),
      side: side("from"),
      label: "FROM",
      c: { ...c, kept: 0 },
      note: sqSay(authored.from, `<b>FROM ${esc(sqShort(K.FROM, 50))}</b>: ${sqPl(rows.length, "row")} to summarise. The table shows only the values the grouping and the totals use.`),
      why: authored.from_why
    });
    let left = rows;
    if (K.WHERE) {
      const cls = {}, tag = {};
      rows.forEach((r) => {
        if (!r.w) {
          cls[r.k] = "fail";
          tag[r.k] = "WHERE: false";
        }
      });
      steps.push({
        view: sqStage([srcT(rows, cls, tag), sqArrow(gb.length ? "GROUP BY" : "one group"), bucketsT([])]),
        lines: L("WHERE"),
        side: side("where"),
        label: "WHERE " + sqShort(K.WHERE, 26),
        c: { ...c },
        note: sqSay(authored.where, `<b>WHERE ${esc(K.WHERE)}</b> runs first, on single rows: ${kept.length} of ${rows.length} pass. Only those are grouped.`),
        why: authored.where_why
      });
      left = kept;
    }
    const placed = [];
    const batch = groups.length > 8 ? 2 : 1;
    for (let j = 0; j < groups.length; j += batch) {
      const now = groups.slice(j, j + batch);
      placed.forEach((b) => b.fresh = false);
      now.forEach((b) => {
        b.fresh = true;
        placed.push(b);
      });
      const done = new Set(placed.flatMap((b) => b.rows.map((r) => r.k)));
      left = left.filter((r) => !done.has(r.k));
      c.groups = placed.length;
      const g = now[0];
      steps.push({
        view: sqStage([srcT(left), sqArrow(gb.length ? "GROUP BY" : "one group"), bucketsT(placed)]),
        lines: L("GROUP BY"),
        side: side("group"),
        label: gb.length ? "group " + sqShort(g.label, 26) : "one group",
        c: { ...c },
        note: j === 0 && authored.group ? sqInline(authored.group) : gb.length ? `Rows with <code>${esc(now.map((x) => x.label).join("</code> and <code>"))}</code> go into ${now.length === 1 ? "their own group" : "their own groups"}: ${now.map((x) => sqPl(x.rows.length, "row")).join(" and ")}.` : `Without GROUP BY, all ${sqPl(g.rows.length, "row")} form <b>one group</b>, so the query returns one summary row.`,
        why: j === 0 ? authored.group_why : ""
      });
    }
    let how = "";
    const g0 = groups[0], s0 = summary.get(g0.g), first = aggs[0];
    if (first && g0) {
      const arg = sqSplitList(first.arg.replace(/^distinct\s+/i, ""))[0] || "", at = shown.findIndex((d) => norm(d) === norm(arg));
      const oi = items.findIndex((it) => norm(sqItem(it).expr) === norm(first.text));
      if (oi >= 0 && oi < nOut) {
        const got = s0.v[oi], vals = at >= 0 ? g0.rows.map((r) => r.v[at]).filter((v) => v !== null && v !== void 0) : [];
        const nums = vals.map(Number), list = vals.map((v) => sqlFmt(v));
        let calc = null, txt = "";
        if (first.name === "count") {
          calc = arg === "*" ? g0.rows.length : vals.length;
          txt = arg === "*" ? `${g0.rows.length} rows` : `${vals.length} values that are not NULL`;
        } else if (at >= 0 && vals.length && nums.every((n) => !isNaN(n)) && /^(sum|avg|min|max)$/.test(first.name) && !/^distinct/i.test(first.arg)) {
          const sum = nums.reduce((x, y) => x + y, 0);
          calc = first.name === "sum" ? sum : first.name === "avg" ? sum / nums.length : first.name === "min" ? Math.min(...nums) : Math.max(...nums);
          txt = first.name === "sum" ? list.length <= 6 ? list.join(" + ") : `the ${list.length} values` : first.name === "avg" ? `${list.length <= 6 ? "(" + list.join(" + ") + ")" : "the total"} ÷ ${nums.length}` : `the ${first.name === "min" ? "smallest" : "largest"} of ${list.length <= 6 ? list.join(", ") : list.length + " values"}`;
        }
        if (calc !== null && Math.abs(calc - Number(got)) <= 1e-6 * Math.max(1, Math.abs(calc))) how = ` For <code>${esc(g0.label)}</code>, <code>${esc(first.text)}</code> is ${esc(txt)} = <b>${esc(sqlFmt(got))}</b>.`;
      }
    }
    steps.push({
      view: sqStage([bucketsT(groups, { sum: true })]),
      lines: L("SELECT"),
      side: side("select"),
      label: "aggregate",
      c: { ...c },
      note: sqSay(authored.agg, `Each group is squashed into <b>one row</b>: the grouped values, plus every aggregate worked out over that group's rows.${how}`),
      why: authored.agg_why
    });
    let survivors = groups;
    if (K.HAVING) {
      const ok = (b) => summary.get(b.g).h;
      survivors = groups.filter(ok);
      steps.push({
        view: sqStage([bucketsT(groups, { sum: true, cls: (b) => ok(b) ? "cur" : "fail", tag: (b) => ok(b) ? "kept" : "dropped", tagc: (b) => ok(b) ? "good" : "bad", dim: (b) => !ok(b) })]),
        lines: L("HAVING"),
        side: side("having"),
        label: "HAVING " + sqShort(K.HAVING, 26),
        c: { ...c },
        note: sqSay(authored.having, `<b>HAVING ${esc(K.HAVING)}</b> tests whole groups, after the totals exist: ${survivors.length} of ${groups.length} pass. WHERE could not do this, because it runs before the groups are made.`),
        why: authored.having_why
      });
    }
    let fin = gq.rows.filter((v) => !K.HAVING || v[nOut + 1]).map((v) => ({ k: "g:" + v[nOut], v: v.slice(0, nOut), cls: "done" }));
    if (K.LIMIT || K.OFFSET) {
      const off = K.OFFSET ? +(await sqQ(db, `SELECT (${K.OFFSET})::bigint`)).rows[0][0] : 0;
      const lim = K.LIMIT && !/^all$/i.test(K.LIMIT) ? +(await sqQ(db, `SELECT (${K.LIMIT})::bigint`)).rows[0][0] : Infinity;
      fin = fin.slice(off, off + lim);
    }
    if (!sqSame(real.rows, fin.map((x) => x.v), "ORDER BY" in K)) throw new Error(SQ_FAIL);
    c.out = fin.length;
    steps.push({
      view: sqStage([sqTbl({ name: "result", cap: sqPl(fin.length, "row") + " returned", cols: outCols, rows: fin, cls: "res" })]),
      lines: [...L("ORDER BY"), ...L("LIMIT")],
      side: side(K["ORDER BY"] ? "order" : "select"),
      label: "result",
      c: { ...c },
      note: sqSay(authored.done, `${K["ORDER BY"] ? `<b>ORDER BY ${esc(K["ORDER BY"])}</b> sorts the summary rows. ` : ""}One row per group: PostgreSQL returns ${sqPl(fin.length, "row")}.`),
      why: authored.done_why
    });
    return { steps, counters: [["read", "Rows read"], ["kept", "Rows grouped"], ["groups", "Groups"], ["out", "Rows in the result"]], sideTitle: "What the database did" };
  }
};
SQL_SIMS.window = {
  async run(db, s, authored) {
    const K = sqClauses(s, SQ_WORDS);
    if (!K.SELECT || !K.FROM) throw new Error("This simulation follows a query of the form SELECT …, f(…) OVER (…) FROM … .");
    if ("GROUP BY" in K || "HAVING" in K) throw new Error("Window functions over grouped rows are not drawn here. The query runs in the Playground.");
    if ("WINDOW" in K) throw new Error("Named windows (WINDOW w AS …) are not drawn here. Write the window inside OVER ( … ) to see it.");
    if (/^distinct\b/i.test(K.SELECT)) throw new Error("DISTINCT with a window function is not drawn here. The query runs in the Playground.");
    const real = await sqReal(db, s);
    const items = sqSplitList(K.SELECT);
    const wi = items.map((it, i) => ({ i, it, bare: sqBlankSubs(it) })).filter((x) => /\bover\s*\(/i.test(x.bare));
    const W = wi[0], ov = W.bare.search(/\bover\s*\(/i), open = W.it.indexOf("(", ov), close = sqParen(W.it, open);
    const spec = W.it.slice(open + 1, close).trim();
    if (!spec && /^\s*\w+\s*$/.test(W.it.slice(ov + 4))) throw new Error("Named windows are not drawn here.");
    const head = W.it.slice(0, ov).trim(), fm = head.match(/^([A-Za-z_]+)\s*\(/), fopen = fm ? head.indexOf("(") : -1;
    const exact = !!fm && sqParen(head, fopen) === head.length - 1;
    const fname = fm ? fm[1].toLowerCase() : "", fArgs = fm ? sqSplitList(head.slice(fopen + 1, sqParen(head, fopen))) : [];
    const part = (spec.match(/^\s*partition\s+by\s+([\s\S]*?)(?=\border\s+by\b|\b(?:rows|range|groups)\s+(?:between|unbounded|current|\d)|$)/i) || [])[1];
    const ord = (spec.match(/\border\s+by\s+([\s\S]*?)(?=\b(?:rows|range|groups)\s+(?:between|unbounded|current|\d)|$)/i) || [])[1];
    const fr = spec.match(/\b(rows|range|groups)\s+((?:between|unbounded|current|\d)[\s\S]*)$/i);
    const bare = [part ? "PARTITION BY " + part.trim() : "", ord ? "ORDER BY " + ord.trim() : ""].join(" ");
    const pItems = part ? sqSplitList(part) : [];
    const argSql = fArgs[0] && fArgs[0] !== "*" && !/^\d+$/.test(fArgs[0]) ? `(${fArgs[0]})` : "NULL";
    const q = await sqQ(db, `SELECT __q.*, row_number() OVER () AS __o FROM (SELECT ${K.SELECT}, row_number() OVER (${bare}) AS __rn, rank() OVER (${bare}) AS __rk, ${part ? `dense_rank() OVER (ORDER BY ${part})` : "1"} AS __p, ${pItems.length ? `json_build_array(${part})::text` : `'[]'`} AS __pv, ${argSql} AS __a FROM ${K.FROM}${sqTail(K)}${sqEnd(K)}) __q`);
    const nOut = q.fields.length - 6, cols = q.fields.slice(0, nOut).map((f) => f.name);
    if (q.rows.length > 30) throw new Error(`This simulation fills in up to 30 rows one at a time, and this query returns ${q.rows.length}. It runs at any size in the Playground.`);
    const stars = items.filter((it) => /(^|\.)\*$/.test(it.trim()));
    if (stars.length > 1) throw new Error("Use at most one * with a window function in this simulation.");
    const width = (it) => /(^|\.)\*$/.test(it.trim()) ? nOut - (items.length - 1) : 1;
    const colOf = (i) => items.slice(0, i).reduce((n, it) => n + width(it), 0);
    const wcols = wi.map((x) => colOf(x.i)), wc = wcols[0];
    const rows = q.rows.map((v) => ({ k: "w:" + v[nOut + 5], v: v.slice(0, nOut), rn: +v[nOut], rk: +v[nOut + 1], p: +v[nOut + 2], pv: JSON.parse(v[nOut + 3]), a: v[nOut + 4], o: +v[nOut + 5] }));
    const parts = [...new Set(rows.map((r) => r.p))].sort((x, y) => x - y).map((p) => rows.filter((r) => r.p === p).sort((x, y) => x.rn - y.rn));
    const plabel = (P) => pItems.length ? pItems.map((e, j) => `${sqShort(e, 18)} = ${sqlFmt(P[0].pv[j]) ?? "NULL"}`).join(", ") : "all rows (one window)";
    const frameOf = (P, idx) => {
      const r = P[idx], n = P.length;
      const peersEnd = () => {
        let j = idx;
        while (j + 1 < n && P[j + 1].rk === r.rk) j++;
        return j;
      }, peersStart = () => {
        let j = idx;
        while (j > 0 && P[j - 1].rk === r.rk) j--;
        return j;
      };
      if (fname === "lag" || fname === "lead") {
        const off = fArgs[1] == null ? 1 : /^\d+$/.test(fArgs[1].trim()) ? +fArgs[1] : null;
        if (off === null) return null;
        const j = fname === "lag" ? idx - off : idx + off;
        return { rows: j >= 0 && j < n ? [j] : [], off };
      }
      if (fname === "row_number") return { rows: [idx] };
      if (/^(rank|dense_rank|percent_rank|cume_dist|ntile)$/.test(fname)) {
        const out2 = [];
        for (let j = 0; j < n; j++) if (P[j].rk === r.rk) out2.push(j);
        return { rows: out2 };
      }
      let lo = 0, hi = n - 1, how = ord ? "def" : "all";
      if (fr) {
        const mode = fr[1].toLowerCase(), t = fr[2].toLowerCase().replace(/\s+/g, " ").trim();
        if (/exclude/.test(t)) return null;
        const m = t.match(/^between (.+) and (.+)$/), x = m ? m[1] : t, y = m ? m[2] : "current row";
        const bound = (b, start) => {
          if (b === "unbounded preceding") return 0;
          if (b === "unbounded following") return n - 1;
          if (b === "current row") return mode === "rows" ? idx : start ? peersStart() : peersEnd();
          const k = b.match(/^(\d+) (preceding|following)$/);
          return k && mode === "rows" ? idx + (k[2] === "preceding" ? -1 : 1) * +k[1] : null;
        };
        lo = bound(x, true);
        hi = bound(y, false);
        if (lo === null || hi === null) return null;
        lo = Math.max(0, lo);
        hi = Math.min(n - 1, hi);
        how = "own";
      } else if (ord) hi = peersEnd();
      const out = [];
      for (let j = lo; j <= hi; j++) out.push(j);
      return { rows: out, how };
    };
    const L = (w) => sqLinesOfClause(s, w), steps = [], c = { rows: rows.length, parts: parts.length, done: 0, read: 0 };
    const side = (cur) => sqOrderSide(K, cur, "window");
    const wline = (() => {
      const at = s.indexOf(W.it);
      if (at < 0) return L("SELECT");
      const a = sqLineOf(s, at), b = sqLineOf(s, at + W.it.length);
      return Array.from({ length: b - a + 1 }, (_, i) => a + i);
    })();
    const filled = /* @__PURE__ */ new Set();
    const cellsOf = (r, cur) => r.v.map((v, j) => wcols.includes(j) && !filled.has(r.k) ? "…" : v);
    const ccOf = (r, cur) => r.v.map((v, j) => wcols.includes(j) ? filled.has(r.k) ? cur ? "chg" : "" : "wait" : "");
    const tbl = (name, list, o = {}) => sqTbl({ name, cap: o.cap || sqPl(list.length, "row"), cols, rows: list.map((r) => ({ k: r.k, v: cellsOf(r), cc: ccOf(r, o.cur === r.k), cls: o.cls && o.cls[r.k] || "", tag: o.tag && o.tag[r.k], tagc: "good" })), cls: o.tcls || "src" });
    const byOut = rows.slice().sort((x, y) => x.o - y.o);
    steps.push({
      view: sqStage([tbl("rows", byOut)]),
      lines: L("FROM"),
      side: side("from"),
      label: "FROM",
      c: { ...c },
      note: sqSay(authored.from, `<b>FROM ${esc(sqShort(K.FROM, 40))}</b>${K.WHERE ? ` and <b>WHERE</b>` : ""}: ${sqPl(rows.length, "row")}. The window column${wi.length > 1 ? "s start" : " starts"} empty.`),
      why: authored.from_why
    });
    const ptables = (o = {}) => `<div class="sq-bk">${parts.map((P) => tbl(plabel(P), P, { ...o, tcls: "bucket" })).join("")}</div>`;
    steps.push({
      view: sqStage([ptables()]),
      lines: wline,
      side: side("window"),
      label: "OVER (" + sqShort(spec, 24) + ")",
      c: { ...c },
      note: sqSay(authored.split, `<b>OVER (${esc(spec)})</b>: ${part ? `PARTITION BY splits the rows into ${sqPl(parts.length, "group")}` : "with no PARTITION BY, all rows form one window"}${ord ? `, and ORDER BY ${esc(ord.trim())} sorts each one` : ""}. Unlike GROUP BY, every row stays: each one just gets a new value.`),
      why: authored.split_why
    });
    let shownFirst = false;
    for (const P of parts) {
      for (let idx = 0; idx < P.length; idx++) {
        const r = P[idx], F = frameOf(P, idx), val = r.v[wc];
        filled.add(r.k);
        c.done++;
        const cls = {};
        if (F) F.rows.forEach((j) => {
          cls[P[j].k] = "frm";
        });
        cls[r.k] = "cur";
        if (F) c.read = F.rows.length;
        let calc = "";
        if (exact && F && F.how && /^(sum|count|avg|min|max)$/.test(fname) && !/^distinct/i.test(fArgs[0] || "")) {
          const vals = F.rows.map((j) => P[j].a).filter((v2) => v2 !== null && v2 !== void 0), nums = vals.map(Number);
          const want = fname === "count" ? fArgs[0] === "*" ? F.rows.length : vals.length : !nums.length ? null : fname === "sum" ? nums.reduce((x, y) => x + y, 0) : fname === "avg" ? nums.reduce((x, y) => x + y, 0) / nums.length : fname === "min" ? Math.min(...nums) : Math.max(...nums);
          const got = val === null ? null : Number(val);
          if (want === null ? got !== null : Math.abs(want - got) > 1e-6 * Math.max(1, Math.abs(want))) throw new Error(SQ_FAIL);
          const ls = vals.map((v2) => sqlFmt(v2));
          calc = fname === "sum" ? ls.length <= 6 ? ls.join(" + ") : `the ${ls.length} values` : fname === "count" ? sqPl(fArgs[0] === "*" ? F.rows.length : vals.length, "row") : fname === "avg" ? `${ls.length <= 5 ? "(" + ls.join(" + ") + ")" : "their total"} ÷ ${ls.length}` : `the ${fname === "min" ? "smallest" : "largest"} of ${ls.length <= 6 ? ls.join(", ") : ls.length + " values"}`;
        }
        const v = `<b>${esc(sqlFmt(val) ?? "NULL")}</b>`, pos = `Row ${idx + 1} of ${parts.length > 1 ? `<code>${esc(plabel(P))}</code>` : "the window"}`;
        const peers = F ? F.rows.length : 1;
        let note;
        if (fname === "row_number") note = `${pos}${ord ? ` in order of <code>${esc(ord.trim())}</code>` : ""}, so <b>row_number</b> = ${v}.${ord ? "" : " With no ORDER BY in OVER, that order is whatever order the rows arrived in."}`;
        else if (fname === "rank") note = `${pos}: ${r.rk - 1} row${r.rk - 1 === 1 ? " comes" : "s come"} strictly before it${peers > 1 ? `, and ${peers - 1} other${peers - 1 === 1 ? " row ties" : " rows tie"} with it` : ""}, so <b>rank</b> = ${v}.${peers > 1 ? " Ties share a rank, and the next rank skips ahead." : ""}`;
        else if (fname === "dense_rank") note = `${pos}: <b>dense_rank</b> = ${v}, the number of different values up to and including this one${peers > 1 ? `. It ties with ${peers - 1} other${peers - 1 === 1 ? " row" : " rows"}` : ""}. No gaps after ties.`;
        else if ((fname === "lag" || fname === "lead") && F) note = `${pos}: <code>${esc(head)}</code> looks ${F.off} row${F.off === 1 ? "" : "s"} ${fname === "lag" ? "back" : "ahead"}. ${F.rows.length ? `That row has <code>${esc(fArgs[0])}</code> = ${v}.` : `There is no such row in this ${parts.length > 1 ? "partition" : "window"}, so the answer is ${v}${fArgs[2] ? " (the default you gave)" : ""}.`}`;
        else if (calc) note = `${pos}: <code>${esc(head)}</code> reads ${F.how === "def" ? "from the first row up to this one" + (peers > idx + 1 ? " and its ties" : "") : F.how === "all" ? `the whole ${parts.length > 1 ? "partition" : "window"}` : `rows ${F.rows[0] + 1} to ${F.rows[F.rows.length - 1] + 1}`}: ${esc(calc)} = ${v}.`;
        else note = `${pos}: <code>${esc(sqShort(head, 40))}</code> = ${v}.`;
        if (!shownFirst && authored.row) {
          note = sqInline(authored.row);
        }
        steps.push({ view: sqStage([ptables({ cls, cur: r.k })]), lines: wline, side: side("window"), label: `row ${idx + 1}${parts.length > 1 ? " of " + sqShort(plabel(P), 20) : ""}`, c: { ...c }, note, why: !shownFirst ? authored.row_why : "" });
        shownFirst = true;
      }
    }
    if (!sqSame(real.rows, byOut.map((r) => r.v), "ORDER BY" in K)) throw new Error(SQ_FAIL);
    steps.push({
      view: sqStage([tbl("result", byOut, { cap: sqPl(rows.length, "row") + " returned", tcls: "res" })]),
      lines: L("ORDER BY"),
      side: side(K["ORDER BY"] ? "order" : "select"),
      label: "result",
      c: { ...c, read: 0 },
      note: sqSay(authored.done, K["ORDER BY"] ? `<b>ORDER BY ${esc(K["ORDER BY"])}</b> puts the rows in their final order. Every input row is still here, each with its new value.` : `Every input row is still here, each with its new value. There is no ORDER BY at the end, so PostgreSQL returns them in the order it worked them out.`),
      why: authored.done_why
    });
    return { steps, counters: [["rows", "Rows"], ["parts", parts.length > 1 || part ? "Partitions" : "Windows"], ["done", "Values filled in"], ["read", "Rows this value reads"]], sideTitle: "What the database did" };
  }
};
SQL_SIMS.setop = {
  async run(db, s, authored) {
    const top = sqClauses(s, ["UNION", "INTERSECT", "EXCEPT"]), hits = top._hits;
    if (hits.length !== 1) throw new Error("This simulation follows one UNION, INTERSECT or EXCEPT between two queries. Longer chains run in the Playground.");
    const h = hits[0], op = h.w;
    let rest = s.slice(h.i + op.length).trim(), all = false;
    const am = rest.match(/^(all|distinct)\b/i);
    if (am) {
      all = am[1].toLowerCase() === "all";
      rest = rest.slice(am[0].length).trim();
    }
    const tl = sqClauses(rest, ["ORDER BY", "LIMIT", "OFFSET"]), cut = tl._hits.length ? tl._hits[0].i : rest.length;
    const unwrap = (x) => {
      x = x.trim();
      return x[0] === "(" && sqParen(x, 0) === x.length - 1 ? x.slice(1, -1).trim() : x;
    };
    const left = unwrap(s.slice(0, h.i)), right = unwrap(rest.slice(0, cut)), tail = rest.slice(cut).trim();
    const real = await sqReal(db, s);
    const qa = await sqQ(db, left), qb = await sqQ(db, right);
    if (qa.rows.length > 20 || qb.rows.length > 20) throw new Error("This simulation lays out up to 20 rows from each side. The query runs at any size in the Playground.");
    const cols = real.fields.map((f) => f.name);
    const A = qa.rows.map((v, i) => ({ k: "a:" + i, v, key: sqRowKey(v) })), B = qb.rows.map((v, i) => ({ k: "b:" + i, v, key: sqRowKey(v) }));
    const name = op + (all ? " ALL" : "");
    const lineA = Array.from({ length: sqLineOf(s, h.i) }, (_, i) => i + 1).slice(0, -1), opLine = sqLineOf(s, h.i);
    const lineB = Array.from({ length: sqLineOf(s, h.i + op.length + rest.length - (rest.length - cut)) - opLine }, (_, i) => opLine + i + 1);
    const steps = [], c = { a: A.length, b: B.length, out: 0 };
    const T = (nm, rs, o = {}) => sqTbl({ name: nm, cap: o.cap || sqPl(rs.length, "row"), cols, rows: rs.map((r) => ({ k: r.k, v: r.v, cls: o.cls && o.cls[r.k] || "", tag: o.tag && o.tag[r.k] && o.tag[r.k][0], tagc: o.tag && o.tag[r.k] && o.tag[r.k][1] })), cls: o.tcls || "src", empty: o.empty || "no rows" });
    const pair = (o = {}) => `<div class="sq-pair">${T("first query", A, o.a || {})}${T("second query", B, o.b || {})}</div>`;
    const sideTxt = `<p class="sq-ord-n">Both queries run on their own first. ${op === "UNION" ? "UNION stacks their rows" : op === "INTERSECT" ? "INTERSECT keeps rows found in both" : "EXCEPT keeps rows of the first that the second does not have"}${all ? ", counting copies" : ", and removes copies"}.${tail ? " ORDER BY and LIMIT at the end apply to the combined result." : ""}</p>`;
    steps.push({
      view: sqStage([pair(), sqArrow(name), T("result", [], { tcls: "res", empty: "nothing yet" })]),
      lines: [...lineA, ...lineB],
      side: sideTxt,
      label: "both queries",
      c: { ...c },
      note: sqSay(authored.from, `Both queries run on their own: the first returns ${sqPl(A.length, "row")}, the second ${sqPl(B.length, "row")}. They must have the same number of columns, with matching types. The result takes its column names from the first query.`),
      why: authored.from_why
    });
    let kept;
    const count = (list, key) => list.filter((x) => x.key === key).length;
    if (op === "UNION") {
      const stacked = [...A, ...B], seen = /* @__PURE__ */ new Set(), dup = {};
      stacked.forEach((r) => {
        if (seen.has(r.key)) dup[r.k] = ["copy", "warn"];
        seen.add(r.key);
      });
      const nd = Object.keys(dup).length;
      steps.push({
        view: sqStage([T("first query + second query", stacked, { tcls: "res", cls: all ? {} : Object.fromEntries(Object.keys(dup).map((k) => [k, "dup"])), tag: all ? {} : dup })]),
        lines: [opLine],
        side: sideTxt,
        label: name,
        c: { ...c, out: stacked.length },
        note: sqSay(authored.op, all ? `<b>UNION ALL</b> stacks the second result under the first: ${sqPl(stacked.length, "row")}, copies and all. Nothing is compared, so it is the cheaper choice.` : `<b>UNION</b> stacks the two results, ${sqPl(stacked.length, "row")}, and marks ${nd ? `${sqPl(nd, "row")} that ${nd === 1 ? "is a copy" : "are copies"} of a row already there` : "no copies: every row is different"}.`),
        why: authored.op_why
      });
      kept = all ? stacked : stacked.filter((r) => !dup[r.k]);
      if (!all && nd) steps.push({
        view: sqStage([T("result", kept, { tcls: "res" })]),
        lines: [opLine],
        side: sideTxt,
        label: "remove copies",
        c: { ...c, out: kept.length },
        note: sqSay(authored.dedupe, `The copies are removed: ${sqPl(kept.length, "different row")} remain. Two NULLs count as the same here.`)
      });
    } else {
      const inB = (r) => B.some((x) => x.key === r.key);
      if (all) {
        const used = {};
        kept = A.filter((r) => {
          used[r.key] = (used[r.key] || 0) + 1;
          const nb = count(B, r.key);
          return op === "INTERSECT" ? used[r.key] <= nb : used[r.key] > nb;
        });
      } else {
        const seen = /* @__PURE__ */ new Set();
        kept = A.filter((r) => {
          if (seen.has(r.key)) return false;
          const ok = op === "INTERSECT" ? inB(r) : !inB(r);
          if (ok) seen.add(r.key);
          return ok;
        });
      }
      const keep = new Set(kept.map((r) => r.k)), tagA = {}, clsA = {}, clsB = {};
      A.forEach((r) => {
        tagA[r.k] = [inB(r) ? "in both" : "only first", inB(r) === (op === "INTERSECT") ? "good" : "bad"];
        clsA[r.k] = keep.has(r.k) ? "cur" : "fail";
      });
      B.forEach((r) => {
        clsB[r.k] = A.some((x) => x.key === r.key) ? "cur" : "fail";
      });
      steps.push({
        view: sqStage([pair({ a: { cls: clsA, tag: tagA }, b: { cls: clsB } }), sqArrow(name), T("result", [], { tcls: "res", empty: "nothing yet" })]),
        lines: [opLine],
        side: sideTxt,
        label: name,
        c: { ...c },
        note: sqSay(authored.op, op === "INTERSECT" ? `<b>${name}</b> checks each row of the first result against the second: ${sqPl(A.filter(inB).length, "row")} ${A.filter(inB).length === 1 ? "is" : "are"} in both.` : `<b>${name}</b> checks each row of the first result against the second: ${sqPl(A.filter((r) => !inB(r)).length, "row")} ${A.filter((r) => !inB(r)).length === 1 ? "is" : "are"} only in the first.`),
        why: authored.op_why
      });
      c.out = kept.length;
      steps.push({
        view: sqStage([`<div class="sq-pair">${T("first query", A.filter((r) => !keep.has(r.k)), { cap: sqPl(A.length, "row"), cls: Object.fromEntries(A.map((r) => [r.k, "fail"])), empty: "all moved" })}${T("second query", B)}</div>`, sqArrow(name), T("result", kept, { tcls: "res" })]),
        lines: [opLine],
        side: sideTxt,
        label: "result rows",
        c: { ...c },
        note: sqSay(authored.keep, `${sqPl(kept.length, "row")} ${kept.length === 1 ? "moves" : "move"} into the result${all ? "" : ", each value once"}.`)
      });
    }
    const pool = kept.slice(), fin = [];
    for (const v of real.rows) {
      const key = sqRowKey(v), j = pool.findIndex((r) => r.key === key);
      if (j < 0) throw new Error(SQ_FAIL);
      fin.push({ ...pool[j], cls: "done" });
      pool.splice(j, 1);
    }
    if (!/\blimit\b|\boffset\b/i.test(tail) && pool.length) throw new Error(SQ_FAIL);
    c.out = fin.length;
    steps.push({
      view: sqStage([T("result", fin, { tcls: "res", cap: sqPl(fin.length, "row") + " returned" })]),
      lines: tail ? [sqLineOf(s, s.length)] : [],
      side: sideTxt,
      label: "result",
      c: { ...c },
      note: sqSay(authored.done, `${tail ? `<b>${esc(tail)}</b> applies to the combined result. ` : ""}PostgreSQL returns ${sqPl(fin.length, "row")}.`),
      why: authored.done_why
    });
    return { steps, counters: [["a", "Rows from the first query"], ["b", "Rows from the second"], ["out", "Rows in the result"]], sideTitle: "What the database did" };
  }
};
function sqParseWith(s) {
  const m = s.match(/^\s*with\s+(recursive\s+)?/i);
  if (!m) return null;
  let i = m[0].length;
  const ctes = [];
  for (; ; ) {
    const nm = s.slice(i).match(/^\s*("?[A-Za-z_]\w*"?)\s*(\(([^)]*)\))?\s*as\s+(?:(?:not\s+)?materialized\s+)?\(/i);
    if (!nm) return null;
    const open = i + nm[0].length - 1, close = sqParen(s, open);
    if (close < 0) return null;
    ctes.push({ name: nm[1].replace(/"/g, ""), cols: nm[3] ? nm[3].split(",").map((x) => x.trim()) : null, body: s.slice(open + 1, close).trim(), at: open + 1, end: close });
    i = close + 1;
    const cm = s.slice(i).match(/^\s*,/);
    if (cm) {
      i += cm[0].length;
      continue;
    }
    break;
  }
  const lead = s.slice(i).match(/^\s*/)[0].length;
  return { recursive: !!m[1], ctes, main: s.slice(i + lead), mainAt: i + lead };
}
var sqSpan = (s, a, b) => {
  const x = sqLineOf(s, a), y = sqLineOf(s, b);
  return Array.from({ length: y - x + 1 }, (_, i) => x + i);
};
SQL_SIMS.cte = {
  async run(db, s, authored) {
    const W = sqParseWith(s);
    if (!W || !W.ctes.length || !W.main) throw new Error("This simulation could not read the WITH clause. Write it as WITH name AS ( … ) SELECT … .");
    await sqReal(db, s);
    const steps = [], shown = [];
    for (const [j, q] of W.ctes.entries()) {
      try {
        await db.exec(`CREATE TEMP TABLE ${sqIdent(q.name)}${q.cols ? "(" + q.cols.join(", ") + ")" : ""} AS ${q.body}`);
      } catch (e) {
        throw new Error("PostgreSQL rejected the WITH query " + q.name + ": " + sqlErr(e).message);
      }
      const r = await sqQ(db, `SELECT * FROM ${sqIdent(q.name)}`), n = r.rows.length;
      shown.forEach((t) => t.fresh = false);
      shown.push({ name: q.name, cols: r.fields.map((f) => f.name), rows: r.rows.slice(0, 12), n, fresh: true });
      steps.push({
        view: sqStage([`<div class="sq-bk">${shown.map((t) => sqTbl({ name: t.name, cap: t.n > 12 ? `first 12 of ${t.n} rows` : sqPl(t.n, "row"), cols: t.cols, rows: t.rows.map((v, i) => ({ k: `c:${t.name}:${i}`, v, cls: t.fresh ? "new" : "" })), cls: "bucket", empty: "no rows" })).join("")}</div>`]),
        lines: sqSpan(s, q.at, q.end),
        side: `<p class="sq-ord-n">WITH runs first. Each named query becomes a temporary result that the main query reads like a table.</p>`,
        label: "WITH " + q.name,
        c: {},
        note: sqSay(j === 0 ? authored.cte : authored["cte" + (j + 1)], `<b>WITH ${esc(q.name)} AS ( … )</b>: PostgreSQL works out this query first and names the result <b>${esc(q.name)}</b>: ${sqPl(n, "row")}.${j ? "" : " The main query can read it like a table."}`),
        why: j === 0 ? authored.cte_why : ""
      });
    }
    const shape = sqShape(W.main);
    if (shape === "cte" || shape === "recursive") throw new Error("A WITH inside the main query is not drawn here.");
    const sub = await SQL_SIMS[shape].run(db, W.main, authored);
    const off = sqLineOf(s, W.mainAt) - 1;
    sub.steps.forEach((st) => {
      st.lines = (st.lines || []).map((n) => n + off);
    });
    return { ...sub, steps: [...steps, ...sub.steps] };
  }
};
SQL_SIMS.recursive = {
  async run(db, s, authored) {
    const W = sqParseWith(s);
    if (!W || !W.recursive || !W.main) throw new Error("This simulation could not read the WITH RECURSIVE clause.");
    if (W.ctes.length !== 1) throw new Error("This simulation follows one recursive query. Several WITH queries together run in the Playground.");
    const q = W.ctes[0], P = sqClauses(q.body, ["UNION"]);
    if (P._hits.length !== 1) throw new Error(`A recursive query needs two parts joined by UNION or UNION ALL: a starting query, and a query that reads ${q.name}.`);
    const h = P._hits[0];
    let anchor = q.body.slice(0, h.i).trim(), rec = q.body.slice(h.i + 5).trim(), all = false;
    const am = rec.match(/^(all|distinct)\b/i);
    if (am) {
      all = am[1].toLowerCase() === "all";
      rec = rec.slice(am[0].length).trim();
    }
    const recW = rec.replace(new RegExp(`(^|[^\\w."])("?)${q.name}\\2(?![\\w"])`, "gi"), "$1__work");
    if (recW === rec) throw new Error(`The second part of a recursive query must read ${q.name} itself.`);
    const colsTxt = q.cols ? "(" + q.cols.join(", ") + ")" : "";
    const pg = (e, what) => new Error(`PostgreSQL rejected the ${what}: ${sqlErr(e).message}`);
    try {
      await db.exec(`CREATE TEMP TABLE __acc${colsTxt} AS ${all ? anchor : `SELECT DISTINCT * FROM (${anchor}) __s`}`);
    } catch (e) {
      throw pg(e, "starting query");
    }
    const cols = (await sqQ(db, "SELECT * FROM __acc LIMIT 0")).fields.map((f) => f.name), cl = "(" + cols.map(sqIdent).join(", ") + ")";
    await db.exec(`CREATE TEMP TABLE __work${cl} AS SELECT * FROM __acc`);
    const rounds = [(await sqQ(db, "SELECT * FROM __acc")).rows];
    let total = rounds[0].length;
    for (let k = 1; ; k++) {
      if (k > 30) throw new Error("The recursion was still finding new rows after 30 rounds, so this simulation stopped it. Check that the second part has a condition that makes it stop.");
      try {
        await db.exec(`CREATE TEMP TABLE __next${cl} AS ${all ? `SELECT * FROM (${recW}) __s` : `SELECT * FROM (${recW}) __s EXCEPT SELECT * FROM __acc`}`);
      } catch (e) {
        throw pg(e, "recursive part");
      }
      const nx = (await sqQ(db, "SELECT * FROM __next")).rows;
      rounds.push(nx);
      total += nx.length;
      if (total > 60) throw new Error("This recursion makes more than 60 rows, more than this simulation lays out. It runs in the Playground.");
      await db.exec("INSERT INTO __acc SELECT * FROM __next; DROP TABLE __work; ALTER TABLE __next RENAME TO __work;");
      if (!nx.length) break;
    }
    const acc = rounds.flat();
    const realCte = await sqReal(db, `WITH RECURSIVE ${sqIdent(q.name)}${colsTxt} AS (${q.body}) SELECT * FROM ${sqIdent(q.name)}`);
    if (!sqSame(realCte.rows, acc, false)) throw new Error(SQ_FAIL);
    const real = await sqReal(db, s);
    await db.exec(`DROP TABLE IF EXISTS __work; CREATE TEMP TABLE ${sqIdent(q.name)} AS SELECT * FROM __acc; DROP TABLE __acc;`);
    const mine = await sqQ(db, W.main);
    const ordered = "ORDER BY" in sqClauses(W.main, SQ_WORDS);
    if (!sqSame(real.rows, mine.rows, ordered)) throw new Error(SQ_FAIL);
    const linesA = sqSpan(s, q.at, q.at + h.i), linesR = sqSpan(s, q.at + h.i, q.end), linesM = sqSpan(s, W.mainAt, s.length);
    const keyed = rounds.map((rs, k) => rs.map((v, i) => ({ k: `r:${k}:${i}`, v })));
    const steps = [], c = { round: 0, fresh: 0, total: 0 };
    const tb = (nm, rs, o = {}) => sqTbl({ name: nm, cap: o.cap || sqPl(rs.length, "row"), cols, rows: rs.map((r) => ({ k: o.pre ? o.pre + r.k : r.k, v: r.v, cls: o.cls || "" })), cls: o.tcls || "src", empty: o.empty || "no rows" });
    const sideTxt = `<p class="sq-ord-n">A recursive query runs its starting part once, then runs the second part again and again on the rows the last round found (the working table), until a round finds nothing new.</p>`;
    const soFar = (k) => keyed.slice(0, k).flat();
    steps.push({
      view: sqStage([tb("starting rows", keyed[0], { cls: "new" }), sqArrow(), tb(q.name + " so far", [], { tcls: "res", empty: "nothing yet" })]),
      lines: linesA,
      side: sideTxt,
      label: "starting query",
      c: { round: 0, fresh: keyed[0].length, total: 0 },
      note: sqSay(authored.anchor, `The starting query runs once and returns ${sqPl(keyed[0].length, "row")}. They are the first rows of <b>${esc(q.name)}</b>, and the first working table.`),
      why: authored.anchor_why
    });
    for (let k = 1; k < keyed.length; k++) {
      const work = keyed[k - 1], fresh = keyed[k];
      c.round = k;
      c.total = soFar(k).length;
      steps.push({
        view: sqStage([tb("working table", work, { pre: "w", cap: `round ${k - 1}: ${sqPl(work.length, "row")}` }), sqArrow("recursive part"), tb(`new in round ${k}`, fresh, { cls: "new", empty: "no new rows" }), sqArrow(), tb(q.name + " so far", soFar(k), { tcls: "res" })]),
        lines: linesR,
        side: sideTxt,
        label: `round ${k}`,
        c: { ...c, fresh: fresh.length },
        note: k === 1 && authored.round ? sqInline(authored.round) : fresh.length ? `Round ${k}: the second part reads the ${sqPl(work.length, "row")} found last round and finds ${sqPl(fresh.length, "new row")}${all ? "" : " (UNION drops any it has seen before)"}.` : `Round ${k}: the second part reads the ${sqPl(work.length, "row")} found last round and finds <b>nothing new</b>, so the recursion stops.`,
        why: k === 1 ? authored.round_why : ""
      });
      if (fresh.length) {
        c.total = soFar(k + 1).length;
        steps.push({
          view: sqStage([tb("working table", fresh, { pre: "w", cap: `round ${k}: ${sqPl(fresh.length, "row")}` }), sqArrow("recursive part"), tb(`new in round ${k + 1}`, [], { empty: "not run yet" }), sqArrow(), tb(q.name + " so far", soFar(k + 1), { tcls: "res" })]),
          lines: linesR,
          side: sideTxt,
          label: "",
          c: { ...c, fresh: 0 },
          note: `They join <b>${esc(q.name)}</b> (${sqPl(c.total, "row")} now) and become the working table for round ${k + 1}.`
        });
      }
    }
    const fin = mine.rows.map((v, i) => ({ k: "f:" + i, v, cls: "done" }));
    steps.push({
      view: sqStage([tb(q.name, acc.map((v, i) => ({ k: "all:" + i, v })), { cap: sqPl(acc.length, "row") }), sqArrow("main query"), sqTbl({ name: "result", cap: sqPl(fin.length, "row") + " returned", cols: mine.fields.map((f) => f.name), rows: fin, cls: "res" })]),
      lines: linesM,
      side: sideTxt,
      label: "main query",
      c: { ...c, fresh: 0, total: acc.length },
      note: sqSay(authored.done, `The main query reads <b>${esc(q.name)}</b> like a table: PostgreSQL returns ${sqPl(fin.length, "row")}.`),
      why: authored.done_why
    });
    return { steps, counters: [["round", "Round"], ["fresh", "New rows this round"], ["total", `Rows in ${q.name}`]], sideTitle: "What the database did" };
  }
};
window.LR_SQL_SIM = { shape: (s) => sqShape(s), build: (C, sql) => SQL_SIMS[C.sim || "query"].build(C, sql) };

// src/js/47-sql-sims3.js
import { esc as esc2 } from "lr-shell";
import { sqInline as sqInline2 } from "lr-shell";
async function sqInspect(db) {
  await db.exec("CREATE EXTENSION IF NOT EXISTS pageinspect");
}
var sqBlk = (t) => +t.slice(1, t.indexOf(","));
var sqOff = (t) => +t.slice(t.indexOf(",") + 1, -1);
function sqPlanNodes(p) {
  const out = [];
  (function walk(n, d) {
    out.push({ n, d });
    (n.Plans || []).forEach((c) => walk(c, d + 1));
  })(p.Plan, 0);
  return out;
}
var sqNodePages = (n) => (n["Shared Hit Blocks"] || 0) + (n["Shared Read Blocks"] || 0);
var sqMs = (v) => v == null ? "" : v < 1 ? v.toFixed(3) + " ms" : v.toFixed(2) + " ms";
async function sqForced(db, s, force) {
  const sets = {
    seq: ["enable_indexscan", "enable_bitmapscan", "enable_indexonlyscan"],
    index: ["enable_seqscan"],
    nested: ["enable_hashjoin", "enable_mergejoin"],
    hash: ["enable_nestloop", "enable_mergejoin"],
    merge: ["enable_nestloop", "enable_hashjoin"]
  }[force] || [];
  for (const x of sets) await db.exec(`SET ${x} = off`);
  try {
    await sqlExplain(db, s);
    return await sqlExplain(db, s);
  } finally {
    for (const x of sets) await db.exec(`RESET ${x}`);
  }
}
async function sqOneTable(db, s, what) {
  const K = sqClauses(s, SQ_WORDS);
  if (!K.SELECT || !K.FROM) throw new Error(`This ${what} follows a query of the form SELECT … FROM table WHERE … .`);
  const from = K.FROM.trim();
  if (/\bjoin\b/i.test(from) || sqSplitList(from).length > 1 || sqSubs(from, []).length) throw new Error(`This ${what} follows a query on one table. Joins have their own lessons.`);
  const parts = from.split(/\s+/), tname = parts[0], alias = parts.length > 1 ? parts[parts.length - 1] : tname;
  return { K, T: await sqResolve(db, tname), alias, aliasSql: alias !== tname ? alias : "" };
}
async function sqRelPages(db, T) {
  return +(await sqQ(db, `SELECT pg_relation_size('${T.q.replace(/'/g, "''")}'::regclass) / current_setting('block_size')::int`)).rows[0][0];
}
function sqPageGrid(pages, o = {}) {
  return `<div class="sq-heap ${o.cls || ""}" aria-label="${esc2(o.label || "table pages")}">${pages.map((p) => {
    const st = o.state ? o.state(p) : "";
    return `<div class="sq-hp ${st}" data-k="pg:${p.blk}" title="page ${p.blk}: ${p.n} rows${p.hit.size ? ", " + p.hit.size + " match" : ""}"><b>${p.blk}</b><span class="sq-hp-c">${Array.from({ length: p.max }, (_, i) => `<i class="${!p.live.has(i + 1) ? "empty" : p.hit.has(i + 1) ? "hit" : ""}"></i>`).join("")}</span></div>`;
  }).join("")}</div>`;
}
function sqBars(rows, unit) {
  const max = Math.max(1, ...rows.map((r) => r.v));
  return `<div class="sq-bars">${rows.map((r) => `<div class="sq-vbar ${r.cls || ""}" data-k="bar:${esc2(r.k)}"><span class="l">${esc2(r.label)}</span><span class="t"><i style="width:${Math.max(2, r.v / max * 100).toFixed(1)}%"></i></span><span class="v tnum">${r.v.toLocaleString("en-US")} ${esc2(unit || "")}</span></div>`).join("")}</div>`;
}
function sqPlanTree(p, o = {}) {
  const rec = (n) => {
    const loops = n["Actual Loops"] || 1;
    return `<div class="sq-pnode ${o.lit && o.lit(n) ? "lit" : ""} ${o.done && o.done(n) ? "done" : ""}"><p class="h"><b>${esc2(n["Node Type"])}</b>${n["Relation Name"] ? ` on ${esc2(n["Relation Name"])}` : ""}${n["Index Name"] ? ` using ${esc2(n["Index Name"])}` : ""}</p>
      <p class="m tnum">${n["Actual Rows"] != null ? `${n["Actual Rows"]}${loops > 1 ? " × " + loops + " loops" : ""} rows (estimated ${n["Plan Rows"]})` : `estimated ${n["Plan Rows"]} rows`} · ${sqNodePages(n)} pages · cost ${n["Total Cost"]}</p>${(n.Plans || []).length ? `<div class="kids">${n.Plans.map(rec).join("")}</div>` : ""}</div>`;
  };
  return `<div class="sq-ptree">${rec(p.Plan)}</div>`;
}
function sqKeyOf(data, type) {
  if (!data) return "−∞";
  const b = data.trim().split(/\s+/).map((h) => parseInt(h, 16));
  if (/^(integer|smallint|bigint)$/.test(type)) {
    const n = type === "smallint" ? 2 : type === "integer" ? 4 : 8;
    let v = 0n;
    for (let i = n - 1; i >= 0; i--) v = v << 8n | BigInt(b[i] || 0);
    if (v >= 1n << BigInt(n * 8 - 1)) v -= 1n << BigInt(n * 8);
    return v.toString();
  }
  if (/^(text|character varying)$/.test(type) && b[0] & 1) {
    const len = b[0] >> 1;
    return "'" + new TextDecoder().decode(new Uint8Array(b.slice(1, len))) + "'";
  }
  return b.slice(0, 8).map((x) => x.toString(16).padStart(2, "0")).join(" ");
}
SQL_SIMS.scan = {
  async build(C, sql) {
    const s = sql.trim().replace(/;\s*$/, "");
    if (sqlSplit(s).length !== 1) throw new Error("This simulation follows one SELECT statement.");
    const authored = s === C.sql.trim().replace(/;\s*$/, "") ? C.say || {} : {};
    return sqlLab(sqlSetupOf(C), (db) => SQL_SIMS.scan.run(db, s, authored, C));
  },
  async run(db, s, authored, C) {
    const { K, T, aliasSql } = await sqOneTable(db, s, "simulation");
    const real = await sqReal(db, s);
    await sqInspect(db);
    const where = K.WHERE;
    const all = (await sqQ(db, `SELECT ctid::text, ${where ? `(${where}) IS TRUE` : "true"} FROM ${T.q} ${aliasSql}`)).rows;
    const npages = await sqRelPages(db, T);
    if (npages > 48) throw new Error(`This table has ${npages} pages, more than this simulation draws (48). The query runs in the Playground.`);
    const pages = Array.from({ length: npages }, (_, blk) => ({ blk, n: 0, max: 0, live: /* @__PURE__ */ new Set(), hit: /* @__PURE__ */ new Set() }));
    all.forEach(([t, ok]) => {
      const p = pages[sqBlk(t)];
      if (!p) return;
      const o = sqOff(t);
      p.n++;
      p.live.add(o);
      p.max = Math.max(p.max, o);
      if (ok) p.hit.add(o);
    });
    const total = all.length, matches = all.filter((r) => r[1]).length;
    const chosen = await sqForced(db, s, null), seqP = await sqForced(db, s, "seq"), idxP = await sqForced(db, s, "index");
    const scanOf = (p) => sqPlanNodes(p).map((x) => x.n).find((n) => /Scan$/.test(n["Node Type"]) && (n["Relation Name"] || n["Index Name"])) || p.Plan;
    const kindOf = (p) => scanOf(p)["Node Type"];
    const hasIdx = kindOf(idxP) !== "Seq Scan";
    const tot = (p) => sqlPlanTotals(p);
    const steps = [], c = { pages: 0, rows: 0, match: 0 };
    const L = (w) => sqLinesOfClause(s, w);
    const grid = (state, o = {}) => sqStage([`${o.top || ""}${sqPageGrid(pages, { state, label: T.name + " pages" })}${o.under || ""}`]);
    const per = pages.length ? Math.round(total / pages.length) : 0;
    steps.push({
      view: grid(() => "idle"),
      lines: L("FROM"),
      label: "the table on disk",
      c: { ...c },
      note: sqSay(authored.from, `<b>${esc2(T.name)}</b> is stored in <b>${sqPl(npages, "page")}</b> of 8 kB, about ${per} rows each. Each box is a page; each dot is a row. A query can only read whole pages.`),
      why: authored.from_why
    });
    if (C.zoom && npages) {
      const h = (await db.query(`SELECT lower, upper, special, pagesize FROM page_header(get_raw_page('${T.q.replace(/'/g, "''")}', 0))`)).rows[0];
      const items = (await db.query(`SELECT lp, lp_off, lp_len, t_xmin::text AS xmin, t_ctid::text AS ctid FROM heap_page_items(get_raw_page('${T.q.replace(/'/g, "''")}', 0)) ORDER BY lp LIMIT 6`)).rows;
      const size = h.pagesize, hdr = 24, lp = h.lower - hdr, free = h.upper - h.lower, tup = h.special - h.upper;
      const pct = (v) => (v / size * 100).toFixed(2) + "%";
      const bar = `<div class="sq-anat" data-k="anat"><p class="sq-anat-h">page 0, ${size.toLocaleString("en-US")} bytes</p><div class="sq-anat-b"><span class="hd" style="width:${pct(hdr)}" title="header ${hdr} bytes"></span><span class="lp" style="width:${pct(lp)}" title="line pointers ${lp} bytes"></span><span class="fr" style="width:${pct(free)}" title="free space ${free} bytes"></span><span class="tp" style="width:${pct(tup)}" title="rows ${tup} bytes"></span></div>
        <dl class="sq-anat-k"><div><dt class="hd">Header</dt><dd>${hdr} bytes</dd></div><div><dt class="lp">Line pointers</dt><dd>${lp} bytes: ${lp / 4} rows × 4</dd></div><div><dt class="fr">Free space</dt><dd>${free} bytes</dd></div><div><dt class="tp">Rows</dt><dd>${tup} bytes</dd></div></dl></div>`;
      const vals = await sqQ(db, `SELECT ctid::text, * FROM ${T.q} WHERE ctid = ANY(ARRAY[${items.map((i) => `'${i.ctid}'::tid`).join(", ")}])`);
      const byCtid = new Map(vals.rows.map((v) => [v[0], v.slice(1)]));
      const lpT = sqTbl({ name: "line pointers on page 0", cap: `first ${items.length} of ${lp / 4}`, cols: ["lp", "offset", "bytes", "row"], rows: items.map((i) => ({ k: "lp:" + i.lp, v: [i.lp, i.lp_off, i.lp_len, (byCtid.get(`(0,${i.lp})`) || []).slice(0, 3).map(sqlFmt).join(", ")] })), cls: "src" });
      steps.push({
        view: grid((p) => p.blk === 0 ? "read" : "skip", { under: sqArrow("page 0, opened") + bar + lpT }),
        lines: L("FROM"),
        label: "inside one page",
        c: { ...c },
        note: sqSay(authored.page, `Page 0 opened up: a ${hdr}-byte header, then <b>line pointers</b> growing forward (4 bytes per row), <b>rows</b> stored from the end backwards, and <b>${free} bytes</b> free in the middle. The line pointer number is the second half of a ctid: row (0,1) is page 0, pointer 1.`),
        why: authored.page_why
      });
    }
    const nb = Math.max(1, Math.ceil(npages / 8)), seqT = tot(seqP);
    for (let i = 0; i < npages; i += nb) {
      const hi = Math.min(npages, i + nb);
      c.pages = hi;
      c.rows = pages.slice(0, hi).reduce((a, p) => a + p.n, 0);
      c.match = pages.slice(0, hi).reduce((a, p) => a + p.hit.size, 0);
      const m = pages.slice(i, hi).reduce((a, p) => a + p.hit.size, 0), r = pages.slice(i, hi).reduce((a, p) => a + p.n, 0);
      steps.push({
        view: grid((p) => p.blk >= i && p.blk < hi ? "read" : p.blk < i ? "done" : "idle"),
        lines: L("WHERE").length ? L("WHERE") : L("FROM"),
        label: "full scan",
        c: { ...c },
        note: i === 0 && authored.seq ? sqInline2(authored.seq) : `<b>Full table scan</b>, page${hi - i > 1 ? `s ${i} to ${hi - 1}` : " " + i}: every row is read and tested${where ? ` against <code>${esc2(sqShort(where, 40))}</code>` : ""}. ${r} rows read, ${m} match.`,
        why: i === 0 ? authored.seq_why : ""
      });
    }
    const seqNote = `A full scan reads all ${npages} pages to find ${sqPl(matches, "row")}. PostgreSQL's own count for this plan: <b>${seqT.pages} pages</b>, estimated cost ${seqT.cost}.`;
    steps.push({ view: grid(() => "done", { under: sqBars([{ k: "seq", label: "Full scan", v: seqT.pages }], "pages") }), lines: [], label: "full scan total", c: { ...c }, note: sqSay(authored.seq_done, seqNote) });
    let idxT = null;
    if (hasIdx) {
      idxT = tot(idxP);
      const node = scanOf(idxP), idx = node["Index Name"] || (sqPlanNodes(idxP).map((x) => x.n).find((n) => n["Index Name"]) || {})["Index Name"];
      const kind = kindOf(idxP);
      let depth = 1;
      try {
        depth = (await db.query(`SELECT level FROM bt_metap('${idx}')`)).rows[0].level + 1;
      } catch (e) {
        depth = 1;
      }
      const tree = `<div class="sq-bt-mini" data-k="tree"><p>B-tree <b>${esc2(idx || "index")}</b></p>${Array.from({ length: depth }, (_, i) => `<span class="lv${i === depth - 1 ? " leaf" : ""}">${i === 0 ? "root" : i === depth - 1 ? "leaf" : "level " + i}</span>`).join("")}</div>`;
      c.pages = 0;
      c.rows = 0;
      c.match = 0;
      steps.push({
        view: grid(() => "skip", { top: tree }),
        lines: L("WHERE"),
        label: "index: walk the tree",
        c: { ...c, pages: depth },
        note: sqSay(authored.idx, `<b>${esc2(kind)}</b> starts in the index <code>${esc2(idx || "")}</code>: it walks down ${sqPl(depth, "index page")} (${depth > 1 ? "root to leaf" : "the root is also the leaf"}) to find which rows match, without touching the table yet.`),
        why: authored.idx_why
      });
      let order = [];
      if (where) {
        const ord = kind === "Bitmap Heap Scan" ? "ORDER BY ctid" : node["Index Cond"] || idx ? "" : "";
        const rows = (await sqQ(db, `SELECT ctid::text FROM ${T.q} ${aliasSql} WHERE ${where} ${ord}`)).rows.map((r) => sqBlk(r[0]));
        if (kind === "Bitmap Heap Scan") order = [...new Set(rows)].sort((a, b) => a - b);
        else {
          order = [];
          rows.forEach((b) => {
            if (order[order.length - 1] !== b) order.push(b);
          });
        }
      }
      const visited = /* @__PURE__ */ new Set(), nbi = Math.max(1, Math.ceil(order.length / 8));
      for (let i = 0; i < order.length; i += nbi) {
        const now = order.slice(i, i + nbi);
        now.forEach((b) => visited.add(b));
        c.pages = depth + visited.size;
        c.match = [...visited].reduce((a, b) => a + pages[b].hit.size, 0);
        c.rows = c.match;
        steps.push({
          view: grid((p) => now.includes(p.blk) ? "read" : visited.has(p.blk) ? "done" : "skip", { top: tree }),
          lines: L("WHERE"),
          label: "index: fetch rows",
          c: { ...c },
          note: i === 0 && authored.fetch ? sqInline2(authored.fetch) : `The index points straight at page${now.length > 1 ? "s " + now.join(", ") : " " + now[0]}. Only the pages holding matching rows are read; ${sqPl(npages - visited.size, "page")} ${npages - visited.size === 1 ? "is" : "are"} never touched so far.`
        });
      }
      if (!order.length) steps.push({ view: grid(() => "skip", { top: tree }), lines: L("WHERE"), label: "index: no rows", c: { ...c }, note: "The index has no entry for this value, so no table page needs reading at all." });
    }
    const ck = kindOf(chosen), ct = tot(chosen);
    const bars = [{ k: "seq", label: "Full scan", v: seqT.pages, cls: ck === "Seq Scan" ? "win" : "" }].concat(hasIdx ? [{ k: "idx", label: kindOf(idxP), v: idxT.pages, cls: ck !== "Seq Scan" ? "win" : "" }] : []);
    const sel = total ? matches / total * 100 : 0;
    c.pages = ct.pages;
    c.rows = ck === "Seq Scan" ? total : matches;
    c.match = matches;
    if (ct.rows !== real.rows.length && !K.LIMIT && !("GROUP BY" in K)) throw new Error(SQ_FAIL);
    steps.push({
      view: grid((p) => ck === "Seq Scan" || !where ? "done" : p.hit.size ? "done" : "skip", { under: sqBars(bars, "pages") }),
      lines: [],
      label: "what PostgreSQL chose",
      c: { ...c },
      note: sqSay(authored.done, `${sqPl(matches, "row")} of ${total} match (${sel < 1 ? sel.toFixed(2) : sel.toFixed(0)}%). ${hasIdx ? `Estimated cost: full scan ${seqT.cost}, ${esc2(kindOf(idxP))} ${idxT.cost}. PostgreSQL picked the cheaper one: <b>${esc2(ck)}</b>, reading ${ct.pages} pages.` : `There is no index it can use, so PostgreSQL has only one choice: <b>${esc2(ck)}</b>.`}`),
      why: authored.done_why
    });
    return { steps, counters: [["pages", "Pages read"], ["rows", "Rows read"], ["match", "Rows that match"]], sideTitle: "What the database did" };
  }
};
SQL_SIMS.btree = {
  async build(C, sql) {
    const s = sql.trim().replace(/;\s*$/, "");
    if (sqlSplit(s).length !== 1) throw new Error("This simulation follows one SELECT statement.");
    const authored = s === C.sql.trim().replace(/;\s*$/, "") ? C.say || {} : {};
    return sqlLab(sqlSetupOf(C), (db) => SQL_SIMS.btree.run(db, s, authored, C));
  },
  async run(db, s, authored, C) {
    const { K, T, aliasSql } = await sqOneTable(db, s, "simulation");
    if (!K.WHERE) throw new Error("Add a WHERE on the indexed column, such as WHERE id = 777, so there is something to look up.");
    const real = await sqReal(db, s);
    await sqInspect(db);
    const oid = `'${T.q.replace(/'/g, "''")}'::regclass`;
    const idxs = (await db.query(`SELECT i.indexrelid::regclass::text AS name, a.attname AS col, format_type(a.atttypid, a.atttypmod) AS type
      FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid JOIN pg_am am ON am.oid = c.relam JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = i.indkey[0]
      WHERE i.indrelid = ${oid} AND am.amname = 'btree' ORDER BY i.indexrelid`)).rows;
    const ix = C.index && idxs.find((x) => x.name === C.index) || idxs.find((x) => sqColsIn(K.WHERE, [x.col]).length);
    if (!ix) throw new Error(`${T.name} has no B-tree index on a column this WHERE uses. Create one first, e.g. CREATE INDEX ON ${T.name} (column).`);
    const meta = (await db.query(`SELECT root, level FROM bt_metap('${ix.name}')`)).rows[0];
    const stats = (await db.query(`SELECT blkno, type, live_items, btpo_next, btpo_level FROM bt_multi_page_stats('${ix.name}', 1, -1)`)).rows;
    if (stats.length > 60) throw new Error(`This index has ${stats.length} pages, more than this simulation draws (60).`);
    const pg = new Map(stats.map((r) => [r.blkno, { blk: r.blkno, type: r.type, live: r.live_items, next: r.btpo_next, level: r.btpo_level, items: [] }]));
    for (const p of pg.values()) {
      p.items = (await db.query(`SELECT itemoffset AS o, ctid::text AS ctid, data, htid::text AS htid, tids::text AS tids FROM bt_page_items('${ix.name}', ${p.blk}) ORDER BY itemoffset`)).rows;
      p.high = p.next !== 0 ? p.items[0] : null;
      p.keys = p.next !== 0 ? p.items.slice(1) : p.items.slice();
    }
    const parent = /* @__PURE__ */ new Map();
    for (const p of pg.values()) if (p.level > 0) p.keys.forEach((it, j) => parent.set(sqBlk(it.ctid), { blk: p.blk, j }));
    const leafOf = /* @__PURE__ */ new Map();
    for (const p of pg.values()) if (p.level === 0) p.keys.forEach((it, j) => {
      const tids = it.tids ? it.tids.replace(/[{}"]/g, "").split(/,(?=\()/) : [it.htid];
      tids.filter(Boolean).forEach((t) => leafOf.set(t, { blk: p.blk, j }));
    });
    const hits = (await sqQ(db, `SELECT ctid::text FROM ${T.q} ${aliasSql} WHERE ${K.WHERE} ORDER BY ${sqIdent(ix.col)}`)).rows.map((r) => r[0]);
    if (hits.some((t) => !leafOf.has(t))) throw new Error(SQ_FAIL);
    const leaves = [];
    {
      let first = [...pg.values()].find((p) => p.level === 0 && ![...pg.values()].some((q) => q.level === 0 && q.next === p.blk));
      while (first) {
        leaves.push(first);
        first = first.next ? pg.get(first.next) : null;
      }
    }
    const target = hits.length ? leafOf.get(hits[0]).blk : null;
    const path = [];
    if (target !== null) {
      let b = target;
      while (parent.has(b)) {
        const up = parent.get(b);
        path.unshift({ blk: up.blk, j: up.j });
        b = up.blk;
      }
    }
    if (target !== null && (path.length ? path[0].blk : target) !== meta.root) throw new Error(SQ_FAIL);
    const key = (it) => sqKeyOf(it.data, ix.type);
    const npages = await sqRelPages(db, T);
    const levels = [];
    for (let l = meta.level; l >= 0; l--) levels.push([...pg.values()].filter((p) => p.level === l));
    levels[levels.length - 1] = leaves;
    const firstKey = (p) => p.keys.length ? key(p.keys[0]) : "", lastKey = (p) => p.keys.length ? key(p.keys[p.keys.length - 1]) : "";
    const tree = (lit, done2) => `<div class="sq-bt">${levels.map((row, li) => `<div class="sq-bt-l"><span class="sq-bt-n">${li === 0 ? "root" : li === levels.length - 1 ? "leaves" : "level " + (levels.length - 1 - li)}</span>${row.map((p) => `<div class="sq-bt-p ${lit === p.blk ? "lit" : done2 && done2.has(p.blk) ? "done" : ""}" data-k="bt:${p.blk}"><b>page ${p.blk}</b><small>${p.level === 0 ? `${firstKey(p)} … ${lastKey(p)}` : sqPl(p.keys.length, "key")}</small></div>`).join("")}</div>`).join("")}</div>`;
    const heap = (lit) => `<div class="sq-bt-heap" data-k="heap"><span class="sq-bt-n">table</span>${Array.from({ length: Math.min(npages, 48) }, (_, b) => `<span class="${lit && lit.has(b) ? "lit" : ""}">${b}</span>`).join("")}</div>`;
    const chips = (p, pick, label) => {
      const list = p.keys, from = Math.max(0, Math.min(list.length - 9, (pick[0] ?? 0) - 4)), shown = list.slice(from, from + 9);
      return `<div class="sq-bt-items" data-k="items"><p class="sq-bt-ih">${esc2(label)} · ${sqPl(list.length, "entry")}${from ? ` · showing ${from + 1}–${from + shown.length}` : ""}</p><div>${shown.map((it, i) => {
        const j = from + i;
        return `<span class="${pick.includes(j) ? "on" : ""}"><b>${esc2(key(it))}</b>${p.level === 0 ? `<small>→ row ${esc2(it.htid || "")}</small>` : `<small>→ page ${sqBlk(it.ctid)}</small>`}</span>`;
      }).join("")}</div></div>`;
    };
    const steps = [], c = { ipages: 0, tpages: 0, rows: 0 }, done = /* @__PURE__ */ new Set();
    const L = (w) => sqLinesOfClause(s, w);
    steps.push({
      view: sqStage([tree(null, done), heap(null)]),
      lines: L("FROM"),
      label: "the index",
      c: { ...c },
      note: sqSay(authored.tree, `The index <code>${esc2(ix.name)}</code> on <code>${esc2(ix.col)}</code> is a B-tree of ${sqPl(meta.level + 1, "level")}: ${meta.level ? `a root page, ` : ""}${sqPl(leaves.length, "leaf page")} holding every key in order, each leaf linked to the next. The table itself has ${sqPl(npages, "page")}.`),
      why: authored.tree_why
    });
    if (target === null) {
      steps.push({ view: sqStage([tree(meta.root, done), heap(null)]), lines: L("WHERE"), label: "no match", c: { ...c, ipages: meta.level + 1 }, note: `PostgreSQL walks from the root to the leaf where this key would be, and finds no entry: ${sqPl(meta.level + 1, "index page")} read, no table page.` });
    } else {
      for (const [d, st] of path.entries()) {
        const p = pg.get(st.blk), child = sqBlk(p.keys[st.j].ctid), lo = key(p.keys[st.j]), hi = p.keys[st.j + 1] ? key(p.keys[st.j + 1]) : null;
        c.ipages = d + 1;
        done.add(p.blk);
        steps.push({
          view: sqStage([tree(p.blk, done), chips(p, [st.j], `page ${p.blk}`), heap(null)]),
          lines: L("WHERE"),
          label: d === 0 ? "root page" : "page " + p.blk,
          c: { ...c },
          note: d === 0 && authored.root ? sqInline2(authored.root) : `${d === 0 ? "Root" : "Inner"} page ${p.blk}: the key we want sorts ${lo === "−∞" ? `before ${hi}` : hi ? `between ${lo} and ${hi}` : `after ${lo}`}, so PostgreSQL follows the pointer to page <b>${child}</b>. One page read rules out all the others at this level.`,
          why: d === 0 ? authored.root_why : ""
        });
      }
      const byLeaf = [];
      hits.forEach((t) => {
        const L0 = leafOf.get(t);
        let g = byLeaf.find((x) => x.blk === L0.blk);
        if (!g) {
          g = { blk: L0.blk, js: [] };
          byLeaf.push(g);
        }
        if (!g.js.includes(L0.j)) g.js.push(L0.j);
      });
      const fetched = /* @__PURE__ */ new Set();
      byLeaf.forEach((g, gi) => {
        const p = pg.get(g.blk);
        c.ipages = path.length + gi + 1;
        done.add(p.blk);
        const ts = hits.filter((t) => leafOf.get(t).blk === g.blk);
        ts.forEach((t) => fetched.add(sqBlk(t)));
        c.rows += ts.length;
        c.tpages = fetched.size;
        steps.push({
          view: sqStage([tree(p.blk, done), chips(p, g.js, `leaf page ${p.blk}`), heap(new Set(ts.map(sqBlk)))]),
          lines: L("WHERE"),
          label: gi === 0 ? "leaf page" : "next leaf",
          c: { ...c },
          note: gi === 0 && authored.leaf ? sqInline2(authored.leaf) : gi === 0 ? `Leaf page ${p.blk}: the matching ${g.js.length === 1 ? "entry holds" : "entries hold"} the key and the address of ${ts.length === 1 ? "its row" : "their rows"} in the table: ${ts.slice(0, 4).map((t) => `<code>${t}</code>`).join(", ")}${ts.length > 4 ? "…" : ""}. That address is the row's ctid: (page, slot).` : `The matches carry on into the next leaf, page ${p.blk}. Leaves are linked, so PostgreSQL steps sideways instead of starting again from the root.`,
          why: gi === 0 ? authored.leaf_why : ""
        });
      });
      const rows = await sqQ(db, `SELECT ctid::text AS __ctid, * FROM ${T.q} WHERE ctid = ANY(ARRAY[${hits.slice(0, 12).map((t) => `'${t}'::tid`).join(", ")}]) ORDER BY ${sqIdent(ix.col)}`);
      steps.push({
        view: sqStage([tree(null, done), heap(fetched), sqArrow("fetch"), sqTbl({ name: T.name, cap: `${sqPl(hits.length, "row")} from ${sqPl(fetched.size, "table page")}`, cols: rows.fields.map((f) => f.name), rows: rows.rows.map((v) => ({ k: "r:" + v[0], v, cls: "new" })), cls: "res" })]),
        lines: L("SELECT"),
        label: "fetch the rows",
        c: { ...c },
        note: sqSay(authored.fetch, `PostgreSQL reads only table page${fetched.size > 1 ? "s " + [...fetched].join(", ") : " " + [...fetched][0]} and takes the row${hits.length > 1 ? "s" : ""} straight from ${hits.length > 1 ? "their slots" : "its slot"}. ${c.ipages + c.tpages} pages in all, instead of ${npages} for a full scan.`),
        why: authored.fetch_why
      });
    }
    const ip = sqlPlanTotals(await sqForced(db, s, "index")), sp2 = sqlPlanTotals(await sqForced(db, s, "seq")), ch = sqlPlanTotals(await sqForced(db, s, null));
    if (ip.rows !== real.rows.length && !K.LIMIT) throw new Error(SQ_FAIL);
    steps.push({
      view: sqStage([tree(null, done), sqBars([{ k: "i", label: "Using the index", v: ip.pages, cls: ch.nodes.some((n) => /Index|Bitmap/.test(n)) ? "win" : "" }, { k: "s", label: "Full scan", v: sp2.pages, cls: ch.nodes.includes("Seq Scan") ? "win" : "" }], "pages")]),
      lines: [],
      label: "PostgreSQL’s count",
      c: { ...c },
      note: sqSay(authored.done, `PostgreSQL's own count from EXPLAIN (ANALYZE, BUFFERS): <b>${ip.pages} pages</b> using the index, ${sp2.pages} for a full scan. For this query it chose <b>${esc2(ch.nodes.find((n) => /Scan$/.test(n)) || ch.nodes[0])}</b>.`),
      why: authored.done_why
    });
    return { steps, counters: [["ipages", "Index pages read"], ["tpages", "Table pages read"], ["rows", "Rows found"]], sideTitle: "What the database did" };
  }
};
SQL_SIMS.plans = {
  async build(C, sql) {
    const s = sql.trim().replace(/;\s*$/, "");
    if (sqlSplit(s).length !== 1) throw new Error("Write one query. The lesson runs it under each condition.");
    const authored = s === C.sql.trim().replace(/;\s*$/, "");
    return sqlLab(sqlSetupOf(C), (db) => SQL_SIMS.plans.run(db, s, authored, C));
  },
  async run(db, s, authored, C) {
    const V = C.variants && C.variants.length ? C.variants : [{ label: "as written" }];
    const steps = [], done = [], c = { pages: 0, cost: 0, rows: 0 };
    let firstRows = null;
    const bars = (cur, key) => sqBars(done.map((d) => ({ k: d.label, label: d.label, v: d.t[key], cls: d === cur ? "win" : "" })), key === "pages" ? "pages" : "");
    for (const [i, v] of V.entries()) {
      const A = authored ? v : {};
      if (v.pre) {
        for (const st of sqlSplit(v.pre)) {
          try {
            await db.exec(st.sql);
          } catch (e) {
            throw new Error(`PostgreSQL rejected "${st.sql.split("\n")[0]}": ${sqlErr(e).message}`);
          }
        }
        steps.push({
          view: sqStage([sqStmtCard(v.pre.trim(), { kind: "ok", msg: "ran" }), done.length ? bars(null, "pages") : ""]),
          lines: [],
          label: v.label,
          c: { ...c },
          note: A.pre_say ? sqInline2(A.pre_say) : `<b>${esc2(v.label)}</b>: first, <code>${esc2(sqShort(v.pre.trim().replace(/\s+/g, " "), 90))}</code>.`
        });
      }
      const q = (v.sql || s).trim().replace(/;\s*$/, "");
      const real = await sqReal(db, q);
      const p = await sqForced(db, q, v.force || null);
      const t = sqlPlanTotals(p);
      if (firstRows === null) firstRows = real.rows;
      else if (!v.differs && !sqSame(firstRows, real.rows, false)) throw new Error(`The ${v.label} run returned different rows from the first. A plan changes how rows are found, never which rows.`);
      const D = { label: v.label, p, t };
      done.push(D);
      c.pages = t.pages;
      c.cost = t.cost;
      c.rows = t.rows;
      if (C.walk && i === 0) {
        const order = [];
        (function post(n) {
          (n.Plans || []).forEach(post);
          order.push(n);
        })(p.Plan);
        order.forEach((n, j) => {
          const say = SQL_NODE_SAY[n["Node Type"]] || "";
          steps.push({
            view: sqStage([sqPlanTree(p, { lit: (x) => x === n, done: (x) => order.indexOf(x) < j })]),
            lines: [],
            label: n["Node Type"],
            c: { pages: sqNodePages(n), cost: n["Total Cost"], rows: n["Actual Rows"] },
            note: j === 0 && A.walk ? sqInline2(A.walk) : `<b>${esc2(n["Node Type"])}</b>${n["Relation Name"] ? ` on ${esc2(n["Relation Name"])}` : ""}: ${esc2(say)} It produced <b>${n["Actual Rows"]}</b> row${n["Actual Rows"] === 1 ? "" : "s"}${(n["Actual Loops"] || 1) > 1 ? ` per loop, ${n["Actual Loops"]} loops` : ""}; the planner had guessed ${n["Plan Rows"]}.`
          });
        });
      }
      const top = sqPlanNodes(p).map((x) => x.n).find((n) => /Scan|Join|Nested Loop/.test(n["Node Type"])) || p.Plan;
      steps.push({
        view: sqStage([sqPlanTree(p, { lit: (n) => n === top }), sqArrow("pages read"), bars(D, "pages")]),
        lines: [],
        label: v.label + ": plan",
        c: { ...c },
        note: A.say ? sqInline2(A.say) : `<b>${esc2(v.label)}</b>: PostgreSQL's plan starts with <b>${esc2(top["Node Type"])}</b>${top["Index Name"] ? ` using <code>${esc2(top["Index Name"])}</code>` : ""}. It read <b>${t.pages} pages</b>, estimated cost ${t.cost}, and returned ${sqPl(t.rows, "row")}.`,
        why: A.why
      });
    }
    const tbl = sqTbl({ name: "every run, side by side", cols: ["condition", "plan", "pages read", "est. cost", "rows", "time this run"], rows: done.map((d) => ({ k: "cmp:" + d.label, v: [d.label, sqPlanNodes(d.p).map((x) => x.n["Node Type"]).filter((n) => /Scan|Join|Loop|Sort|Aggregate/.test(n)).slice(0, 3).join(" → "), d.t.pages, d.t.cost, d.t.rows, sqMs(d.t.ms)] })), cls: "res" });
    steps.push({
      view: sqStage([tbl, bars(null, "pages")]),
      lines: [],
      label: "compare",
      c: { ...c },
      note: authored && C.say && C.say.done ? sqInline2(C.say.done) : `Every run returned the same rows; only the work changed. Pages read and estimated cost are steady from run to run; the time is this browser's and varies a little.`,
      why: authored && C.say ? C.say.done_why : ""
    });
    return { steps, counters: [["pages", "Pages read"], ["cost", "Estimated cost"], ["rows", "Rows returned"]], sideTitle: "What the database did" };
  }
};
SQL_SIMS.joinalg = {
  async build(C, sql) {
    const s = sql.trim().replace(/;\s*$/, "");
    if (sqlSplit(s).length !== 1) throw new Error("Write one join query.");
    const authored = s === C.sql.trim().replace(/;\s*$/, "") ? C.say || {} : {};
    return sqlLab(sqlSetupOf(C), (db) => SQL_SIMS.joinalg.run(db, s, authored, C));
  },
  async run(db, s, authored, C) {
    const algo = C.algo || "nested";
    const want = { nested: "Nested Loop", hash: "Hash Join", merge: "Merge Join" }[algo];
    const K = sqClauses(s, SQ_WORDS), J = K.FROM && sqParseFrom(K.FROM);
    if (!J || J.kind !== "INNER" || !J.cond) throw new Error("This simulation follows one inner join written as FROM a JOIN b ON a.x = b.y.");
    const m = J.cond.match(/^\(?\s*(\w+)\.(\w+)\s*=\s*(\w+)\.(\w+)\s*\)?$/);
    if (!m) throw new Error("This simulation needs a join on one equality, such as ON o.customer_id = c.customer_id.");
    const real = await sqReal(db, s);
    const p = await sqForced(db, s, algo);
    const node = sqPlanNodes(p).map((x) => x.n).find((n) => /Nested Loop|Hash Join|Merge Join/.test(n["Node Type"]));
    if (!node || node["Node Type"] !== want) throw new Error(`PostgreSQL would not run this join as a ${want} (it chose ${node ? node["Node Type"] : "no join node"}).`);
    const relOf = (n) => {
      let r = null;
      (function walk(x) {
        if (r) return;
        if (x["Alias"]) {
          r = x["Alias"];
          return;
        }
        (x.Plans || []).forEach(walk);
      })(n);
      return r;
    };
    const outerAl = relOf(node.Plans[0]), innerAl = relOf(node.Plans[1]);
    const side = (al) => al === J.a.al ? { ...J.a, col: m[1] === al ? m[2] : m[4] } : { ...J.b, col: m[1] === al ? m[2] : m[4] };
    const O = side(outerAl), I = side(innerAl);
    const TO = await sqResolve(db, O.t), TI = await sqResolve(db, I.t), MO = await sqMeta(db, TO), MI = await sqMeta(db, TI);
    const pick = (M, col) => [.../* @__PURE__ */ new Set([...M.pk, col, ...M.cols])].slice(0, 3);
    const co = pick(MO, O.col), ci = pick(MI, I.col);
    const load = async (T2, cs, col, sorted) => (await sqQ(db, `SELECT ctid::text, ${cs.map(sqIdent).join(", ")}, ${sqIdent(col)}${algo === "hash" ? `, (hashtext(${sqIdent(col)}::text)::bigint & 3)` : ""} FROM ${T2.q} ORDER BY ${sorted ? sqIdent(col) + ", ctid" : "ctid"}`)).rows;
    const ro = (await load(TO, co, O.col, algo === "merge")).map((v, i) => ({ k: "o:" + v[0], v: v.slice(1, 1 + co.length), key: v[1 + co.length], b: v[2 + co.length] }));
    const ri = (await load(TI, ci, I.col, algo === "merge")).map((v, i) => ({ k: "i:" + v[0], v: v.slice(1, 1 + ci.length), key: v[1 + ci.length], b: v[2 + ci.length] }));
    if (ro.length > 12 || ri.length > 12) throw new Error("This simulation replays joins of tables up to 12 rows each. Bigger joins run in the Playground.");
    const eq = (a, b) => a !== null && b !== null && sqlFmt(a) === sqlFmt(b);
    const cmp = (a, b) => {
      const x = sqlFmt(a), y = sqlFmt(b);
      const nx = Number(x), ny = Number(y);
      return !isNaN(nx) && !isNaN(ny) ? nx - ny : x < y ? -1 : x > y ? 1 : 0;
    };
    const res = [], steps = [], c = { cmp: 0, out: 0 };
    const resCols = [...co.map((x) => O.al + "." + x), ...ci.map((x) => I.al + "." + x)];
    const T = (nm, rows, cols, o = {}) => sqTbl({ name: nm, cap: o.cap || sqPl(rows.length, "row"), cols, rows: rows.map((r) => ({ k: r.k, v: r.v, cls: o.cls && o.cls[r.k] || "", tag: o.tag && o.tag[r.k] && o.tag[r.k][0], tagc: o.tag && o.tag[r.k] && o.tag[r.k][1] })), cls: o.tcls || "src", empty: o.empty || "no rows" });
    const tR = () => T("joined rows", res, resCols, { tcls: "res", empty: "nothing yet" });
    const add = (a, b) => {
      res.forEach((x) => x.cls = "");
      res.push({ k: `j:${a.k}|${b.k}`, v: [...a.v, ...b.v], cls: "new" });
      c.out = res.length;
    };
    const oName = `${TO.name} ${O.al} (outer)`, iName = `${TI.name} ${I.al} (inner)`;
    const plan = `<p class="sq-ord-n">PostgreSQL's plan (forced with enable_* settings): <b>${esc2(want)}</b>, outer ${esc2(O.al)}, inner ${esc2(I.al)}. ${node["Node Type"] === "Nested Loop" ? `Inner side run ${node.Plans[1]["Actual Loops"]} times.` : ""}${node.Plans[1].Plans && node.Plans[1].Plans[0] && node.Plans[1]["Hash Buckets"] ? "" : ""}</p>`;
    const hashN = algo === "hash" ? sqPlanNodes(p).map((x) => x.n).find((n) => n["Node Type"] === "Hash") : null;
    steps.push({
      view: sqStage([`<div class="sq-pair">${T(oName, ro, co)}${T(iName, ri, ci)}</div>`, sqArrow(want), tR()]),
      lines: sqLinesOfClause(s, "FROM"),
      side: plan,
      label: want,
      c: { ...c },
      note: sqSay(authored.from, `PostgreSQL's plan for this join is a <b>${want}</b>, with <code>${esc2(O.al)}</code> as the outer side and <code>${esc2(I.al)}</code> as the inner side. The moves below replay that algorithm on these exact rows.`),
      why: authored.from_why
    });
    if (algo === "nested") {
      ro.forEach((r, i) => {
        const ms = ri.filter((x) => eq(r.key, x.key));
        c.cmp += ri.length;
        ms.forEach((x) => add(r, x));
        const cls = {}, tag = {};
        ri.forEach((x) => {
          cls[x.k] = eq(r.key, x.key) ? "cur" : "fail";
          if (eq(r.key, x.key)) tag[x.k] = ["match", "good"];
        });
        steps.push({
          view: sqStage([`<div class="sq-pair">${T(oName, ro, co, { cls: { [r.k]: "cur" } })}${T(iName, ri, ci, { cls, tag })}</div>`, sqArrow(want), tR()]),
          lines: [],
          side: plan,
          label: `outer row ${i + 1}`,
          c: { ...c },
          note: i === 0 && authored.row ? sqInline2(authored.row) : `Outer row ${i + 1} (${esc2(O.col)} = ${esc2(sqlFmt(r.key) ?? "NULL")}): the inner loop reads all ${ri.length} inner rows and compares each one. ${ms.length ? `${ms.length + (ms.length === 1 ? " match" : " matches")}.` : "No match."} ${sqPl(c.cmp, "comparison")} so far.`
        });
      });
      if (node.Plans[1]["Actual Loops"] !== ro.length) throw new Error(SQ_FAIL);
    } else if (algo === "hash") {
      const bk = [[], [], [], []];
      const bucketsV = (hl, lit) => `<div class="sq-bk">${bk.map((b, j) => sqTbl({ name: `bucket ${j}`, cap: sqPl(b.length, "row"), cols: ci, rows: b.map((r) => ({ k: r.k, v: r.v, cls: lit && lit[r.k] || "" })), cls: "bucket" + (hl === j ? " lit" : ""), empty: "empty" })).join("")}</div>`;
      const nb = Math.max(1, Math.ceil(ri.length / 4));
      for (let i = 0; i < ri.length; i += nb) {
        const now = ri.slice(i, i + nb);
        now.forEach((r) => bk[r.b].push(r));
        const left = ri.slice(i + nb);
        steps.push({
          view: sqStage([T(iName, left, ci, { empty: "all hashed", cap: left.length ? sqPl(left.length, "row") + " left" : `all ${ri.length} in buckets` }), sqArrow("build"), bucketsV(null, Object.fromEntries(now.map((r) => [r.k, "new"])))]),
          lines: [],
          side: plan,
          label: "build the hash table",
          c: { ...c },
          note: i === 0 && authored.build ? sqInline2(authored.build) : `<b>Build</b>: each inner row goes into a bucket chosen by hashing its <code>${esc2(I.col)}</code>: ${now.map((r) => `${esc2(sqlFmt(r.key))} → bucket ${r.b}`).join(", ")}. Equal keys always land in the same bucket.`
        });
      }
      ro.forEach((r, i) => {
        const b = bk[r.b], ms = b.filter((x) => eq(r.key, x.key));
        c.cmp += b.length;
        ms.forEach((x) => add(r, x));
        const lit = {};
        b.forEach((x) => lit[x.k] = eq(r.key, x.key) ? "cur" : "fail");
        steps.push({
          view: sqStage([T(oName, ro, co, { cls: { [r.k]: "cur" } }), sqArrow("probe bucket " + r.b), bucketsV(r.b, lit), sqArrow(want), tR()]),
          lines: [],
          side: plan,
          label: `probe with outer row ${i + 1}`,
          c: { ...c },
          note: i === 0 && authored.probe ? sqInline2(authored.probe) : `<b>Probe</b>: outer row ${i + 1} hashes ${esc2(sqlFmt(r.key) ?? "NULL")} to bucket ${r.b} and compares only with the ${sqPl(b.length, "row")} there. ${ms.length ? ms.length + (ms.length === 1 ? " match" : " matches") + "." : "No match."} ${sqPl(c.cmp, "comparison")} so far, against ${ro.length * ri.length} for a nested loop.`
        });
      });
      if (hashN) steps[steps.length - 1].why = `PostgreSQL's real hash table here has ${hashN["Hash Buckets"]} buckets; the picture folds the same hash values into 4 so they fit on screen.`;
    } else {
      let a = 0, b = 0;
      const view = (cls1, cls2, label) => sqStage([`<div class="sq-pair">${T(oName + ", sorted", ro, co, { cls: cls1 })}${T(iName + ", sorted", ri, ci, { cls: cls2 })}</div>`, sqArrow(want), tR()]);
      steps.push({
        view: view({}, {}),
        lines: [],
        side: plan,
        label: "sort both sides",
        c: { ...c },
        note: sqSay(authored.sort, `<b>Merge join</b> needs both sides sorted on the join key. Now one pointer walks down each side, like zipping two sorted lists together.`)
      });
      let guard = 0;
      while (a < ro.length && b < ri.length && guard++ < 60) {
        const x = ro[a], y = ri[b], d = cmp(x.key, y.key);
        c.cmp++;
        const st = (ka, kb) => ({ [ka]: "cur" });
        if (d < 0 || x.key === null) {
          steps.push({ view: view(st(x.k), { [y.k]: "cur" }), lines: [], side: plan, label: "move left", c: { ...c }, note: `${esc2(sqlFmt(x.key) ?? "NULL")} &lt; ${esc2(sqlFmt(y.key))}: no inner row can match it any more, so the outer pointer moves down.` });
          a++;
          continue;
        }
        if (d > 0 || y.key === null) {
          steps.push({ view: view({ [x.k]: "cur" }, { [y.k]: "cur" }), lines: [], side: plan, label: "move right", c: { ...c }, note: `${esc2(sqlFmt(x.key))} &gt; ${esc2(sqlFmt(y.key) ?? "NULL")}: the inner pointer moves down to catch up.` });
          b++;
          continue;
        }
        let e = b;
        const hitI = {};
        while (e < ri.length && cmp(ri[e].key, x.key) === 0) {
          add(x, ri[e]);
          hitI[ri[e].k] = "cur";
          e++;
        }
        c.cmp += e - b - 1;
        steps.push({ view: view({ [x.k]: "cur" }, hitI), lines: [], side: plan, label: "match", c: { ...c }, note: `${esc2(sqlFmt(x.key))} = ${esc2(sqlFmt(x.key))}: a match. ${e - b > 1 ? `The ${e - b} inner rows with this key all pair with it.` : "It pairs with this inner row."}` });
        a++;
        if (a < ro.length && cmp(ro[a].key, x.key) !== 0) b = e;
      }
      steps.push({ view: view({}, {}), lines: [], side: plan, label: "one side ends", c: { ...c }, note: `One side has run out, so nothing further can match. Each row was passed over about once: ${c.cmp} comparisons, against ${ro.length * ri.length} for a nested loop.` });
    }
    const keyCols = [...co.map((x) => `${O.al}.${sqIdent(x)}`), ...ci.map((x) => `${I.al}.${sqIdent(x)}`)];
    const truth = (await sqQ(db, `SELECT ${keyCols.join(", ")} FROM ${K.FROM}`)).rows;
    if (!sqSame(truth, res.map((r) => r.v), false)) throw new Error(SQ_FAIL);
    const nodeRows = node["Actual Rows"];
    steps.push({
      view: sqStage([tR(), sqPlanTree(p, { lit: (n) => n === node })]),
      lines: [],
      side: plan,
      label: "result",
      c: { ...c },
      note: sqSay(authored.done, `${sqPl(res.length, "joined row")}, exactly what PostgreSQL's ${want} produced (${nodeRows}). ${c.cmp} comparisons in the replay.`),
      why: authored.done_why
    });
    if (real.rows.length !== nodeRows && !K.LIMIT && !K.WHERE) throw new Error(SQ_FAIL);
    return { steps, counters: [["cmp", "Key comparisons"], ["out", "Joined rows"]], sideTitle: "What the database did" };
  }
};

// src/js/48-sql-sims4.js
import { esc as esc3 } from "lr-shell";
import { sqInline as sqInline3 } from "lr-shell";
var SQ_LOCK_ONLY = 128;
function sqAttr(bytes, type) {
  if (bytes == null) return null;
  const b = Array.from(bytes);
  if (/^(integer|smallint|bigint)$/.test(type)) {
    const n = type === "smallint" ? 2 : type === "integer" ? 4 : 8;
    let v = 0n;
    for (let i = n - 1; i >= 0; i--) v = v << 8n | BigInt(b[i] || 0);
    if (v >= 1n << BigInt(n * 8 - 1)) v -= 1n << BigInt(n * 8);
    return Number(v);
  }
  if (type === "boolean") return b[0] ? "true" : "false";
  if (/^(text|character varying)$/.test(type)) {
    if (b[0] & 1) return new TextDecoder().decode(new Uint8Array(b.slice(1, b[0] >> 1)));
    const len = ((b[0] | b[1] << 8 | b[2] << 16 | b[3] << 24) >>> 2) - 4;
    return new TextDecoder().decode(new Uint8Array(b.slice(4, 4 + len)));
  }
  return "…";
}
async function sqVersions(db, T) {
  const q = T.q.replace(/'/g, "''");
  const cols = (await db.query(`SELECT attname AS n, format_type(atttypid, atttypmod) AS t, attnum AS i, attisdropped AS d FROM pg_attribute WHERE attrelid = '${q}'::regclass AND attnum > 0 ORDER BY attnum`)).rows;
  const pages = Math.ceil(Number((await db.query(`SELECT pg_relation_size('${q}') AS b`)).rows[0].b) / 8192);
  const out = [];
  for (let blk = 0; blk < pages; blk++) {
    const r = (await db.query(`SELECT lp, lp_flags, t_xmin::text AS xmin, t_xmax::text AS xmax, t_ctid::text AS ctid, t_infomask AS im, t_attrs AS a,
        CASE WHEN t_xmin IS NULL OR t_xmin::text::bigint < 3 THEN NULL ELSE pg_xact_status(t_xmin::text::xid8) END AS xs,
        CASE WHEN t_xmax IS NULL OR t_xmax::text = '0' THEN NULL ELSE pg_xact_status(t_xmax::text::xid8) END AS ms
      FROM heap_page_item_attrs(get_raw_page('${q}', ${blk}), '${q}'::regclass) ORDER BY lp`)).rows;
    r.forEach((x) => {
      const vals = cols.filter((c) => !c.d).map((c) => x.a ? c.i - 1 < x.a.length ? sqAttr(x.a[c.i - 1], c.t) : null : null);
      out.push({
        k: `v:${blk},${x.lp}`,
        slot: `(${blk},${x.lp})`,
        flags: x.lp_flags,
        xmin: x.xmin,
        xmax: x.xmax && x.xmax !== "0" ? x.xmax : null,
        lock: !!(x.im & SQ_LOCK_ONLY),
        xs: x.xs,
        ms: x.ms,
        next: x.ctid,
        vals,
        short: x.a && x.a.length < cols.length
      });
    });
  }
  return { cols: cols.filter((c) => !c.d).map((c) => c.n), list: out };
}
function sqSeen(v) {
  if (v.flags !== 1) return false;
  if (v.xs && v.xs !== "committed") return false;
  if (!v.xmax || v.lock) return true;
  return v.ms !== "committed";
}
var SQ_XS = { committed: "✓", aborted: "✗", "in progress": "…" };
SQL_SIMS.versions = {
  async build(C, sql) {
    const stmts = sqlSplit(sql);
    if (!stmts.length) throw new Error("Write at least one SQL statement.");
    if (stmts.length > 24) throw new Error("This simulation shows up to 24 statements. Run longer scripts in the Playground.");
    const authored = sql.trim() === C.sql.trim() ? C.steps || [] : [];
    return sqlLab(sqlSetupOf(C), async (db) => {
      await sqInspect(db);
      const tbls = await sqTables(db);
      const T = tbls.find((t) => t.name === C.watch?.[0]) || tbls[0];
      if (!T) throw new Error("This simulation needs a table to watch. Create one in the setup.");
      if (Number((await db.query(`SELECT pg_relation_size('${T.q.replace(/'/g, "''")}') AS b`)).rows[0].b) > 8192 * 2) throw new Error("This simulation draws tables of up to 2 pages.");
      const steps = [], c = { tx: 0, wal: 0, dead: 0 };
      let V = await sqVersions(db, T), tx = null, failed = false;
      const view = (o = {}) => {
        const rows = V.list.map((v) => {
          const freed = v.flags !== 1, seen2 = sqSeen(v);
          const made = v.xmin ? `${v.xmin}${v.xs ? " " + (SQ_XS[v.xs] || "") : ""}` : "";
          const ended = v.xmax ? `${v.lock ? "lock " : ""}${v.xmax}${v.ms ? " " + (SQ_XS[v.ms] || "") : ""}` : "";
          const cls = freed ? "gone" : o.cls && o.cls[v.k] ? o.cls[v.k] : !seen2 ? "dim" : "";
          return {
            k: v.k,
            v: [v.slot, ...freed ? V.cols.map(() => "") : v.vals, freed ? "space freed by VACUUM" : made, freed ? "" : ended || "—"],
            cls,
            tag: freed ? "freed" : !seen2 ? v.xs === "aborted" ? "rolled back" : v.xs === "in progress" ? "not committed" : "old version" : v.lock ? "locked" : "visible",
            tagc: freed || !seen2 ? "bad" : "ok"
          };
        });
        const tblV = sqTbl({
          name: `every version stored in ${T.name}`,
          cap: `${sqPl(V.list.filter((v) => v.flags === 1).length, "version")} on ${sqPl(new Set(V.list.map((v) => v.slot.split(",")[0])).size, "page")}`,
          cols: ["slot", ...V.cols, "xmin", "xmax"],
          rows,
          empty: "no rows yet"
        });
        const seen = V.list.filter(sqSeen);
        const other = sqTbl({ name: "another session would see", cap: sqPl(seen.length, "row"), cols: V.cols, rows: seen.map((v) => ({ k: "o" + v.k, v: v.vals })), empty: "no rows" });
        const chip = `<p class="sq-txc ${tx ? failed ? "bad" : "on" : ""}" data-k="txchip">${tx ? failed ? `Transaction ${tx} failed: only ROLLBACK is accepted now` : `Inside transaction ${tx}: changes are not committed yet` : "No open transaction: each statement commits on its own"}${o.wal != null ? ` <span>WAL written: ${o.wal.toLocaleString("en-US")} bytes</span>` : ""}</p>`;
        const key = `<p class="sq-vkey">xmin = transaction that made the version, xmax = the one that ended (or locked) it. ✓ committed · ✗ rolled back · … still open</p>`;
        return sqStage([`<div class="sq-vers">${tblV}${key}${sqArrow("visibility rule")}${other}</div>`], { top: chip + (o.stmt || "") });
      };
      steps.push({ view: view(), lines: [], label: "", c: { ...c }, note: C.intro ? sqInline3(C.intro) : `PostgreSQL keeps <code>${esc3(T.name)}</code> as row <b>versions</b> in its pages. Each version records the transaction that made it (xmin) and the one that ended it (xmax).` });
      for (let j = 0; j < stmts.length; j++) {
        const st = stmts[j], A = authored[j] || {}, cmd = sqlCommand(st.sql);
        const lines = Array.from({ length: st.sql.split("\n").length }, (_, i) => sqLineOf(sql, st.at) + i);
        const before = V, inFail = failed;
        const lsn0 = inFail ? null : (await db.query("SELECT pg_current_wal_lsn()::text AS l")).rows[0].l;
        let res = null, err = null;
        try {
          res = await sqQ(db, st.sql);
        } catch (e) {
          err = sqlErr(e);
        }
        if (A.expect && A.expect === "error" !== !!err) throw new Error(`Lesson check failed at statement ${j + 1}: expected ${A.expect}, PostgreSQL ${err ? "raised: " + err.message : "accepted it"}.`);
        const open = db.isInTransaction ? db.isInTransaction() : false;
        if (err && open) failed = true;
        if (!open) {
          if (tx) c.tx++;
          tx = null;
          failed = false;
        } else if (/^ROLLBACK/.test(cmd) && !err) failed = false;
        let wal = null;
        if (!failed) {
          if (open && !tx) tx = (await db.query("SELECT txid_current_if_assigned()::text AS t")).rows[0].t;
          V = await sqVersions(db, T);
          if (open && !tx) {
            const t = (await db.query("SELECT txid_current_if_assigned()::text AS t")).rows[0].t;
            if (t) tx = t;
          }
          if (lsn0) wal = Number((await db.query(`SELECT pg_wal_lsn_diff(pg_current_wal_lsn(), '${lsn0}') AS d`)).rows[0].d);
        }
        if (wal) c.wal += wal;
        c.dead = V.list.filter((v) => v.flags === 1 && !sqSeen(v) && v.xmax && v.ms === "committed").length;
        const was = new Map(before.list.map((v) => [v.k, v])), cls = {};
        V.list.forEach((v) => {
          const p = was.get(v.k);
          if (!p) cls[v.k] = "new";
          else if (p.xmax !== v.xmax || p.xs !== v.xs || p.ms !== v.ms || p.flags !== v.flags) cls[v.k] = "upd";
        });
        const tag = err ? null : cmd === "SELECT" ? sqPl(res.rows.length, "row") + " returned" : /^(INSERT|UPDATE|DELETE)$/.test(cmd) ? sqPl(res.affectedRows, "row") + " " + { INSERT: "inserted", UPDATE: "updated", DELETE: "deleted" }[cmd] : cmd;
        const stmt = sqStmtCard(st.sql, err ? { kind: "bad", msg: err.message } : { kind: "ok", msg: tag });
        const made = V.list.filter((v) => cls[v.k] === "new"), ended = V.list.filter((v) => cls[v.k] === "upd");
        const locked = V.list.filter((v) => cls[v.k] === "upd" && v.lock).length;
        const auto = err && inFail ? "Ignored. The transaction has already failed, so PostgreSQL refuses everything except ROLLBACK." : err ? `PostgreSQL rejects it: <b>${esc3(err.message)}</b>.${failed ? " The whole transaction is now failed: nothing more runs until ROLLBACK." : ""}` : cmd === "SELECT" && locked ? `${sqPl(locked, "row")} locked. PostgreSQL writes this transaction's id into the row's xmax as a <b>lock</b>, not a delete: anyone else who tries to change it must wait.` : cmd === "SELECT" ? `This session sees ${sqPl(res.rows.length, "row")}${tx && V.list.some((v) => v.xs === "in progress") ? ", including its own changes that are not committed yet" : ""}.` : inFail && !open && /^(ROLLBACK|ABORT|COMMIT|END)$/.test(cmd) ? `The failed transaction ends. Every version it made is marked rolled back, so no session will ever see them.` : inFail && open && /^ROLLBACK/.test(cmd) ? "Back to the savepoint. Only the work after it is undone (its sub-transaction is marked rolled back), and the transaction can carry on." : cmd === "BEGIN" || cmd === "START TRANSACTION" ? "A transaction starts. Nothing is committed until COMMIT." : cmd === "COMMIT" || cmd === "END" ? `Commit. PostgreSQL records the transaction as committed${wal ? ` and writes ${wal.toLocaleString("en-US")} bytes to the WAL` : ""}; its versions are now what every new session sees.` : /^ROLLBACK/.test(cmd) && open ? "Back to the savepoint. The versions made after it belonged to a sub-transaction, which is now marked rolled back; the transaction itself carries on." : /^SAVEPOINT/.test(cmd) ? "A savepoint: a bookmark inside the transaction that you can roll back to without losing the work before it." : cmd === "ROLLBACK" ? "Rollback. Nothing is erased: PostgreSQL marks the transaction as rolled back, and its versions simply stop counting." : /^VACUUM/.test(cmd) ? `VACUUM frees the slots of versions no session can see any more.` : made.length || ended.length ? `${made.length ? `${sqPl(made.length, "new version")} written` : ""}${made.length && ended.length ? "; " : ""}${ended.length ? `${sqPl(ended.length, "version")} stamped with an xmax` : ""}. ${tx ? "Not committed yet, so another session still sees the old versions." : ""}` : `Done.`;
        const o = { cls, stmt, wal };
        if (cmd === "SELECT" && res && res.fields && res.fields.length) {
          o.stmt += sqTbl({ name: "this session sees", cap: sqPl(res.rows.length, "row"), cols: res.fields.map((f) => f.name), rows: res.rows.slice(0, 6).map((r, i) => ({ k: "res" + i, v: r })) });
        }
        steps.push({ view: view(o), note: A.say ? sqInline3(A.say) : auto, why: A.why, lines, label: st.sql.split("\n")[0].slice(0, 44), c: { ...c } });
      }
      return {
        steps,
        counters: [["tx", "Transactions finished"], ["wal", "WAL bytes written"], ["dead", "Old versions waiting for VACUUM"]],
        sideTitle: "What PostgreSQL recorded"
      };
    });
  }
};
var SQ_ISO = { "read uncommitted": "read committed", "read committed": "read committed", "repeatable read": "repeatable read" };
function sqSessParse(sql) {
  return sqlSplit(sql).map((st) => {
    const m = /^([AB])\s*:\s*([\s\S]+)$/i.exec(st.sql);
    if (!m) throw new Error("Start every statement with the session that runs it, A: or B:. For example: A: BEGIN;");
    return { who: m[1].toUpperCase(), sql: m[2].trim(), at: st.at };
  });
}
SQL_SIMS.sessions = {
  async build(C, sql) {
    const list = sqSessParse(sql);
    if (list.length > 30) throw new Error("This simulation shows up to 30 statements.");
    const authored = sql.trim() === C.sql.trim() ? C.steps || [] : [];
    return sqlLab(sqlSetupOf(C), (db) => SQL_SIMS.sessions.run(db, C, sql, list, authored));
  },
  async run(db, C, sql, list, authored) {
    await db.exec("DROP SCHEMA IF EXISTS sq_a CASCADE; DROP SCHEMA IF EXISTS sq_b CASCADE;");
    try {
      return await SQL_SIMS.sessions.model(db, C, sql, list, authored);
    } finally {
      await db.exec("SET search_path TO public; DROP SCHEMA IF EXISTS sq_a CASCADE; DROP SCHEMA IF EXISTS sq_b CASCADE;");
    }
  },
  async model(db, C, sql, list, authored) {
    const tbls = await sqTables(db);
    const T = tbls.find((t) => t.name === C.watch?.[0]) || tbls[0];
    if (!T) throw new Error("This simulation needs one table in the setup.");
    const M = await sqMeta(db, T), cols = M.cols, tn = sqIdent(T.name);
    const key = (r) => M.pk.length ? M.pk.map((p) => sqlFmt(r[p])).join("|") : JSON.stringify(r);
    const start = (await db.query(`SELECT row_to_json(x) AS r FROM ${T.q} x${M.pk.length ? " ORDER BY " + M.pk.map(sqIdent).join(", ") : ""}`)).rows.map((x) => x.r);
    if (start.length > 12) throw new Error("This simulation draws tables of up to 12 rows.");
    for (const s of ["sq_a", "sq_b"]) await db.exec(`DROP SCHEMA IF EXISTS ${s} CASCADE; CREATE SCHEMA ${s}; CREATE TABLE ${s}.${tn} (LIKE ${T.q} INCLUDING DEFAULTS INCLUDING CONSTRAINTS INCLUDING INDEXES);`);
    let vn = 0, nextX = 101;
    const vers = start.map((r) => ({ k: "mv" + vn++, row: key(r), r, xmin: 100, xmax: null, lock: null }));
    const tx = { 100: "committed" }, order = [];
    const S = {
      A: { n: "A", sch: "sq_a", xid: null, iso: "read committed", snap: null, st: "idle", wait: null, writes: [], last: null, res: null },
      B: { n: "B", sch: "sq_b", xid: null, iso: "read committed", snap: null, st: "idle", wait: null, writes: [], last: null, res: null }
    };
    const c = { commit: 0, wait: 0, fail: 0 };
    const active = () => new Set(Object.keys(tx).filter((x) => tx[x] === "active").map(Number));
    const snapOf = (s) => ({ top: nextX, act: new Set([...active()].filter((x) => x !== s.xid)) });
    const done = (x, snap) => tx[x] === "committed" && !snap.act.has(x) && x < snap.top;
    const sees = (v, s, snap) => {
      const mine = (x) => s.xid != null && x === s.xid;
      if (!(mine(v.xmin) || done(v.xmin, snap))) return false;
      if (v.xmax == null || tx[v.xmax] === "aborted") return true;
      if (mine(v.xmax)) return false;
      return !done(v.xmax, snap);
    };
    const newSee = (v) => tx[v.xmin] === "committed" && (v.xmax == null || tx[v.xmax] !== "committed");
    const load = async (s, rows) => {
      await db.exec(`TRUNCATE ${s.sch}.${tn}`);
      const at = /* @__PURE__ */ new Map();
      for (const v of rows) {
        const r = await db.query(`INSERT INTO ${s.sch}.${tn} SELECT * FROM json_populate_record(null::${s.sch}.${tn}, $1) RETURNING ctid::text AS c`, [JSON.stringify(v.r)]);
        at.set(r.rows[0].c, v);
      }
      return at;
    };
    const onCopy = async (s, q) => {
      await db.exec(`SET search_path TO ${s.sch}`);
      try {
        return await db.query(q);
      } finally {
        await db.exec("SET search_path TO public");
      }
    };
    const visible = (s, snap) => vers.filter((v) => sees(v, s, snap));
    const endTx = (s, ok) => {
      if (s.xid != null) {
        tx[s.xid] = ok ? "committed" : "aborted";
        if (ok) {
          order.push(s.writes);
          c.commit++;
        }
        vers.forEach((v) => {
          if (v.lock === s.xid) v.lock = null;
        });
      }
      s.xid = null;
      s.snap = null;
      s.writes = [];
    };
    const begin = (s) => {
      if (s.xid == null) {
        s.xid = nextX++;
        tx[s.xid] = "active";
      }
    };
    const blockerOf = (v, s) => [v.xmax, v.lock].find((x) => x != null && x !== s.xid && tx[x] === "active");
    const waitsOn = (s, x) => {
      const o = Object.values(S).find((z) => z.xid === x);
      return o;
    };
    const fail = (s, msg, detail) => {
      c.fail++;
      const wasAuto = s.st === "auto";
      endTx(s, false);
      s.st = wasAuto ? "idle" : "failed";
      return { err: { message: msg, detail } };
    };
    const exec = async (s, q, snap0) => {
      const cmd = sqlCommand(q), ql = q.replace(/;\s*$/, "");
      if (s.st === "failed" && !/^(ROLLBACK|ABORT|COMMIT|END)$/.test(cmd)) return { err: { message: "current transaction is aborted, commands ignored until end of transaction block" } };
      if (/^(BEGIN|START TRANSACTION)$/.test(cmd)) {
        const m = /isolation\s+level\s+(read\s+uncommitted|read\s+committed|repeatable\s+read|serializable)/i.exec(ql);
        const iso = m ? m[1].toLowerCase().replace(/\s+/g, " ") : "read committed";
        if (iso === "serializable") throw new Error("This model covers READ COMMITTED and REPEATABLE READ. SERIALIZABLE adds checks it does not draw.");
        s.iso = SQ_ISO[iso];
        s.asked = iso;
        s.st = "active";
        s.snap = null;
        return { res: { tag: "BEGIN" } };
      }
      if (/^(COMMIT|END)$/.test(cmd)) {
        const was = s.st;
        endTx(s, was !== "failed");
        s.st = "idle";
        return { res: { tag: was === "failed" ? "ROLLBACK" : "COMMIT" } };
      }
      if (/^(ROLLBACK|ABORT)$/.test(cmd)) {
        endTx(s, false);
        s.st = "idle";
        return { res: { tag: "ROLLBACK" } };
      }
      const auto = s.st === "idle";
      if (auto) s.st = "auto";
      const snap = snap0 || (s.iso === "repeatable read" && s.snap ? s.snap : snapOf(s));
      if (s.iso === "repeatable read" && !auto) s.snap = snap;
      const finish = (r) => {
        if (auto) {
          endTx(s, true);
          s.st = "idle";
        }
        return r;
      };
      const sel = /^\s*SELECT\b/i.test(ql);
      const lockM = sel && /\bFOR\s+(UPDATE|NO\s+KEY\s+UPDATE|SHARE)\b/i.exec(ql);
      if (sel && !lockM) {
        const at = await load(s, visible(s, snap));
        const r = await onCopy(s, ql);
        void at;
        return finish({ res: { tag: "SELECT", fields: r.fields.map((f) => f.name), rows: r.rows.map((x) => r.fields.map((f) => x[f.name])) } });
      }
      const um = /^\s*UPDATE\s+([\w."]+)\s+SET\s+([\s\S]+?)(?:\s+WHERE\s+([\s\S]+?))?\s*$/i.exec(ql);
      const dm = /^\s*DELETE\s+FROM\s+([\w."]+)(?:\s+WHERE\s+([\s\S]+?))?\s*$/i.exec(ql);
      const im = /^\s*INSERT\s+INTO\s+([\w."]+)/i.exec(ql);
      const fm = lockM && /\bFROM\s+([\w."]+)(?:\s+(?:AS\s+)?\w+)?(?:\s+WHERE\s+([\s\S]+?))?\s+(?:ORDER\s+BY[\s\S]+?)?FOR\s+/i.exec(ql);
      const tname = (um || dm || im || fm || [])[1];
      if (!tname) throw new Error("The two-session model follows SELECT, SELECT … FOR UPDATE, UPDATE, INSERT and DELETE on one table, plus BEGIN, COMMIT and ROLLBACK.");
      if (tname.replace(/"/g, "") !== T.name) throw new Error(`The two-session model watches one table, ${T.name}.`);
      begin(s);
      if (im) {
        await load(s, visible(s, snap));
        let r;
        try {
          r = await onCopy(s, ql.replace(/\s+RETURNING[\s\S]*$/i, "") + " RETURNING row_to_json(" + tn + ") AS r");
        } catch (e) {
          const er = sqlErr(e);
          return fail(s, er.message, er.detail);
        }
        r.rows.forEach((x) => vers.push({ k: "mv" + vn++, row: key(x.r), r: x.r, xmin: s.xid, xmax: null, lock: null }));
        s.writes.push(ql);
        return finish({ res: { tag: "INSERT", n: r.rows.length } });
      }
      const where = um ? um[3] : dm ? dm[2] : fm[2];
      const match = async (rows) => {
        const at = await load(s, rows);
        const r = await onCopy(s, `SELECT ctid::text AS c FROM ${tn}${where ? " WHERE " + where : ""}`);
        return r.rows.map((x) => at.get(x.c));
      };
      let targets = await match(visible(s, snap));
      const touched = [];
      for (let v of targets) {
        const b = blockerOf(v, s);
        if (b != null) {
          const o = waitsOn(s, b);
          if (o && o.wait && o.wait.on === s.xid) return fail(s, "deadlock detected", `Session ${s.n} (tx ${s.xid}) waits for tx ${b}; session ${o.n} (tx ${b}) waits for tx ${s.xid}.`);
          c.wait++;
          return { wait: b, snap };
        }
        if (v.xmax != null && v.xmax !== s.xid && tx[v.xmax] === "committed") {
          if (s.iso === "repeatable read") return fail(s, "could not serialize access due to concurrent update");
          let nv = v;
          while (nv && nv.xmax != null && tx[nv.xmax] === "committed") nv = vers.find((x) => x.k === nv.next);
          if (!nv || !(await match([nv])).length) continue;
          v = nv;
        }
        touched.push(v);
      }
      for (const v of touched) {
        if (fm) {
          v.lock = s.xid;
          continue;
        }
        if (dm) {
          v.xmax = s.xid;
          continue;
        }
        await load(s, [v]);
        let r;
        try {
          r = await onCopy(s, `UPDATE ${tn} SET ${um[2]} RETURNING row_to_json(${tn}) AS r`);
        } catch (e) {
          const er = sqlErr(e);
          return fail(s, er.message, er.detail);
        }
        const nv = { k: "mv" + vn++, row: v.row, r: r.rows[0].r, xmin: s.xid, xmax: null, lock: null };
        v.xmax = s.xid;
        v.next = nv.k;
        vers.push(nv);
      }
      if (!fm && touched.length) s.writes.push(ql);
      if (fm) {
        const at = await load(s, touched);
        void at;
        const r = await onCopy(s, ql.replace(/\bFOR\s+(UPDATE|NO\s+KEY\s+UPDATE|SHARE)\b[\s\S]*$/i, ""));
        return finish({ res: { tag: "SELECT", fields: r.fields.map((f) => f.name), rows: r.rows.map((x) => r.fields.map((f) => x[f.name])), locked: touched.length } });
      }
      return finish({ res: { tag: um ? "UPDATE" : "DELETE", n: touched.length } });
    };
    const steps = [];
    const vName = (v) => `${v.xmin === 100 ? "setup" : "tx " + v.xmin}`;
    const view = (o = {}) => {
      const rows = vers.map((v) => {
        const st = (x) => x == null ? "" : x === 100 ? "committed" : tx[x] === "active" ? "open" : tx[x] === "aborted" ? "rolled back" : "committed";
        const cls = o.cls && o.cls[v.k] || (newSee(v) ? "" : "dim");
        return {
          k: v.k,
          v: [...cols.map((cn) => v.r[cn]), `${vName(v)} · ${st(v.xmin)}`, v.xmax != null ? `tx ${v.xmax} · ${st(v.xmax)}` : "—"],
          cls,
          tag: v.lock != null && tx[v.lock] === "active" ? `locked by ${v.lock}` : !newSee(v) ? tx[v.xmin] !== "committed" ? "not committed" : "old version" : "",
          tagc: v.lock != null && tx[v.lock] === "active" ? "warn" : "bad"
        };
      });
      const lane = (s) => {
        const chip = s.st === "failed" ? `<b>failed</b>: only ROLLBACK is accepted` : s.wait ? `<b>waiting</b> for tx ${s.wait.on}` : s.xid != null ? `in tx ${s.xid}` : s.st === "active" ? "in a transaction" : "no open transaction";
        const iso = s.st === "active" || s.xid != null || s.wait ? `<small>${esc3((s.asked || s.iso).toUpperCase())}</small>` : "";
        const res = s.res && s.res.fields ? sqTbl({ name: `${s.n} sees`, cap: sqPl(s.res.rows.length, "row"), cols: s.res.fields, rows: s.res.rows.map((r, i) => ({ k: `r${s.n}${i}`, v: r })), empty: "no rows" }) : "";
        return `<div class="sq-lane ${s.wait ? "wait" : s.st === "failed" ? "bad" : o.who === s.n ? "cur" : ""}" data-k="lane${s.n}"><p class="sq-lane-h"><span>Session ${s.n}</span>${iso}</p><p class="sq-lane-s">${chip}</p>${s.last ? sqStmtCard(s.last.sql, s.last.st) : ""}${res}</div>`;
      };
      const mid = sqTbl({ name: `${T.name}: every version`, cap: "shared by both sessions", cols: [...cols, "made by", "ended by"], rows, empty: "no rows" });
      return sqStage([`<div class="sq-lanes">${lane(S.A)}${lane(S.B)}<div class="sq-lane-m">${mid}</div></div>`]);
    };
    steps.push({ view: view(), lines: [], label: "", c: { ...c }, note: C.intro ? sqInline3(C.intro) : `Two sessions, A and B, share the table <code>${esc3(T.name)}</code>. Each runs its statements in the order written; a session that must wait stays stuck until the other one finishes.` });
    const tagOf = (r) => r.tag === "SELECT" ? r.locked != null ? `${sqPl(r.rows.length, "row")}, ${sqPl(r.locked, "row")} locked` : sqPl(r.rows.length, "row") + " returned" : r.n != null ? sqPl(r.n, "row") + " " + { INSERT: "inserted", UPDATE: "updated", DELETE: "deleted" }[r.tag] : r.tag;
    for (let j = 0; j < list.length; j++) {
      const { who, sql: q, at } = list[j], s = S[who], other = S[who === "A" ? "B" : "A"], A = authored[j] || {};
      const lines = Array.from({ length: q.split("\n").length }, (_, i) => sqLineOf(sql, at) + i);
      if (s.wait) throw new Error(`Session ${who} is still waiting for its previous statement, so it cannot run "${q.split("\n")[0]}" yet. Finish the other session first.`);
      const before = new Map(vers.map((v) => [v.k, { xmax: v.xmax, lock: v.lock, xs: tx[v.xmin], ms: tx[v.xmax] }]));
      const r = await exec(s, q);
      const notes = [];
      if (r.wait != null) {
        s.wait = { on: r.wait, sql: q, snap: r.snap };
        s.last = { sql: q, st: { kind: "", msg: `waiting for tx ${r.wait}` } };
        s.res = null;
      } else {
        s.last = { sql: q, st: r.err ? { kind: "bad", msg: r.err.message } : { kind: "ok", msg: tagOf(r.res) } };
        if (r.res && r.res.fields) s.res = r.res;
        else if (r.err) s.res = null;
      }
      if (A.expect) {
        const got = r.wait != null ? "wait" : r.err ? "error" : "ok";
        if (A.expect !== got) throw new Error(`Lesson check failed at statement ${j + 1}: expected ${A.expect}, the model gave ${got}.`);
      }
      if (other.wait && tx[other.wait.on] !== "active") {
        const q2 = other.wait.sql, sn = other.wait.snap;
        other.wait = null;
        const r2 = await exec(other, q2, sn);
        if (r2.wait != null) {
          other.wait = { on: r2.wait, sql: q2, snap: r2.snap };
        } else {
          other.last = { sql: q2, st: r2.err ? { kind: "bad", msg: r2.err.message } : { kind: "ok", msg: tagOf(r2.res) } };
          if (r2.res && r2.res.fields) other.res = r2.res;
          notes.push(r2.err ? `Session ${other.n} wakes up and its statement fails: <b>${esc3(r2.err.message)}</b>.` : `Session ${other.n} stops waiting and its statement finishes: ${esc3(tagOf(r2.res))}.`);
        }
      }
      const cls = {};
      vers.forEach((v) => {
        const p = before.get(v.k);
        if (!p) cls[v.k] = "new";
        else if (p.xmax !== v.xmax || p.lock !== v.lock || p.xs !== tx[v.xmin] || p.ms !== tx[v.xmax]) cls[v.k] = "upd";
      });
      const auto = r.wait != null ? `Session ${who} must <b>wait</b>: tx ${r.wait} has changed or locked that row and has not finished.` : r.err ? `Session ${who}: <b>${esc3(r.err.message)}</b>.${r.err.detail ? " " + esc3(r.err.detail) : ""}` : `Session ${who}: ${esc3(tagOf(r.res))}.`;
      steps.push({ view: view({ cls, who }), note: A.say ? sqInline3(A.say) : [auto, ...notes].join(" "), why: A.why, lines, label: `${who}: ${q.split("\n")[0].slice(0, 40)}`, c: { ...c } });
    }
    if (S.A.wait || S.B.wait) throw new Error("The script ends with a session still waiting. Add the COMMIT or ROLLBACK that releases it.");
    for (const w of order) {
      if (!w.length) continue;
      await db.exec("BEGIN");
      try {
        for (const q of w) await db.query(q);
        await db.exec("COMMIT");
      } catch (e) {
        await db.exec("ROLLBACK");
        throw new Error(`${SQ_FAIL} Replaying the committed transactions on real PostgreSQL failed: ${sqlErr(e).message}`);
      }
    }
    const real = (await db.query(`SELECT row_to_json(x) AS r FROM ${T.q} x`)).rows.map((x) => JSON.stringify(x.r)).sort();
    const model = vers.filter(newSee).map((v) => JSON.stringify(v.r)).sort();
    if (real.join("\n") !== model.join("\n")) throw new Error(`${SQ_FAIL} The model's final table differs from replaying the committed transactions on real PostgreSQL.`);
    steps[steps.length - 1].side = `<p class="sq-ord-n">Checked: replaying the committed transactions one after another on real PostgreSQL gives exactly this final table.</p>`;
    return { steps, counters: [["commit", "Transactions committed"], ["wait", "Times a session waited"], ["fail", "Statements that failed"]], sideTitle: "What the sessions did" };
  }
};
var SQ_NODE_CMDS = /^(APPLY|CRASH|PROMOTE|TAKE|RESTORE)\b/i;
SQL_SIMS.nodes = {
  async build(C, sql) {
    const list = sqlSplit(sql).map((st) => {
      const m = /^([A-Za-z][\w]*)\s*:\s*([\s\S]+)$/.exec(st.sql);
      if (!m) throw new Error("Start every line with the server it goes to, for example primary: or replica:.");
      return { who: m[1].toLowerCase(), sql: m[2].trim(), at: st.at };
    });
    if (list.length > 30) throw new Error("This simulation shows up to 30 statements.");
    const authored = sql.trim() === C.sql.trim() ? C.steps || [] : [];
    return sqlLab(sqlSetupOf(C), async (db) => {
      const names = C.nodes || ["primary", "replica"];
      const drop = () => db.exec(names.concat(["backup"]).map((n) => `DROP SCHEMA IF EXISTS n_${n} CASCADE;`).join(" ") + " SET search_path TO public;");
      await drop();
      try {
        return await SQL_SIMS.nodes.model(db, C, sql, list, authored, names);
      } finally {
        await drop();
      }
    });
  },
  async model(db, C, sql, list, authored, names) {
    const tbls = await sqTables(db);
    if (!tbls.length) throw new Error("This simulation needs at least one table in the setup.");
    const watch = C.watch ? tbls.filter((t) => C.watch.includes(t.name)) : tbls;
    const shard = C.shard || null;
    const copy = async (from, to, where) => {
      await db.exec(`DROP SCHEMA IF EXISTS ${to} CASCADE; CREATE SCHEMA ${to};`);
      for (const T of tbls) {
        const tn = sqIdent(T.name);
        await db.exec(`CREATE TABLE ${to}.${tn} (LIKE ${from}.${tn} INCLUDING ALL); INSERT INTO ${to}.${tn} SELECT * FROM ${from}.${tn} ${where && where[T.name] ? "WHERE " + where[T.name] : ""};`);
      }
    };
    const N = {};
    for (const [i, n] of names.entries()) {
      const where = shard ? { [shard.table]: `abs(hashtext(${sqIdent(shard.key)}::text)) % ${names.length} = ${i}` } : null;
      await copy("public", "n_" + n, where);
      N[n] = { n, role: shard ? "shard" : i === 0 ? "primary" : "replica", up: true, applied: 0, i };
    }
    const log = [];
    let backup = null;
    const c = { log: 0, behind: 0, rows: 0 };
    const on = async (n, q) => {
      await db.exec(`SET search_path TO n_${n}`);
      try {
        return await db.query(q);
      } finally {
        await db.exec("SET search_path TO public");
      }
    };
    const snap = async (n) => {
      const out = [];
      for (const T of watch) {
        const r = await sqQ(db, `SELECT * FROM n_${n}.${sqIdent(T.name)} ORDER BY 1`);
        const f = (await db.query(`SELECT * FROM n_${n}.${sqIdent(T.name)} LIMIT 0`)).fields.map((x) => x.name);
        out.push({ T, cols: f, rows: r.rows });
      }
      return out;
    };
    const primary = () => Object.values(N).find((x) => x.role === "primary" && x.up);
    const shardOf = async (v) => Number((await db.query(`SELECT abs(hashtext($1::text)) % ${names.length} AS s`, [String(v)])).rows[0].s);
    const keyIn = (q) => {
      if (!shard) return null;
      const k = shard.key.replace(/[^\w]/g, "");
      const w = new RegExp(`\\b${k}\\s*=\\s*('(?:[^']|'')*'|-?\\d+)`, "i").exec(q);
      if (w) return w[1].replace(/^'|'$/g, "").replace(/''/g, "'");
      const ins = /^\s*INSERT\s+INTO\s+[\w."]+\s*\(([^)]*)\)\s*VALUES\s*\(([^)]*)\)\s*;?\s*$/i.exec(q);
      if (ins) {
        const cs = ins[1].split(",").map((x) => x.trim().replace(/"/g, "")), vs = sqSplitList(ins[2]);
        const j = cs.indexOf(k);
        if (j >= 0) return vs[j].trim().replace(/^'|'$/g, "").replace(/''/g, "'");
      }
      return null;
    };
    const steps = [];
    const view = async (o = {}) => {
      const boxes = [];
      for (const x of Object.values(N)) {
        const tabs = (await snap(x.n)).map((s) => sqTbl({ name: s.T.name, cap: sqPl(s.rows.length, "row"), cols: s.cols, rows: s.rows.map((r) => ({ k: `${x.n}:${s.T.name}:${sqlFmt(r[0])}`, v: r, cls: o.cls && o.cls[`${x.n}:${s.T.name}:${sqlFmt(r[0])}`] || "" })) })).join("");
        const lag = x.role === "replica" && x.up ? log.length - x.applied : 0;
        const st = !x.up ? "down" : x.role === "primary" ? "primary: takes writes" : x.role === "shard" ? `shard ${x.i} of ${names.length}` : lag ? `${sqPl(lag, "change")} behind` : "up to date";
        const res = o.res && o.res[x.n] ? sqTbl(o.res[x.n]) : "";
        boxes.push(`<div class="sq-node ${x.up ? x.role : "down"} ${o.hot && o.hot.includes(x.n) ? "cur" : ""}" data-k="node:${x.n}"><p class="sq-node-h"><b>${esc3(x.n)}</b><span>${esc3(st)}</span></p>${o.stmt && o.stmt[x.n] ? o.stmt[x.n] : ""}${res}${tabs}</div>`);
      }
      const strip = shard ? "" : `<div class="sq-wal" data-k="wal"><p>change log (stands in for the WAL)</p><ol>${log.map((e, i) => `<li data-k="wal:${i}" class="${o.newLog === i ? "new" : ""}" title="${esc3(e.sql)}">#${i + 1} ${esc3(sqShort(e.sql.replace(/\s+/g, " "), 34))}</li>`).join("") || '<li class="none">empty</li>'}</ol>${backup ? `<p class="sq-bk-n">backup taken after change #${backup.at}</p>` : ""}</div>`;
      return sqStage([`${strip}<div class="sq-nodes" style="--n:${names.length}">${boxes.join("")}</div>`], { top: o.router || "" });
    };
    steps.push({ view: await view(), lines: [], label: "", c: { ...c }, note: C.intro ? sqInline3(C.intro) : shard ? `<code>${esc3(shard.table)}</code> is split across ${names.length} shards by a hash of <code>${esc3(shard.key)}</code>, computed by PostgreSQL's <code>hashtext</code>.` : names.length > 1 ? `One primary takes the writes; ${names.length === 2 ? "a replica copies" : sqPl(names.length - 1, "replica") + " copy"} its changes.` : "One server takes every read and write." });
    for (let j = 0; j < list.length; j++) {
      const { who, sql: q, at } = list[j], A = authored[j] || {};
      const lines = Array.from({ length: q.split("\n").length }, (_, i) => sqLineOf(sql, at) + i);
      const o = { stmt: {}, res: {}, cls: {}, hot: [] };
      let auto = "", err = null;
      const cmd = (SQ_NODE_CMDS.exec(q) || [])[1];
      const before = {};
      for (const x of Object.values(N)) before[x.n] = new Map((await snap(x.n)).flatMap((s) => s.rows.map((r) => [`${x.n}:${s.T.name}:${sqlFmt(r[0])}`, JSON.stringify(r)])));
      if (who === "backup") {
        const p = primary();
        if (!p) throw new Error("There is no primary to back up.");
        if (/^TAKE/i.test(q)) {
          await copy("n_" + p.n, "n_backup", null);
          backup = { at: log.length };
          auto = `A full backup copies every table from <b>${esc3(p.n)}</b>, up to change #${log.length}. The change log keeps growing after it.`;
        } else throw new Error("backup: takes TAKE.");
      } else if (who === "router" || shard && !N[who]) {
        if (!shard) throw new Error("router: is for sharded lessons.");
        const k = keyIn(q), sel = /^\s*SELECT\b/i.test(q);
        const targets = k != null ? [names[await shardOf(k)]] : sel ? names : null;
        if (!targets) throw new Error(`A write without ${shard.key} = … cannot be routed to one shard.`);
        o.hot = targets;
        o.router = sqStmtCard(q) + `<p class="sq-route" data-k="route">${k != null ? `router: hash(${esc3(shard.key)} = ${esc3(k)}) → <b>${esc3(targets[0])}</b>` : `router: no ${esc3(shard.key)} in the query, so it asks <b>every shard</b>`}</p>`;
        const parts = [];
        for (const t of targets) {
          try {
            const r = await on(t, q);
            if (!(r.fields && r.fields.length)) o.stmt[t] = `<p class="sq-node-ok">${sqPl(r.affectedRows || 0, "row")} written here</p>`;
            if (r.fields && r.fields.length) {
              o.res[t] = { name: "answer", cap: sqPl(r.rows.length, "row"), cols: r.fields.map((f) => f.name), rows: r.rows.slice(0, 6).map((x, i) => ({ k: `res:${t}:${i}`, v: r.fields.map((f) => x[f.name]) })) };
              parts.push(r);
            } else {
              await db.query(q);
            }
          } catch (e) {
            err = sqlErr(e);
            o.stmt[t] = sqStmtCard(q, { kind: "bad", msg: err.message });
          }
        }
        if (!err && sel && targets.length > 1) {
          const whole = await db.query(q);
          const got = parts.flatMap((r) => r.rows.map((x) => JSON.stringify(r.fields.map((f) => sqlFmt(x[f.name]))))).sort(), want = whole.rows.map((x) => JSON.stringify(whole.fields.map((f) => sqlFmt(x[f.name])))).sort();
          const same = got.join("\n") === want.join("\n");
          auto = `The query goes to all ${names.length} shards. ${same ? `Putting their rows together gives exactly the answer of the whole table (${sqPl(want.length, "row")}).` : `Each shard answers only for its own rows, so their answers must be <b>combined</b> by the router: run on the whole table, the answer is ${want.length === 1 ? `<code>${esc3(JSON.parse(want[0]).join(", "))}</code>` : sqPl(want.length, "row")}, not the shards' answers stuck together.`}`;
        } else if (!err) auto = k != null ? `Only <b>${esc3(targets[0])}</b> is asked. The other shards do no work at all.` : "";
      } else {
        const x = N[who];
        if (!x) throw new Error(`There is no server called ${who}. This lesson has ${names.join(", ")}.`);
        o.hot = [who];
        if (cmd === "CRASH") {
          x.up = false;
          auto = `<b>${esc3(who)}</b> crashes. Anything sent to it now fails.`;
        } else if (cmd === "PROMOTE") {
          if (x.role !== "replica" || !x.up) throw new Error("Only a running replica can be promoted.");
          const lost = log.length - x.applied;
          Object.values(N).forEach((y) => {
            if (y.role === "primary") y.role = "old primary";
          });
          x.role = "primary";
          log.splice(x.applied);
          c.log = log.length;
          Object.values(N).forEach((y) => {
            if (y.role === "replica") y.applied = Math.min(y.applied, log.length);
          });
          auto = `<b>${esc3(who)}</b> is promoted and takes the writes from now on.${lost ? ` It had not applied the last ${sqPl(lost, "change")}, so ${lost === 1 ? "that change is" : "those changes are"} <b>lost</b>.` : " It had applied every change, so nothing is lost."}`;
        } else if (cmd === "APPLY") {
          if (x.role !== "replica") throw new Error("APPLY is for a replica.");
          const todo = log.slice(x.applied);
          for (const e of todo) await on(who, e.sql);
          x.applied = log.length;
          auto = todo.length ? `<b>${esc3(who)}</b> applies ${sqPl(todo.length, "change")} from the log, in order. It now matches the primary.` : `${esc3(who)} has nothing new to apply.`;
        } else if (cmd === "RESTORE") {
          if (!backup) throw new Error("Take a backup first: backup: TAKE;");
          const m = /UNTIL\s+(\d+)/i.exec(q), until = m ? Math.min(+m[1], log.length) : log.length;
          if (until < backup.at) throw new Error(`The backup already contains change #${backup.at}; restore can only replay forward from it.`);
          await copy("n_backup", "n_" + who, null);
          for (const e of log.slice(backup.at, until)) await on(who, e.sql);
          x.up = true;
          x.role = "primary";
          x.applied = until;
          Object.values(N).forEach((y) => {
            if (y !== x && y.role === "primary") y.role = "old primary";
          });
          auto = `<b>${esc3(who)}</b> is rebuilt from the backup, then replays changes #${backup.at + 1} to #${until} from the log${until < log.length ? `, and stops before #${until + 1}` : ""}.`;
        } else if (!x.up) {
          err = { message: `could not connect to server "${who}": it is down` };
        } else {
          const write = !/^\s*(SELECT|WITH|SHOW|EXPLAIN)\b/i.test(q);
          if (write && x.role !== "primary" && x.role !== "shard") err = { message: "cannot execute " + sqlCommand(q) + " in a read-only transaction" };
          else {
            try {
              const r = await on(who, q);
              if (write && x.role === "primary") {
                log.push({ sql: q });
                o.newLog = log.length - 1;
                c.log = log.length;
                if (C.sync) {
                  for (const y of Object.values(N)) if (y.role === "replica" && y.up) {
                    for (const e of log.slice(y.applied)) await on(y.n, e.sql);
                    y.applied = log.length;
                  }
                }
              }
              o.stmt[who] = sqStmtCard(q, { kind: "ok", msg: r.fields && r.fields.length ? sqPl(r.rows.length, "row") : sqPl(r.affectedRows || 0, "row") + " changed" });
              if (r.fields && r.fields.length) o.res[who] = { name: "answer", cap: sqPl(r.rows.length, "row"), cols: r.fields.map((f) => f.name), rows: r.rows.slice(0, 6).map((y, i) => ({ k: `res:${who}:${i}`, v: r.fields.map((f) => y[f.name]) })) };
              auto = write ? `<b>${esc3(who)}</b> commits the change and adds it to the log as #${log.length}.${!Object.values(N).some((y) => y.role === "replica" && y.up) ? "" : C.sync ? " Synchronous replication: the commit waits until every replica has it." : " The replicas have not seen it yet."}` : `<b>${esc3(who)}</b> answers from its own copy${x.role === "replica" && log.length - x.applied ? `, which is ${sqPl(log.length - x.applied, "change")} behind the primary` : ""}.`;
            } catch (e) {
              err = sqlErr(e);
            }
          }
        }
        if (err) {
          o.stmt[who] = sqStmtCard(q, { kind: "bad", msg: err.message });
          auto = `<b>${esc3(who)}</b>: ${esc3(err.message)}.`;
        } else if (!o.stmt[who]) o.stmt[who] = sqStmtCard(q, { kind: "ok", msg: cmd ? cmd.toLowerCase() : "done" });
      }
      if (A.expect && A.expect === "error" !== !!err) throw new Error(`Lesson check failed at statement ${j + 1}: expected ${A.expect}, got ${err ? "error: " + err.message : "ok"}.`);
      let changed = 0;
      for (const x of Object.values(N)) for (const s of await snap(x.n)) for (const r of s.rows) {
        const k = `${x.n}:${s.T.name}:${sqlFmt(r[0])}`, p = before[x.n].get(k);
        if (p === void 0) {
          o.cls[k] = "new";
          changed++;
        } else if (p !== JSON.stringify(r)) {
          o.cls[k] = "upd";
          changed++;
        }
      }
      c.rows += changed;
      c.behind = Object.values(N).filter((y) => y.role === "replica" && y.up).reduce((a, y) => Math.max(a, log.length - y.applied), 0);
      steps.push({ view: await view(o), note: A.say ? sqInline3(A.say) : auto, why: A.why, lines, label: `${who}: ${q.split("\n")[0].slice(0, 36)}`, c: { ...c } });
    }
    return { steps, counters: shard ? [["rows", "Rows written or changed"]] : [["log", "Changes in the log"], ["behind", "Most changes a replica is behind"], ["rows", "Rows written or changed"]], sideTitle: "What the servers did" };
  }
};
SQL_SIMS.pool = {
  async build(C, sql) {
    const P = Object.assign({ clients: 8, max: 5, size: 3, open: 3, run: 1 }, C.pool || {});
    return sqlLab(sqlSetupOf(C), async (db) => {
      const s = sql.trim().replace(/;\s*$/, "");
      if (sqlSplit(s).length !== 1) throw new Error("Every client runs the same one query.");
      const real = await db.query(s);
      const ans = real.fields && real.fields.length ? sqTbl({ name: "each client gets", cap: sqPl(real.rows.length, "row"), cols: real.fields.map((f) => f.name), rows: real.rows.slice(0, 3).map((r, i) => ({ k: "ans" + i, v: real.fields.map((f) => r[f.name]) })) }) : "";
      const play = (pooled) => {
        const cl = Array.from({ length: P.clients }, (_, i) => ({ i, st: "wait", left: 0, conn: null, cells: [], done: false, refused: false }));
        const conns = pooled ? Array.from({ length: P.size }, (_, i) => ({ i, busy: null })) : [];
        let opened = pooled ? P.size : 0, t = 0, open = 0;
        const frames = [];
        while (cl.some((x) => !x.done) && t < 80) {
          const free = [];
          for (const x of cl) {
            if (x.done) continue;
            if (x.st === "wait") {
              if (pooled) {
                const c2 = conns.find((k) => k.busy == null);
                if (c2) {
                  c2.busy = x.i;
                  x.conn = c2.i;
                  x.st = "run";
                  x.left = P.run;
                }
              } else if (open < P.max) {
                open++;
                opened++;
                x.st = "open";
                x.left = P.open;
              } else {
                x.refused = true;
                x.done = true;
                x.cells.push("refused");
                continue;
              }
            }
            x.cells.push(x.st);
            x.left--;
            if (x.left === 0) {
              if (x.st === "open") {
                x.st = "run";
                x.left = P.run;
              } else if (x.st === "run") {
                x.done = true;
                free.push(x);
              }
            }
          }
          free.forEach((x) => {
            if (pooled) conns[x.conn].busy = null;
            else open--;
          });
          t++;
          frames.push({ t, cells: cl.map((x) => x.cells.slice()), done: cl.filter((x) => x.done && !x.refused).length, refused: cl.filter((x) => x.refused).length, opened, busy: cl.filter((x) => /^(run|open)$/.test(x.cells[t - 1] || "")).length });
        }
        return frames;
      };
      const steps = [], c = { opened: 0, refused: 0, ticks: 0 };
      const grid = (f, pooled) => {
        const W = Math.max(...f.cells.map((x) => x.length), 1);
        const word = { open: "opening a connection", run: "running the query", wait: "waiting for a free connection", refused: "refused" };
        return `<div class="sq-pool" data-k="pool"><p class="sq-pool-h">${pooled ? `with a pool of ${P.size} open connections` : `no pool: every client opens its own connection (server limit ${P.max})`} · tick ${f.t}</p>
          <div class="sq-pool-g" style="--w:${W}">${f.cells.map((row, i) => `<div class="sq-pool-r" data-k="cl${i}"><span>client ${i + 1}</span><span class="cells">${row.map((x) => `<i class="${x}" title="${word[x]}"></i>`).join("")}</span></div>`).join("")}</div>
          <p class="sq-pool-k"><i class="open"></i> opening a connection (${P.open} ticks) <i class="run"></i> query (${P.run} tick${P.run === 1 ? "" : "s"}) <i class="wait"></i> waiting <i class="refused"></i> refused</p></div>`;
      };
      const runs = [["no pool", false], ["pool", true]];
      const totals = [];
      for (const [label, pooled] of runs) {
        const fr = play(pooled), last = fr[fr.length - 1];
        const pick = fr.filter((f, i) => i === 0 || i === fr.length - 1 || i % 2 === 1);
        pick.forEach((f, i) => {
          const end = i === pick.length - 1;
          Object.assign(c, { opened: f.opened, refused: f.refused, ticks: f.t });
          steps.push({
            view: sqStage([grid(f, pooled), end ? ans : ""]),
            lines: [],
            label: `${label}: tick ${f.t}`,
            c: { ...c },
            note: end ? pooled ? `With the pool, all ${P.clients} clients are served in <b>${f.t} ticks</b> using only ${P.size} connections, opened once. Clients queue for a moment instead of paying to connect.` : `Without a pool, ${sqPl(f.opened, "connection")} were opened and ${f.refused ? `<b>${sqPl(f.refused, "client")} refused</b> (PostgreSQL says <code>sorry, too many clients already</code>)` : "none refused"}. The last client finished at tick ${f.t}.` : pooled ? `Tick ${f.t}: ${f.busy} of ${P.size} pooled connections busy, ${sqPl(f.done, "client")} done; the others wait their turn.` : `${f.busy} connections open at once; each one spends ${P.open} ticks just connecting before a ${P.run}-tick query.`
          });
        });
        totals.push({ label, t: last.t, opened: last.opened, refused: last.refused });
      }
      steps.push({
        view: sqStage([sqBars(totals.map((x, i) => ({ k: x.label, label: x.label, v: x.t, cls: i === 1 ? "win" : "" })), "ticks"), ans]),
        lines: [],
        label: "compare",
        c: { ...c },
        note: `Same ${P.clients} clients, same query. The pool finishes in ${totals[1].t} ticks with ${totals[1].opened} connections; without it, ${totals[0].t} ticks, ${totals[0].opened} connections opened${totals[0].refused ? ` and ${totals[0].refused} refused` : ""}.`
      });
      return { steps, counters: [["opened", "Connections opened"], ["refused", "Clients refused"], ["ticks", "Ticks so far"]], sideTitle: "Teaching model: model ticks, not milliseconds" };
    });
  }
};
export {
  SP_NUM,
  SP_SNIP,
  SP_TYPES,
  SQI_LV,
  SQI_RATES,
  SQL_CONCEPTS,
  SQL_DATASETS,
  SQL_LEVELS,
  SQL_NODE_SAY,
  SQL_ORDER,
  SQL_PROBLEMS,
  SQL_RUNS,
  SQL_RUN_AT,
  SQL_SIMS,
  SQL_VENDOR,
  SQP_LV,
  SQ_AGG_RE,
  SQ_FAIL,
  SQ_GUIDE,
  SQ_ISO,
  SQ_KW,
  SQ_LOCK_ONLY,
  SQ_NODE_CMDS,
  SQ_ORDER,
  SQ_PARTS,
  SQ_WORDS,
  SQ_XS,
  lrSqlRuns,
  renderSql,
  sp,
  spBoot,
  spCaret,
  spComparePlans,
  spCurrent,
  spEdKey,
  spErrBox,
  spExplain,
  spGenOpen,
  spGenSql,
  spHist,
  spHistView,
  spOne,
  spReset,
  spResults,
  spRun,
  spSameRows,
  spSchema,
  spSelected,
  spShow,
  spStarter,
  spState,
  spTables,
  sq,
  sqArrow,
  sqAttr,
  sqBars,
  sqBlankSubs,
  sqBlk,
  sqCalls,
  sqClauses,
  sqColsIn,
  sqDone,
  sqEnd,
  sqErrTag,
  sqFocus,
  sqForced,
  sqGo,
  sqGuide,
  sqHero,
  sqHl,
  sqIdent,
  sqIndex,
  sqInspect,
  sqItem,
  sqKeyOf,
  sqKeys,
  sqLevelOf,
  sqLineOf,
  sqLinesOfClause,
  sqLinkData,
  sqLinkLayout,
  sqLinkRO,
  sqMeta,
  sqMs,
  sqNext,
  sqNodePages,
  sqObserve,
  sqOff,
  sqOneTable,
  sqOpen,
  sqOrderSide,
  sqP,
  sqPageGrid,
  sqParen,
  sqParseFrom,
  sqParseWith,
  sqPl,
  sqPlanNodes,
  sqPlanTree,
  sqPlayer,
  sqQ,
  sqQuiz,
  sqReal,
  sqRecorded,
  sqRelPages,
  sqResolve,
  sqRowKey,
  sqRows,
  sqSame,
  sqSave,
  sqSay,
  sqSeen,
  sqSessParse,
  sqShape,
  sqShort,
  sqSnap,
  sqSnapAll,
  sqSpan,
  sqSplitList,
  sqStage,
  sqStmtCard,
  sqStop,
  sqSubs,
  sqTables,
  sqTabs,
  sqTail,
  sqTbl,
  sqVersions,
  sqWireIndex,
  sqWireTabs,
  sqi,
  sqiCard,
  sqiSave,
  sqiSee,
  sqiState,
  sqlBarChart,
  sqlCommand,
  sqlCreate,
  sqlEng,
  sqlEnsureDataset,
  sqlErDiagram,
  sqlErr,
  sqlExplain,
  sqlFmt,
  sqlInterviewList,
  sqlInterviewWire,
  sqlKb,
  sqlLab,
  sqlLabDb,
  sqlLabSnapshot,
  sqlLessonStop,
  sqlLib,
  sqlPlanText,
  sqlPlanTotals,
  sqlPlanView,
  sqlPlayDb,
  sqlPlayground,
  sqlPracticeList,
  sqlPracticeOpen,
  sqlPracticeRoute,
  sqlPracticeWire,
  sqlRelease,
  sqlRenderLesson,
  sqlRunScript,
  sqlSetupOf,
  sqlSplit,
  sqlTryCode,
  sqlVendorUrl,
  sqp,
  sqpById,
  sqpCell,
  sqpCompare,
  sqpGrid,
  sqpNum,
  sqpOutHtml,
  sqpPage,
  sqpRowKey,
  sqpRun,
  sqpRunOn,
  sqpSave,
  sqpSetup,
  sqpState,
  sqx
};
