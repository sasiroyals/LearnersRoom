#!/usr/bin/env node
/* tools/esm/check_esm.cjs (Phase 2B): rules for src/js as ES modules. Run after `python build.py` (it reads the bundle
   entries in src/js/gen/). Exit 1 with a list on failure.
   1. Load order. esbuild turns top-level const/let/class into var when it bundles, so a value read before its module
      has run is undefined instead of an error. This rule finds those reads before they ship: it runs the ES module
      evaluation order (each bundle entry's imports, depth first, in order; the shell first) and checks that every
      binding a module reads at load time (outside functions, or in a function it calls at load time, followed through)
      belongs to a module that has already run.
   2. lrMod('<bundle>').name / lrMaybe('<bundle>').name: the bundle exists and exports that name.
   3. 00f-late.js stand-ins: lrLate('<bundle>', '<name>') names a function that bundle exports.
   4. --cycles: list the import cycles (strongly connected modules) and fail if there are more than --max-cycle-files
      modules in cycles (default: report only).
   Usage: node tools/esm/check_esm.cjs [--cycles] [--max-cycle-files N] */
'use strict';
const fs = require('fs'), path = require('path');
const acorn = require('acorn');
const SRC = path.join(__dirname, '..', '..', 'src', 'js'), GEN = path.join(SRC, 'gen');
const args = process.argv.slice(2);
const bad = [];
const mods = {};   // abs path -> info
/* callbacks these run at once (a function passed anywhere else is taken to run later: an event, a route, a timer) */
const NOW = new Set(['forEach', 'map', 'filter', 'reduce', 'reduceRight', 'some', 'every', 'find', 'findIndex', 'findLast', 'flatMap', 'sort', 'from',
  'replace', 'replaceAll', 'call', 'apply']);

function patNames(p, out) {
  if (!p) return out;
  if (p.type === 'Identifier') out.push(p.name);
  else if (p.type === 'ObjectPattern') p.properties.forEach(q => patNames(q.type === 'RestElement' ? q.argument : q.value, out));
  else if (p.type === 'ArrayPattern') p.elements.forEach(e => patNames(e, out));
  else if (p.type === 'AssignmentPattern') patNames(p.left, out);
  else if (p.type === 'RestElement') patNames(p.argument, out);
  return out;
}
function declsIn(node, set) {
  (function walk(n) {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'VariableDeclaration') n.declarations.forEach(d => patNames(d.id, []).forEach(x => set.add(x)));
    if (n.type === 'FunctionDeclaration') { set.add(n.id.name); return; }
    if (n.type === 'ClassDeclaration') set.add(n.id.name);
    if (n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression') return;
    if (n.type === 'CatchClause' && n.param) patNames(n.param, []).forEach(x => set.add(x));
    for (const k in n) { if (k === 'type' || k === 'start' || k === 'end' || k === 'loc') continue; const v = n[k];
      if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); }
  })(node);
  return set;
}
const calleeName = c => c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed ? c.property.name : null;

