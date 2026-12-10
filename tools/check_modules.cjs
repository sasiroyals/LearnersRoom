#!/usr/bin/env node
/* tools/check_modules.cjs: the rules src/js keeps as ES modules split into bundles (Phase 2 B3, ES modules since Phase 2B).
   Exit 1 with a list on failure. Run `python build.py` first: rules 3-6 read src/js/gen/ (bundle entries, bundles.json).
     1. No top-level name is declared in two files (00f-late.js stand-ins excepted: each stands in for the function of
        the same name in a track bundle). One name, one file: tests and the test hook find a function by its name.
     2. No file assigns to a binding it imports (an ES import is read-only; the owner offers a setter instead).
     3. A module imports only modules of the shell, of its own bundle, or of a bundle its bundle needs (build.py
        BUNDLES deps, followed through). Anything else would pull that bundle's code in with it.
     4. lrMod('<bundle>').name (00c-loader.js: a bundle the code does not import) only where that bundle has been
        fetched: inside lrWith('<bundle>', ...), after a check that it is there (typeof lrMaybe('<bundle>').name,
        lrHas('<bundle>')), or listed with the reason it is safe in tools/bundle-calls.json. Never at load time.
     5. Only the loader (00c-loader.js) calls import(): a bundle's files are checked before they run, by the loader.
     6. tools/esm/check_esm.cjs: load order (no value read before its module has run), lrMod names exist, stand-ins.
   Usage: node tools/check_modules.cjs [src/js] */
