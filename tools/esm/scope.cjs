/* tools/esm/scope.cjs: the free identifiers of a script or module (scope-aware for functions, blocks, loops, catch
   clauses and classes): tools/esm/codemod.cjs and reimport.cjs. */
'use strict';
const acorn = require('acorn');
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

/* every free identifier of a file, with where it is: {name, start, end, inFn, typeofArg, shorthand} */
function scan(src, sourceType = 'script') {
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType, locations: true });
  const top = [], imported = new Set();
  for (const s0 of ast.body) {
    const s = s0.type === 'ExportNamedDeclaration' && s0.declaration ? s0.declaration : s0;
    if (s.type === 'ImportDeclaration') { s.specifiers.forEach(sp => imported.add(sp.local.name)); continue; }
    if (s.type === 'FunctionDeclaration' || s.type === 'ClassDeclaration') top.push({ names: [s.id.name], node: s });
    else if (s.type === 'VariableDeclaration') top.push({ names: s.declarations.flatMap(d => patNames(d.id, [])), node: s });
  }
  const topSet = new Set(top.flatMap(t => t.names));
  const occ = [], writes = [];
  function visit(n, scopes, inFn, parent, key) {
    if (!n || typeof n.type !== 'string') return;
    const isFn = n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression';
    if (isFn) {
      const s = new Set(); n.params.forEach(p => patNames(p, []).forEach(x => s.add(x)));
      if (n.type === 'FunctionExpression' && n.id) s.add(n.id.name);
      s.add('arguments'); declsIn(n.body, s);
      n.params.forEach(p => visit(p, [...scopes, s], true, n, 'params'));
      visit(n.body, [...scopes, s], true, n, 'body');
      return;
    }
    if (n.type === 'ClassExpression' || n.type === 'ClassDeclaration') {
      if (n.superClass) visit(n.superClass, scopes, inFn, n, 'superClass');
      visit(n.body, scopes, true, n, 'body'); return;
    }
    if (n.type === 'CatchClause') { const s = new Set(n.param ? patNames(n.param, []) : []); declsIn(n.body, s); visit(n.body, [...scopes, s], inFn, n, 'body'); return; }
    if (n.type === 'Identifier') {
      if (parent && ((parent.type === 'MemberExpression' && key === 'property' && !parent.computed) ||
        ((parent.type === 'Property' || parent.type === 'MethodDefinition' || parent.type === 'PropertyDefinition') && key === 'key' && !parent.computed && !(parent.shorthand && parent.type === 'Property' && parent.value === n)) ||
        parent.type === 'LabeledStatement' || parent.type === 'BreakStatement' || parent.type === 'ContinueStatement' || parent.type === 'ExportSpecifier')) return;
      if (scopes.some(s => s.has(n.name))) return;
      occ.push({ name: n.name, start: n.start, end: n.end, line: n.loc.start.line, inFn,
        typeofArg: parent && parent.type === 'UnaryExpression' && parent.operator === 'typeof',
        shorthand: parent && parent.type === 'Property' && parent.shorthand });
      return;
    }
    if (n.type === 'ImportDeclaration' || n.type === 'ExportAllDeclaration' || (n.type === 'ExportNamedDeclaration' && n.source)) return;
    if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier' && !scopes.some(s => s.has(n.left.name))) writes.push(n.left.name);
    if (n.type === 'UpdateExpression' && n.argument.type === 'Identifier' && !scopes.some(s => s.has(n.argument.name))) writes.push(n.argument.name);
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
    if (n.type === 'Property' && n.shorthand && n.key === n.value) { visit(n.value, scopes, inFn, n, 'value'); return; }
    for (const k in n) { if (k === 'type' || k === 'start' || k === 'end' || k === 'loc') continue; const v = n[k];
      if (Array.isArray(v)) v.forEach(c => visit(c, scopes, inFn, n, k)); else if (v && typeof v.type === 'string') visit(v, scopes, inFn, n, k); }
  }
  ast.body.forEach(s => visit(s, [], false, ast, 'body'));
  return { ast, top, topSet, imported, occ, writes };
}

module.exports = { scan, patNames };