function load(file) {
  file = path.resolve(file);
  if (mods[file]) return mods[file];
  const src = fs.readFileSync(file, 'utf8');
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', locations: true });
  const m = mods[file] = { file, rel: path.relative(SRC, file), imports: [], local: {}, binds: {}, exportsAll: [], exportNames: new Set(), fnRefs: {}, loadRefs: [], loadCalls: [], dyn: [], late: [] };
  for (const s of ast.body) {
    if (s.type === 'ImportDeclaration') {
      const from = path.resolve(path.dirname(file), s.source.value); m.imports.push(from);
      for (const sp of s.specifiers) m.binds[sp.local.name] = { from, name: sp.type === 'ImportSpecifier' ? sp.imported.name : sp.type === 'ImportNamespaceSpecifier' ? '*' : 'default' };
    } else if (s.type === 'ExportAllDeclaration') { const from = path.resolve(path.dirname(file), s.source.value); m.imports.push(from); m.exportsAll.push(from); }
    else if (s.type === 'ExportNamedDeclaration' && s.source) m.imports.push(path.resolve(path.dirname(file), s.source.value));
    const d = s.type === 'ExportNamedDeclaration' ? s.declaration : s;
    if (!d) continue;
    if (d.type === 'FunctionDeclaration') m.local[d.id.name] = { kind: 'function', node: d };
    else if (d.type === 'ClassDeclaration') m.local[d.id.name] = { kind: 'class', node: d };
    else if (d.type === 'VariableDeclaration') d.declarations.forEach(x => patNames(x.id, []).forEach(n => { m.local[n] = { kind: d.kind, node: x }; }));
    if (s.type === 'ExportNamedDeclaration' && d) Object.keys(m.local).forEach(n => { if (s.declaration) m.exportNames.add(n); });
  }
  /* references: at load (outside functions, or in a function run at load) and in each top-level function */
  function visit(n, scopes, ctx, parent, key) {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'ImportDeclaration' || n.type === 'ExportAllDeclaration') return;
    if (n.type === 'CallExpression' || n.type === 'NewExpression') {
      const c = n.callee, cn = calleeName(c);
      /* lrMod('b').x / lrMaybe('b').x is checked where the member expression is */
      if (c.type === 'Identifier' && ctx.load) ctx.calls.push(c.name);
      if (c.type === 'Identifier') ctx.callIds = (ctx.callIds || new Set()).add(c);
      if (c.type === 'Identifier' && c.name === 'lrLate' && n.arguments.length === 2) m.late.push([n.arguments[0].value, n.arguments[1].value]);
      visit(c, scopes, ctx, n, 'callee');
      const deferred = !(cn && NOW.has(cn));
      for (const a of n.arguments) {
        if ((a.type === 'ArrowFunctionExpression' || a.type === 'FunctionExpression') && ctx.load && !deferred) visitFn(a, scopes, ctx);   // runs now (forEach, map, an IIFE's argument)
        else visit(a, scopes, ctx, n, 'arguments');
      }
      return;
    }
    if (n.type === 'MemberExpression' && n.object.type === 'CallExpression' && n.object.callee.type === 'Identifier' && /^lr(Mod|Maybe)$/.test(n.object.callee.name) && !n.computed) {
      const a = n.object.arguments[0];
      m.dyn.push({ bundle: a && a.value, name: n.property.name, line: n.loc.start.line });
    }
    const isFn = n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression';
    if (isFn) {
      if (parent && parent.type === 'CallExpression' && key === 'callee' && ctx.load) return visitFn(n, scopes, ctx);   // IIFE
      return visitFn(n, scopes, { load: false, refs: ctx.fnSink || [], calls: [], fnSink: ctx.fnSink });
    }
    if (n.type === 'ClassExpression' || n.type === 'ClassDeclaration') {
      if (n.superClass) visit(n.superClass, scopes, ctx, n, 'superClass');
      return visit(n.body, scopes, { load: false, refs: ctx.fnSink || [], calls: [], fnSink: ctx.fnSink }, n, 'body');
    }
    if (n.type === 'PropertyDefinition' && n.static !== true) { if (n.computed) visit(n.key, scopes, ctx); return visit(n.value, scopes, { load: false, refs: ctx.fnSink || [], calls: [], fnSink: ctx.fnSink }); }
    if (n.type === 'CatchClause') { const s = new Set(n.param ? patNames(n.param, []) : []); declsIn(n.body, s); return visit(n.body, [...scopes, s], ctx, n, 'body'); }
    if (n.type === 'Identifier') {
      if (parent && ((parent.type === 'MemberExpression' && key === 'property' && !parent.computed) ||
        ((parent.type === 'Property' || parent.type === 'MethodDefinition' || parent.type === 'PropertyDefinition') && key === 'key' && !parent.computed && !(parent.shorthand && parent.value === n)) ||
        parent.type === 'LabeledStatement' || parent.type === 'BreakStatement' || parent.type === 'ContinueStatement' ||
        parent.type === 'ExportSpecifier' || parent.type === 'ImportSpecifier')) return;
      if (parent && parent.type === 'UnaryExpression' && parent.operator === 'typeof') return;   /* typeof of an import that has not run still throws, but a guard on an import is pointless: not checked */
      if (scopes.some(s => s.has(n.name))) return;
      ctx.refs.push({ name: n.name, line: n.loc.start.line, call: !!(parent && (parent.type === 'CallExpression' || parent.type === 'NewExpression') && key === 'callee') });
      return;
    }
    if (n.type === 'BlockStatement' && parent && !/Function/.test(parent.type)) {
      const s = new Set();
      for (const st of n.body) {
        if (st.type === 'VariableDeclaration' && st.kind !== 'var') st.declarations.forEach(d => patNames(d.id, []).forEach(x => s.add(x)));
        if (st.type === 'ClassDeclaration' || st.type === 'FunctionDeclaration') s.add(st.id.name);
      }
      scopes = [...scopes, s];
    }
    if (n.type === 'ForStatement' || n.type === 'ForInStatement' || n.type === 'ForOfStatement') {
      const d = n.init || n.left;
      if (d && d.type === 'VariableDeclaration' && d.kind !== 'var') { const s = new Set(); d.declarations.forEach(x => patNames(x.id, []).forEach(y => s.add(y))); scopes = [...scopes, s]; }
    }
    if (n.type === 'Property' && n.shorthand && n.key === n.value) return visit(n.value, scopes, ctx, n, 'value');
    for (const k in n) { if (k === 'type' || k === 'start' || k === 'end' || k === 'loc') continue; const v = n[k];
      if (Array.isArray(v)) v.forEach(c => visit(c, scopes, ctx, n, k)); else if (v && typeof v.type === 'string') visit(v, scopes, ctx, n, k); }
  }
  function visitFn(f, scopes, ctx) {
    const s = new Set(); f.params.forEach(p => patNames(p, []).forEach(x => s.add(x)));
    if (f.id && f.type === 'FunctionExpression') s.add(f.id.name);
    s.add('arguments'); declsIn(f.body, s);
    f.params.forEach(p => visit(p, [...scopes, s], ctx, f, 'params'));
    visit(f.body, [...scopes, s], ctx, f, 'body');
  }
  for (const s of ast.body) {
    const d = s.type === 'ExportNamedDeclaration' ? s.declaration : s;
    if (!d) continue;
    if (d.type === 'FunctionDeclaration') {
      const ctx = { load: false, refs: [], calls: [] }; ctx.fnSink = ctx.refs;
      visitFn(d, [], ctx); m.fnRefs[d.id.name] = ctx.refs;
      /* calls inside a function, for following a load-time call: the callee names are refs too */
      continue;
    }
    const ctx = { load: true, refs: m.loadRefs, calls: m.loadCalls }; ctx.fnSink = [];
    visit(d, [], ctx, ast, 'body');
  }
  m.imports.forEach(load);
  return m;
}

