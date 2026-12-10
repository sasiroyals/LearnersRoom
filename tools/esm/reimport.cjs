#!/usr/bin/env node
/* tools/esm/reimport.cjs (Phase 2B): after a name moves to another module, point the imports at the module that now
   declares it, and import names a file uses but no longer finds. Run `python build.py` first (gen/ modules).
     node tools/esm/reimport.cjs [file ...]      (default: every file in src/js)
   It never adds an import across bundles: tools/esm/check_esm.cjs reports one that would be needed. Aliased imports
   (import { A as B }) and 00f-late.js stand-ins are left as they are. */
'use strict';
const fs = require('fs'), path = require('path');
const acorn = require('acorn');
const { scan } = require('./scope.cjs');
const SRC = path.join(__dirname, '..', '..', 'src', 'js');
const files = fs.readdirSync(SRC).filter(f => f.endsWith('.js')).sort();
const gen = fs.readdirSync(path.join(SRC, 'gen')).filter(f => f.endsWith('.js') && !f.startsWith('entry.')).map(f => 'gen/' + f);
const owner = {};
for (const f of [...files, ...gen]) {
  const ast = acorn.parse(fs.readFileSync(path.join(SRC, f), 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' });
  for (const s of ast.body) if (s.type === 'ExportNamedDeclaration' && s.declaration) {
    const d = s.declaration;
    const names = d.declarations ? d.declarations.flatMap(x => pat(x.id)) : [d.id.name];
    if (f !== '00f-late.js') names.forEach(n => { owner[n] = f; });
  }
}
function pat(p) {
  if (!p) return [];
  if (p.type === 'Identifier') return [p.name];
  if (p.type === 'ObjectPattern') return p.properties.flatMap(q => pat(q.type === 'RestElement' ? q.argument : q.value));
  if (p.type === 'ArrayPattern') return p.elements.flatMap(pat);
  if (p.type === 'AssignmentPattern') return pat(p.left);
  if (p.type === 'RestElement') return pat(p.argument);
  return [];
}
const only = process.argv.slice(2).map(f => path.basename(f));
let changed = 0;
for (const f of only.length ? only : files) {
  const file = path.join(SRC, f), src = fs.readFileSync(file, 'utf8');
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module' });
  const imps = ast.body.filter(s => s.type === 'ImportDeclaration');
  const keep = new Map(), order = [];
  const add = (mod, text) => { if (!keep.has(mod)) { keep.set(mod, new Set()); order.push(mod); } keep.get(mod).add(text); };
  for (const s of imps) {
    const mod = s.source.value;
    if (!s.specifiers.length) { add(mod, null); continue; }
    for (const sp of s.specifiers) {
      if (sp.type !== 'ImportSpecifier' || sp.imported.name !== sp.local.name || mod === './00f-late.js') { add(mod, src.slice(sp.start, sp.end)); continue; }
      const o = owner[sp.local.name];
      add(o && o !== f ? './' + o : mod, sp.local.name);
    }
  }
  /* names the file uses that nothing declares or imports here any more: import them from their owner */
  const S = scan(src, 'module');
  for (const o of S.occ) if (!S.topSet.has(o.name) && !S.imported.has(o.name) && owner[o.name] && owner[o.name] !== f) add('./' + owner[o.name], o.name);
  const header = order.map(m => { const s = [...keep.get(m)]; return s[0] === null && s.length === 1 ? `import '${m}';` : `import { ${s.filter(Boolean).sort().join(', ')} } from '${m}';`; });
  if (!order.length) continue;
  if (!imps.length) {   /* a file that imported nothing: the header goes after its leading comment */
    const lead = /^(\s*\/\*[\s\S]*?\*\/[^\n]*\n|\s*\/\/[^\n]*\n)*/.exec(src)[0];
    fs.writeFileSync(file, lead + header.sort((a, b) => rank(a) - rank(b)).join('\n') + '\n' + src.slice(lead.length)); changed++; continue;
  }
  const first = imps[0].start, last = imps[imps.length - 1].end;
  /* the import lines are one block; anything between them (a comment) is kept after it */
  const between = src.slice(first, last).split('\n').filter(l => !/^import /.test(l.trim()) && l.trim()).join('\n');
  const sorted = header.sort((a, b) => rank(a) - rank(b));
  const out = src.slice(0, first) + sorted.join('\n') + (between ? '\n' + between : '') + src.slice(last);
  if (out !== src) { fs.writeFileSync(file, out); changed++; }
}
function rank(line) {
  const m = /from '\.\/(.+)'|import '\.\/(.+)'/.exec(line); const f = m && (m[1] || m[2]);
  if (!f) return -1;
  if (f === 'gen/meta.js') return -1;
  const i = files.indexOf(f);
  return i >= 0 ? i : files.length + 1;
}
console.log(`reimport: ${changed} file(s) changed`);