'use strict';
(function main(){
const fs = require('fs'), path = require('path');
const acorn = require('acorn');
const { scan, patNames } = require('./esm/scope.cjs');
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..', 'src', 'js'));
const files = fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort();
const top = {}, S = {}, bad = [];
for (const f of files) {
  try { S[f] = scan(fs.readFileSync(path.join(dir, f), 'utf8'), 'module'); }
  catch (e) { bad.push(`${f}: does not parse: ${e.message}`); continue; }
  for (const t of S[f].top) for (const n of t.names) (top[n] = top[n] || []).push(f);
}
/* 1 */
for (const [name, fs_] of Object.entries(top)) {
  const own = fs_.filter(f => f !== '00f-late.js');
  if (own.length > 1) bad.push(`${name} is declared at the top level of ${own.join(' and ')}; one name, one file`);
}
/* 2 */
for (const f of Object.keys(S)) for (const w of S[f].writes) if (S[f].imported.has(w) && !S[f].topSet.has(w)) bad.push(`${f}: assigns to ${w}, which it imports; the module that owns it should offer a setter`);
const GENDIR = path.join(dir, 'gen');
if (fs.existsSync(GENDIR)) for (const g of fs.readdirSync(GENDIR).filter(x => x.endsWith('.js') && !x.startsWith('entry.')))
  for (const m of fs.readFileSync(path.join(GENDIR, g), 'utf8').matchAll(/^export const (\w+)/gm)) (top[m[1]] = top[m[1]] || []).push('gen/' + g);
/* 2b: a name another file declares is imported, never reached as a global (esbuild would leave it a global lookup) */
for (const f of Object.keys(S)) {
  const miss = new Set(S[f].occ.filter(o => !S[f].topSet.has(o.name) && !S[f].imported.has(o.name) && top[o.name] && !top[o.name].includes(f)).map(o => o.name));
  if (miss.size) bad.push(`${f}: uses ${[...miss].join(', ')} without importing it (node tools/esm/reimport.cjs ${f})`);
}
/* 3-5 need the bundles */
const BJ = path.join(dir, 'gen', 'bundles.json');
if (fs.existsSync(BJ)) {
  const B = JSON.parse(fs.readFileSync(BJ, 'utf8'));
  const allow = JSON.parse(fs.readFileSync(path.join(__dirname, 'bundle-calls.json'), 'utf8'));
  const closure = b => { const s = new Set([b, 'shell']); const go = x => (B.deps[x] || []).forEach(d => { if (!s.has(d)) { s.add(d); go(d); } }); go(b); return s; };
  const used = new Set();
  for (const f of [...files, ...fs.readdirSync(path.join(dir, 'gen')).filter(x => x.endsWith('.js') && !x.startsWith('entry.')).map(x => 'gen/' + x)]) {
    const b = B.modules[f];
    if (!b) { bad.push(`${f}: in no bundle (build.py BUNDLES)`); continue; }
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', locations: true });
    const ok = closure(b);
    for (const s of ast.body) if (s.type === 'ImportDeclaration' || (s.type === 'ExportNamedDeclaration' && s.source) || s.type === 'ExportAllDeclaration') {
      const t = path.relative(dir, path.resolve(path.dirname(path.join(dir, f)), s.source.value));
      const tb = B.modules[t];
      if (!tb) bad.push(`${f}:${s.loc.start.line}: imports ${s.source.value}, which is in no bundle`);
      else if (!ok.has(tb)) bad.push(`${f}:${s.loc.start.line}: the ${b} bundle imports ${t} of the ${tb} bundle, which it does not need (use lrMod('${tb}') behind lrWith, or add the dependency in build.py BUNDLES)`);
    }
    if (f === '00c-loader.js') continue;
    walk(ast, null, (n, anc, gates) => {
      if (n.type === 'ImportExpression') bad.push(`${f}:${n.loc.start.line}: import() outside the loader (00c-loader.js checks every file before it runs)`);
      if (n.type === 'MemberExpression' && !n.computed && n.object.type === 'CallExpression' && n.object.callee.type === 'Identifier' && n.object.callee.name === 'lrMod') {
        const a = n.object.arguments[0], tb = a && a.value, name = n.property.name;
        const inFn = anc.some(x => /Function/.test(x.type));
        if (!inFn) { bad.push(`${f}:${n.loc.start.line}: lrMod('${tb}').${name} at load time`); return; }
        if (gates.has(tb)) return;
        const why = allow[b] && allow[b][name];
        if (why) { used.add(b + ':' + name); return; }
        bad.push(`${f}:${n.loc.start.line}: lrMod('${tb}').${name}: not inside lrWith('${tb}', ...) or a check that ${tb} is there, and not listed in tools/bundle-calls.json under "${b}"`);
      }
    });
  }
  const stale = Object.entries(allow).filter(([, m]) => m && typeof m === 'object').flatMap(([b, m]) => Object.keys(m).filter(n => !n.startsWith('_') && !used.has(b + ':' + n)).map(n => `${b}:${n}`));
  if (stale.length) bad.push('tools/bundle-calls.json lists names no longer used across bundles: ' + stale.join(' '));
} else bad.push(`${BJ} is missing: run python build.py first`);

/* walk with the bundles proven present on the way down: lrWith('b' | [..], go), typeof lrMaybe('b').x checks, lrHas('b') */
function walk(node, parent, visit) {
  const lit = a => a && a.type === 'Literal' && typeof a.value === 'string';
  function proves(t, out) {
    if (!t) return out;
    if (t.type === 'LogicalExpression' && t.operator === '&&') { proves(t.left, out); proves(t.right, out); return out; }
    if (t.type === 'CallExpression' && t.callee.type === 'Identifier' && t.callee.name === 'lrHas' && lit(t.arguments[0])) out.add(t.arguments[0].value);
    if (t.type === 'BinaryExpression' && /^[!=]==?$/.test(t.operator)) {
      const [u, l] = t.left.type === 'UnaryExpression' ? [t.left, t.right] : [t.right, t.left];
      if (u.type === 'UnaryExpression' && u.operator === 'typeof' && u.argument.type === 'MemberExpression' && u.argument.object.type === 'CallExpression'
        && /^lr(Maybe|Mod)$/.test(u.argument.object.callee.name || '') && lit(u.argument.object.arguments[0]) && l.type === 'Literal') {
        const pos = t.operator[0] === '=';
        if ((pos && l.value === 'function') || (!pos && l.value === 'undefined')) out.add(u.argument.object.arguments[0].value);
      }
    }
    return out;
  }
  (function go(n, anc, gates) {
    if (!n || typeof n.type !== 'string') return;
    visit(n, anc, gates);
    const A = [...anc, n];
    const kids = (keys, g) => keys.forEach(k => { const v = n[k]; if (Array.isArray(v)) v.forEach(c => go(c, A, g)); else if (v && typeof v.type === 'string') go(v, A, g); });
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'lrWith' && n.arguments[0]) {
      const a0 = n.arguments[0], named = lit(a0) ? [a0.value] : a0.type === 'ArrayExpression' ? a0.elements.filter(lit).map(e => e.value) : [];
      go(n.callee, A, gates); go(a0, A, gates);
      const g = new Set([...gates, ...named]);
      n.arguments.slice(1).forEach(x => go(x, A, g));
      return;
    }
    if (n.type === 'LogicalExpression' && n.operator === '&&') { go(n.left, A, gates); go(n.right, A, new Set([...gates, ...proves(n.left, new Set())])); return; }
    if (n.type === 'IfStatement' || n.type === 'ConditionalExpression') {
      go(n.test, A, gates); go(n.consequent, A, new Set([...gates, ...proves(n.test, new Set())])); go(n.alternate, A, gates); return;
    }
    kids(Object.keys(n).filter(k => k !== 'type' && k !== 'loc' && k !== 'start' && k !== 'end'), gates);
  })(node, [], new Set());
}

if (bad.length) { console.log(`check_modules: ${bad.length} problem(s)\n  ` + bad.join('\n  ')); process.exit(1); }
console.log(`check_modules: ok (${files.length} files, ${Object.keys(top).length} top-level names, one name one file, imports stay in their bundles, lrMod only where fetched)`);
const r = require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'esm', 'check_esm.cjs')], { stdio: 'inherit' });
process.exit(r.status);
})();