/* the module that declares an imported binding (following export * of the entries) */
function resolve(m, name) {
  const b = m.binds[name];
  if (b) { if (b.name === '*') return null; return owner(mods[b.from], b.name); }
  return m.local[name] ? { mod: m, name } : null;
}
function owner(m, name, seen = new Set()) {
  if (!m || seen.has(m.file)) return null; seen.add(m.file);
  if (m.local[name]) return { mod: m, name };
  if (m.binds[name]) return resolve(m, name);
  for (const f of m.exportsAll) { const o = owner(mods[f], name, seen); if (o) return o; }
  return null;
}
function exported(m, name, seen = new Set()) {
  if (!m || seen.has(m.file)) return false; seen.add(m.file);
  if (m.exportNames.has(name)) return true;
  return m.exportsAll.some(f => exported(mods[f], name, seen));
}

/* evaluation order: the shell, then each track entry (its imports of shell modules are already done) */
const entries = fs.readdirSync(GEN).filter(f => /^entry\..+\.js$/.test(f) && f !== 'entry.single.js').sort((a, b) => (a === 'entry.shell.js' ? -1 : b === 'entry.shell.js' ? 1 : 0));
const pos = {}, state = {};
let n = 0;
function ev(m) {
  if (state[m.file]) return; state[m.file] = 'busy';
  for (const f of m.imports) ev(mods[f]);
  state[m.file] = 'done'; pos[m.file] = n++;
}
const entryMods = {};
for (const e of entries) { const m = load(path.join(GEN, e)); entryMods[/^entry\.(.+)\.js$/.exec(e)[1]] = m; }
for (const e of entries) ev(mods[path.join(GEN, e)]);

