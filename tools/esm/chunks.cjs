#!/usr/bin/env node
/* tools/esm/chunks.cjs: what esbuild put in each shared chunk and which bundles load it (src/js/gen/metafile.json,
   written by python build.py). A shared chunk should hold code those bundles really share; --max KB fails the run
   when a shared chunk is bigger (Phase 2B: no oversized shared chunk). */
'use strict';
const fs = require('fs'), path = require('path');
const M = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'js', 'gen', 'metafile.json'), 'utf8'));
const max = process.argv.includes('--max') ? +process.argv[process.argv.indexOf('--max') + 1] : Infinity;
const out = M.outputs, users = {};
const entries = Object.entries(out).filter(([, o]) => o.entryPoint);
for (const [p, o] of entries) {
  const b = /entry\.(.+)\.js$/.exec(o.entryPoint)[1], seen = new Set(), todo = [p];
  while (todo.length) { const x = todo.pop(); if (seen.has(x)) continue; seen.add(x); (users[x] = users[x] || []).push(b); out[x].imports.filter(i => i.kind === 'import-statement' && !i.external).forEach(i => todo.push(i.path)); }
}
let bad = 0;
for (const [p, o] of Object.entries(out).filter(([p, o]) => !o.entryPoint && p.endsWith('.js')).sort((a, b) => b[1].bytes - a[1].bytes)) {
  const kb = Math.round(o.bytes / 1024), ins = Object.entries(o.inputs).sort((a, b) => b[1].bytesInOutput - a[1].bytesInOutput);
  const u = users[p] || [];
  console.log(`${path.basename(p)} ${kb} KB, used by ${u.length}: ${u.slice(0, 12).join(' ')}${u.length > 12 ? ' ...' : ''}`);
  console.log('   ' + ins.slice(0, 8).map(([f, i]) => `${f.replace('src/js/', '')} ${Math.round(i.bytesInOutput / 1024)}K`).join(', ') + (ins.length > 8 ? ` (+${ins.length - 8} files)` : ''));
  if (kb > max) { bad++; console.log(`   OVER ${max} KB`); }
}
if (bad) process.exit(1);
