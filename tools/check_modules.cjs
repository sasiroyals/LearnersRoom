#!/usr/bin/env node
/* tools/check_modules.cjs: rules that keep src/js splittable into bundles (Phase 2, B3). Exit 1 with a list on failure.
     1. No file assigns to a top-level function that another file declares (use lrOn/lrEmit in 00-core.js instead).
        Wrapping another file's function hid the call order and broke once files no longer share one scope.
     2. No top-level name is declared in two files. In one shared scope the later function silently replaced the earlier
        one (setView in 02-alias-lesson.js and 07-practice.js, ivLeft in 22-drills.js and 29-i150.js both did).
     3. With --bundles DIR (DIR from `python build.py --parts DIR`): a bundle only uses names that the shell, the bundle
        itself or a bundle it needs (bundles.json deps, followed through) declares. A name from another bundle that is
        used inside lrWith('<that bundle>', ...) is fine (the call fetches it first); any other such use is listed, with
        the reason it is safe, in tools/bundle-calls.json. Names the shell passes to lrLate('<bundle>', [...]) (00f-late.js)
        may be called from any bundle; each must be a function that bundle declares.
   Usage: node tools/check_modules.cjs [src/js]   |   node tools/check_modules.cjs --bundles DIR */
'use strict';
(function main(){
const fs = require('fs'), path = require('path');
const acorn = require('acorn'), walk = require('acorn-walk');

if (process.argv[2] === '--bundles') { bundles(path.resolve(process.argv[3])); return; }
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..', 'src', 'js'));
const files = fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort();
const top = {};      // name -> [{file, kind}]
const asts = {};
const bad = [];
for (const f of files) {
  const src = fs.readFileSync(path.join(dir, f), 'utf8');
  let ast;
  try { ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', locations: true }); }
  catch (e) { bad.push(`${f}: does not parse: ${e.message}`); continue; }
  asts[f] = ast;
  const add = (name, kind) => (top[name] = top[name] || []).push({ file: f, kind });
  for (const n of ast.body) {
    if (n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') add(n.id.name, n.type === 'ClassDeclaration' ? 'class' : 'function');
    else if (n.type === 'VariableDeclaration') for (const d of n.declarations) for (const id of names(d.id)) add(id, n.kind);
  }
}
function names(p) {
  if (!p) return [];
  if (p.type === 'Identifier') return [p.name];
  if (p.type === 'ObjectPattern') return p.properties.flatMap(x => names(x.type === 'RestElement' ? x.argument : x.value));
  if (p.type === 'ArrayPattern') return p.elements.flatMap(names);
  if (p.type === 'AssignmentPattern') return names(p.left);
  if (p.type === 'RestElement') return names(p.argument);
  return [];
}
/* does an enclosing function or block (not the file's top level) declare this name? */
function shadowed(name, ancestors) {
  for (let i = ancestors.length - 2; i >= 1; i--) {
    const a = ancestors[i];
    if (/Function/.test(a.type)) {
      if (a.params.some(p => names(p).includes(name))) return true;
      if (a.id && a.id.name === name && a.type !== 'FunctionDeclaration') return true;
    }
    if (a.type === 'CatchClause' && names(a.param).includes(name)) return true;
    const body = a.type === 'BlockStatement' || a.type === 'StaticBlock' ? a.body : /^For/.test(a.type) && a.init ? [a.init] : /^For(In|Of)/.test(a.type) ? [a.left] : null;
    if (body) for (const s of body) {
      if (s.type === 'VariableDeclaration' && s.declarations.some(d => names(d.id).includes(name))) return true;
      if ((s.type === 'FunctionDeclaration' || s.type === 'ClassDeclaration') && s.id.name === name) return true;
    }
    /* var anywhere inside a function body hoists to it */
    if (/Function/.test(a.type) && a.body.type === 'BlockStatement') {
      let found = false;
      walk.simple(a.body, { VariableDeclaration(v) { if (v.kind === 'var' && v.declarations.some(d => names(d.id).includes(name))) found = true; } });
      if (found) return true;
    }
  }
  return false;
}
for (const f of Object.keys(asts)) {
  walk.ancestor(asts[f], {
    AssignmentExpression(n, _s, anc) {
      if (n.left.type !== 'Identifier') return;
      const d = top[n.left.name];
      if (!d || !d.some(x => x.kind === 'function') || d.some(x => x.file === f)) return;
      if (shadowed(n.left.name, anc)) return;
      bad.push(`${f}:${n.loc.start.line}: assigns to ${n.left.name}(), declared in ${d.map(x => x.file).join(', ')}; listen with lrOn() instead`);
    },
  });
}
for (const [name, d] of Object.entries(top)) {
  const fs_ = [...new Set(d.map(x => x.file))];
  if (fs_.length > 1) bad.push(`${name} is declared at the top level of ${fs_.join(' and ')}; one name, one file`);
}
if (bad.length) { console.log(`check_modules: ${bad.length} problem(s)\n  ` + bad.join('\n  ')); process.exit(1); }
console.log(`check_modules: ok (${files.length} files, ${Object.keys(top).length} top-level names, no cross-file reassignment, no duplicates)`);

function bundles(dir) {
  const L = JSON.parse(fs.readFileSync(path.join(dir, 'bundles.json'), 'utf8'));
  const allow = JSON.parse(fs.readFileSync(path.join(__dirname, 'bundle-calls.json'), 'utf8'));
  const { analyze } = require('./bundle_refs.cjs');
  const A = analyze(dir, L.parts.map(p => p.file));
  const bOf = Object.fromEntries(L.parts.map(p => [p.file, p.bundle]));
  const closure = b => { const seen = new Set([b, 'shell']); const go = x => (L.deps[x] || []).forEach(d => { if (!seen.has(d)) { seen.add(d); go(d); } }); go(b); return seen; };
  const out = {}, used = new Set(), late = {}, bad0 = [];
  for (const p of L.parts) if (p.bundle === 'shell') {
    const src = fs.readFileSync(path.join(dir, p.file), 'utf8');
    for (const m of src.matchAll(/^lrLate\('(\w+)',\s*\[([^\]]*)\]\)/gm)) for (const n of m[2].match(/'(\w+)'/g) || []) late[n.slice(1, -1)] = m[1];
  }
  for (const [n, b] of Object.entries(late)) {
    const f = (A.owner[n] || []).find(f => bOf[f] === b);
    const isFn = f && new RegExp('^(async )?function ' + n + '\\b', 'm').test(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (!isFn) bad0.push(`lrLate('${b}', ...): ${n} is not a function declared in the ${b} bundle`);
  }
  for (const [f, x] of Object.entries(A.files)) {
    const b = bOf[f], ok = closure(b);
    for (const [o, names] of Object.entries(x.ext)) {
      const t = bOf[o]; if (ok.has(t)) continue;
      for (const [n, kind] of Object.entries(names)) {
        if (kind.startsWith('gate:') && kind.slice(5).split(',').every(g => g.split('+').some(x => closure(x).has(t)))) continue;   // only inside lrWith(g, ...) that fetches it
        if (kind !== 'load' && late[n] === t) continue;                                                      // a stand-in fetches it (00f-late.js)
        const why = kind !== 'load' && allow[b] && allow[b][n];
        if (why) { used.add(b + ':' + n); continue; }
        const k = `${b} -> ${t}`; (out[k] = out[k] || { load: new Set(), fn: new Set(), files: new Set() })[kind === 'load' ? 'load' : 'fn'].add(n); out[k].files.add(f);
      }
    }
  }
  const stale = Object.entries(allow).filter(([, m]) => m && typeof m === 'object').flatMap(([b, m]) => Object.keys(m).filter(n => !n.startsWith('_') && !used.has(b + ':' + n)).map(n => `${b}:${n}`));
  const bad = bad0.concat(Object.entries(out).map(([k, v]) => `${k}: ${v.load.size ? 'at load ' + [...v.load].join(' ') + '; ' : ''}${v.fn.size ? 'in functions ' + [...v.fn].join(' ') : ''} (${[...v.files].join(', ')})`));
  if (stale.length) bad.push('tools/bundle-calls.json lists names no longer used across bundles: ' + stale.join(' '));
  if (bad.length) { console.log(`check_modules --bundles: ${bad.length} problem(s)\n  ` + bad.join('\n  ')); process.exit(1); }
  console.log(`check_modules --bundles: ok (${Object.keys(L.deps).length} bundles, ${L.parts.length} parts; ${used.size} reviewed calls into bundles fetched first)`);
}
})();