/* rule 1 */
let checked = 0;
for (const m of Object.values(mods)) {
  if (/entry\./.test(m.rel)) continue;
  const need = new Map();   // module file -> [why]
  const seenFn = new Set();
  const want = (o, why) => { if (o.mod === m && o.mod.local[o.name].kind === 'function') return; if (o.mod === m) return; if (!need.has(o.mod.file)) need.set(o.mod.file, []); need.get(o.mod.file).push(why); };
  function follow(o, via) {
    /* a function run at load: what its body reads must have run too (its own module's let/const/class included) */
    const key = o.mod.file + ':' + o.name; if (seenFn.has(key)) return; seenFn.add(key);
    for (const r of o.mod.fnRefs[o.name] || []) {
      const t = resolve(o.mod, r.name); if (!t) continue;
      if (t.mod.local[t.name].kind === 'function') { if (r.call) follow(t, via + ' -> ' + r.name); continue; }
      if (t.mod !== m) want(t, `${via} reads ${r.name} (${t.mod.rel})`);
    }
  }
  for (const r of m.loadRefs) {
    const o = resolve(m, r.name); if (!o) continue; checked++;
    if (o.mod.local[o.name].kind === 'function') { if (m.loadCalls.includes(r.name)) follow(o, `${m.rel}:${r.line} calls ${r.name}`); continue; }
    want(o, `${m.rel}:${r.line} reads ${r.name}`);
  }
  for (const [f, why] of need) if (!(pos[f] < pos[m.file])) bad.push(`load order: ${why[0]}, but ${mods[f].rel} has not run yet${why.length > 1 ? ` (+${why.length - 1} more)` : ''}`);
}
/* rules 2 and 3 */
for (const m of Object.values(mods)) {
  for (const d of m.dyn) {
    if (!entryMods[d.bundle]) bad.push(`${m.rel}:${d.line}: lrMod('${d.bundle}'): no such bundle`);
    else if (!exported(entryMods[d.bundle], d.name)) bad.push(`${m.rel}:${d.line}: the ${d.bundle} bundle does not export ${d.name}`);
  }
  for (const [b, name] of m.late) {
    const o = entryMods[b] && owner(entryMods[b], name);
    if (!o || o.mod.local[name].kind !== 'function') bad.push(`${m.rel}: lrLate('${b}', '${name}'): not a function the ${b} bundle exports`);
  }
}
/* rule 4: cycles (Tarjan) among the source modules */
let cyc = [];
{
  const ids = {}, low = {}, on = new Set(), st = []; let i = 0;
  const srcMods = Object.values(mods).filter(m => !/entry\./.test(m.rel));
  function sc(m) {
    ids[m.file] = low[m.file] = i++; st.push(m); on.add(m.file);
    for (const f of m.imports) { const t = mods[f]; if (/entry\./.test(t.rel)) continue;
      if (ids[f] === undefined) { sc(t); low[m.file] = Math.min(low[m.file], low[f]); } else if (on.has(f)) low[m.file] = Math.min(low[m.file], ids[f]); }
    if (low[m.file] === ids[m.file]) { const c = []; let x; do { x = st.pop(); on.delete(x.file); c.push(x.rel); } while (x !== m); if (c.length > 1) cyc.push(c.sort()); }
  }
  srcMods.forEach(m => { if (ids[m.file] === undefined) sc(m); });
}
const inCycles = cyc.reduce((s, c) => s + c.length, 0);
if (args.includes('--cycles')) for (const c of cyc.sort((a, b) => b.length - a.length)) console.log(`cycle of ${c.length}: ${c.join(' ')}`);
const maxCyc = args.includes('--max-cycle-files') ? +args[args.indexOf('--max-cycle-files') + 1] : Infinity;
if (inCycles > maxCyc) bad.push(`${inCycles} modules are in import cycles (at most ${maxCyc})`);
if (bad.length) { console.log(`check_esm: ${bad.length} problem(s)\n  ` + bad.join('\n  ')); process.exit(1); }
console.log(`check_esm: ok (${Object.keys(mods).length} modules, ${checked} load-time reads in order, ${cyc.length} import cycles over ${inCycles} modules)`);
