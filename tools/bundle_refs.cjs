/* tools/bundle_refs.cjs: which top-level names each file declares, and which names declared in other files it uses,
   at load time (outside any function: must exist when the file runs) or inside functions (must exist when called).
   Used by tools/check_modules.cjs --bundles. Scope-aware for functions, blocks, loops and catch clauses. */
// Precise cross-file analysis of src/js: top-level names, global references (inside functions vs at load time),
// and assignments to names defined in another file.
'use strict';
const acorn = require('acorn');
const fs = require('fs'), path = require('path');
function patNames(p, out) {
  if (!p) return out;
  if (p.type === 'Identifier') out.push(p.name);
  else if (p.type === 'ObjectPattern') p.properties.forEach(q => patNames(q.type === 'RestElement' ? q.argument : q.value, out));
  else if (p.type === 'ArrayPattern') p.elements.forEach(e => patNames(e, out));
  else if (p.type === 'AssignmentPattern') patNames(p.left, out);
  else if (p.type === 'RestElement') patNames(p.argument, out);
  return out;
}
function analyze(DIR, files) {
  files = files || fs.readdirSync(DIR).filter(f => f.endsWith('.js')).sort();
const res = {};
for (const f of files) {
  const src = fs.readFileSync(path.join(DIR, f), 'utf8');
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: true, locations: true });
  const top = new Set();
  for (const s of ast.body) {
    if (s.type === 'FunctionDeclaration' || s.type === 'ClassDeclaration') top.add(s.id.name);
    else if (s.type === 'VariableDeclaration') s.declarations.forEach(d => patNames(d.id, []).forEach(n => top.add(n)));
  }
  const refs = new Map(); // name -> {fn:bool, load:bool}
  const assigns = new Set();
  // collect declarations within a function body (hoisted, approximate: all nested blocks except nested functions)
  function declsIn(node, set) {
    (function walk(n) {
      if (!n || typeof n.type !== 'string') return;
      if (n.type === 'VariableDeclaration') n.declarations.forEach(d => patNames(d.id, []).forEach(x => set.add(x)));
      if (n.type === 'FunctionDeclaration') { set.add(n.id.name); return; }
      if (n.type === 'ClassDeclaration') set.add(n.id.name);
      if (n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression' || n.type === 'ClassExpression' && false) return;
      if (n.type === 'CatchClause' && n.param) patNames(n.param, []).forEach(x => set.add(x));
      for (const k in n) { if (k === 'type' || k === 'start' || k === 'end') continue; const v = n[k];
        if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); }
    })(node);
    return set;
  }
  let gate = null;   // inside lrWith('<bundle>', ...): the bundle that call fetches first
  let guards = new Set();   // names checked with typeof N==='function' / typeof N!=='undefined' on the way here
  /* the names a test proves exist: typeof N==='function', typeof N!=='undefined' (also == / !=), joined with && */
  function proves(t, out) {
    if (!t) return out;
    if (t.type === 'LogicalExpression' && t.operator === '&&') { proves(t.left, out); proves(t.right, out); return out; }
    if (t.type === 'BinaryExpression' && /^[!=]==?$/.test(t.operator)) {
      const [u, l] = t.left.type === 'UnaryExpression' ? [t.left, t.right] : [t.right, t.left];
      if (u.type === 'UnaryExpression' && u.operator === 'typeof' && u.argument.type === 'Identifier' && l.type === 'Literal') {
        const pos = t.operator[0] === '=';
        if ((pos && l.value === 'function') || (!pos && l.value === 'undefined')) out.add(u.argument.name);
      }
    }
    return out;
  }
  function guarded(extra, fn) { const was = guards; guards = new Set([...was, ...extra]); try { fn(); } finally { guards = was; } }
  function visit(n, scopes, inFn, parent, key) {
    if (!n || typeof n.type !== 'string') return;
    // lrWith('b', go) or lrWith(['a', 'b', ...more], go): the named bundles are here when go runs ('a+b')
    const lit = a => a && a.type === 'Literal' && typeof a.value === 'string';
    const named = n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'lrWith' && n.arguments[1] && n.arguments[0]
      && (lit(n.arguments[0]) ? [n.arguments[0].value] : n.arguments[0].type === 'ArrayExpression' ? n.arguments[0].elements.filter(lit).map(e => e.value) : []);
    if (named && named.length) {
      visit(n.callee, scopes, inFn, n, 'callee');
      if (n.arguments[0].type === 'ArrayExpression') n.arguments[0].elements.filter(e => !lit(e)).forEach(e => visit(e, scopes, inFn, n.arguments[0], 'elements'));
      const was = gate; gate = named.join('+');
      n.arguments.slice(1).forEach(a => visit(a, scopes, inFn, n, 'arguments'));
      gate = was; return;
    }
    if (n.type === 'UnaryExpression' && n.operator === 'typeof' && n.argument.type === 'Identifier') return;   // typeof N never throws
    if (n.type === 'LogicalExpression' && n.operator === '&&') {
      visit(n.left, scopes, inFn, n, 'left'); guarded(proves(n.left, new Set()), () => visit(n.right, scopes, inFn, n, 'right')); return;
    }
    if (n.type === 'IfStatement' || n.type === 'ConditionalExpression') {
      visit(n.test, scopes, inFn, n, 'test'); guarded(proves(n.test, new Set()), () => visit(n.consequent, scopes, inFn, n, 'consequent'));
      if (n.alternate) visit(n.alternate, scopes, inFn, n, 'alternate'); return;
    }
    const isFn = n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression';
    if (isFn) {
      const s = new Set(); n.params.forEach(p => patNames(p, []).forEach(x => s.add(x)));
      if (n.type === 'FunctionExpression' && n.id) s.add(n.id.name);
      s.add('arguments');
      declsIn(n.body, s);
      n.params.forEach(p => visit(p, [...scopes, s], true, n, 'params'));
      visit(n.body, [...scopes, s], true, n, 'body');
      return;
    }
    if (n.type === 'ClassExpression' || n.type === 'ClassDeclaration') { if (n.superClass) visit(n.superClass, scopes, inFn); visit(n.body, scopes, inFn); return; }
    if (n.type === 'CatchClause') { const s = new Set(n.param ? patNames(n.param, []) : []); declsIn(n.body, s); visit(n.body, [...scopes, s], inFn); return; }
    if (n.type === 'Identifier') {
      if (parent && ((parent.type === 'MemberExpression' && key === 'property' && !parent.computed) ||
        ((parent.type === 'Property' || parent.type === 'MethodDefinition' || parent.type === 'PropertyDefinition') && key === 'key' && !parent.computed) ||
        (parent.type === 'LabeledStatement' || parent.type === 'BreakStatement' || parent.type === 'ContinueStatement'))) return;
      if (scopes.some(s => s.has(n.name))) return;
      if (guards.has(n.name) && inFn) return;
      const r = refs.get(n.name) || { fn: false, load: false, open: false, gates: new Set(), lines: [] }; if (!(gate && inFn) && r.lines.length < 6) r.lines.push(n.loc.start.line); if (inFn) r.fn = true; else r.load = true; if (gate && inFn) r.gates.add(gate); else r.open = true; refs.set(n.name, r);
      return;
    }
    if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier' && !scopes.some(s => s.has(n.left.name))) assigns.add(n.left.name);
    if (n.type === 'BlockStatement' && parent && !(parent.type && /Function/.test(parent.type))) {
      // block-scoped let/const: approximate by adding to a new scope
      const s = new Set(); for (const st of n.body) { if (st.type === 'VariableDeclaration' && st.kind !== 'var') st.declarations.forEach(d => patNames(d.id, []).forEach(x => s.add(x))); if (st.type === 'ClassDeclaration') s.add(st.id.name); if (st.type === 'FunctionDeclaration') s.add(st.id.name); }
      scopes = [...scopes, s];
    }
    if ((n.type === 'ForStatement' || n.type === 'ForInStatement' || n.type === 'ForOfStatement')) {
      const d = n.init || n.left; if (d && d.type === 'VariableDeclaration' && d.kind !== 'var') { const s = new Set(); d.declarations.forEach(x => patNames(x.id, []).forEach(y => s.add(y))); scopes = [...scopes, s]; }
    }
    for (const k in n) { if (k === 'type' || k === 'start' || k === 'end') continue; const v = n[k];
      if (Array.isArray(v)) v.forEach(c => visit(c, scopes, inFn, n, k)); else if (v && typeof v.type === 'string') visit(v, scopes, inFn, n, k); }
  }
  // top-level block-scoped names inside top-level blocks are local; top-level names are global (not a scope here)
  ast.body.forEach(s => visit(s, [], false, ast, 'body'));
  res[f] = { top: [...top], refs: Object.fromEntries(refs), assigns: [...assigns] };
}
const owner = {};
for (const [f, r] of Object.entries(res)) r.top.forEach(n => (owner[n] = owner[n] || []).push(f));
const out = { owner, files: {}, raw: res };
for (const [f, r] of Object.entries(res)) {
  const ext = {};
  for (const [n, u] of Object.entries(r.refs)) for (const o of owner[n] || []) if (o !== f) (ext[o] = ext[o] || {})[n] = u.load ? 'load' : u.open ? 'fn' : 'gate:' + [...u.gates].join(',');
  const cross = r.assigns.filter(n => owner[n] && !owner[n].includes(f)).map(n => n + ' <- ' + owner[n].join(','));
  out.files[f] = { top: r.top, ext, cross };
}
return out;
}

module.exports = { analyze };
