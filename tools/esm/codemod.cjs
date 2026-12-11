#!/usr/bin/env node
/* tools/esm/codemod.cjs (Phase 2B): the one-time step that turns src/js from classic scripts sharing one scope into
   ES modules. It only does the bookkeeping a person would otherwise do by hand for 2,900 names; the architectural work
   (cycles, owners of state, lifecycles, splits) follows in reviewed commits. Run once, from a tree where
   `python build.py --parts DIR` describes the parts and bundles as they are before the conversion:

     node tools/esm/codemod.cjs DIR          writes src/js/*.js in place and prints a summary

   For each hand-written file F in bundle B:
   - every top-level declaration gets `export` (the test hook in 00c-loader.js and the bundle entries re-export them);
   - a name F uses from another file O becomes an import from O, when O is in the shell, in B, or in a bundle B needs
     (build.py BUNDLES deps, followed through). Generated parts (data) are modules in src/js/gen/ (build.py writes them);
   - a function 00f-late.js gives a stand-in for (lrLate) is imported from 00f-late.js when F's bundle does not have it;
   - any other name from another bundle (inside lrWith(that bundle, ...), after a typeof check, or listed in
     tools/bundle-calls.json) becomes lrMod('<bundle>').name, or lrMaybe('<bundle>').name as the operand of typeof:
     the bundle's module namespace, which the loader keeps once the bundle has arrived;
   - LR_BUNDLES and LR_META come from gen/meta.js. */
'use strict';
const fs = require('fs'), path = require('path');
const acorn = require('acorn');
const ROOT = path.join(__dirname, '..', '..');
const SRC = path.join(ROOT, 'src', 'js');
const DIR = path.resolve(process.argv[2] || '');
if (!process.argv[2] || !fs.existsSync(path.join(DIR, 'bundles.json'))) { console.error('usage: node tools/esm/codemod.cjs DIR  (DIR from python build.py --parts DIR)'); process.exit(2); }
const L = JSON.parse(fs.readFileSync(path.join(DIR, 'bundles.json'), 'utf8'));
const files = L.parts.map(p => p.file);
const bOf = Object.fromEntries(L.parts.map(p => [p.file, p.bundle]));
const idx = Object.fromEntries(files.map((f, i) => [f, i]));
const hand = f => /^[0-9][0-9][a-z0-9]*-[^.]*\.js$/.test(f) && fs.existsSync(path.join(SRC, f));

/* the module a part lives in, relative to src/js: hand-written files keep their name; a generated part
   "<file>.0<kind>_js[.rest]" is gen/<kind>[.rest].js ("+": the AI deck's additions, gen/...ai.js) */
function modPath(part) {
  if (hand(part)) return './' + part;
  let m = part.replace(/\.js$/, '');
  const g = /^[^.]+\.0(\w+?)_js(?:\.(.+))?$/.exec(m);
  if (g) m = g[1] + (g[2] ? '.' + g[2] : '');
  return './gen/' + m.replace(/\+/g, '.ai') + '.js';
}

const { scan, patNames } = require('./scope.cjs');

/* who declares what */
const S = {}, owner = {};
for (const f of files) {
  S[f] = scan(fs.readFileSync(path.join(DIR, f), 'utf8'));
  for (const n of S[f].topSet) { if (owner[n] && owner[n] !== f) throw new Error(`${n} is declared in ${owner[n]} and ${f}`); owner[n] = f; }
}
const closure = b => { const s = new Set([b, 'shell']); const go = x => (L.deps[x] || []).forEach(d => { if (!s.has(d)) { s.add(d); go(d); } }); go(b); return s; };
/* the stand-ins 00f-late.js makes: name -> bundle */
const late = {};
for (const m of fs.readFileSync(path.join(SRC, '00f-late.js'), 'utf8').matchAll(/^lrLate\('([\w-]+)',\s*\[([^\]]*)\]\)/gm))
  for (const n of m[2].match(/'(\w+)'/g) || []) late[n.slice(1, -1)] = m[1];
const META = new Set(['LR_BUNDLES', 'LR_META']);

const report = { files: 0, imports: 0, dynamic: {}, late: 0, exports: 0, problems: [] };
for (const f of files) {
  if (!hand(f) || f === '00f-late.js') continue;
  const text = fs.readFileSync(path.join(SRC, f), 'utf8');
  if (text !== fs.readFileSync(path.join(DIR, f), 'utf8') && !/@SHIMS@/.test(text)) report.problems.push(`${f}: differs from the part in ${DIR}`);
  /* positions come from the source file itself (04-tracer.js's part has the shims text in place of a placeholder) */
  const { top, occ, writes } = text === fs.readFileSync(path.join(DIR, f), 'utf8') ? S[f] : scan(text);
  const b = bOf[f], ok = closure(b);
  const imp = new Map();   // module -> Set(names)
  const add = (mod, n) => { if (!imp.has(mod)) imp.set(mod, new Set()); imp.get(mod).add(n); };
  const edits = [];        // [start, end, text]
  for (const w of writes) if (owner[w] && owner[w] !== f) report.problems.push(`${f}: writes ${w}, declared in ${owner[w]}`);
  for (const o of occ) {
    if (META.has(o.name)) { add('./gen/meta.js', o.name); continue; }
    const of = owner[o.name];
    if (!of || of === f) continue;
    const ob = bOf[of];
    if (ok.has(ob)) { add(modPath(of), o.name); continue; }
    if (late[o.name] === ob && !o.typeofArg) {
      if (!o.inFn) report.problems.push(`${f}:${o.line}: uses the stand-in ${o.name} at load`);
      add('./00f-late.js', o.name); report.late++; continue;
    }
    if (!o.inFn) report.problems.push(`${f}:${o.line}: uses ${o.name} of the ${ob} bundle at load`);
    const fn = o.typeofArg ? 'lrMaybe' : 'lrMod';
    add('./00c-loader.js', fn);
    const expr = `${fn}('${ob}').${o.name}`;
    edits.push([o.start, o.end, o.shorthand ? `${o.name}: ${expr}` : expr]);
    (report.dynamic[`${b} -> ${ob}`] = report.dynamic[`${b} -> ${ob}`] || new Set()).add(o.name);
  }
  for (const t of top) { edits.push([t.node.start, t.node.start, 'export ']); report.exports += t.names.length; }
  /* SHIMS (04-tracer.js): the Python shim files, from gen/shims.js instead of a text placeholder */
  let header = '';
  const mods = [...imp.keys()].filter(m => m !== './' + f).sort((x, y) => order(x) - order(y));
  for (const m of mods) { header += `import { ${[...imp.get(m)].sort().join(', ')} } from '${m}';\n`; report.imports += imp.get(m).size; }
  let out = text;
  for (const [s, e, t] of edits.sort((x, y) => y[0] - x[0] || y[1] - x[1])) out = out.slice(0, s) + t + out.slice(e);
  /* the header goes after the file's leading comment */
  const lead = /^(\s*\/\*[\s\S]*?\*\/[^\n]*\n|\s*\/\/[^\n]*\n)*/.exec(out)[0];
  out = lead + header + out.slice(lead.length);
  fs.writeFileSync(path.join(process.env.ESM_OUT || SRC, f), out);
  report.files++;
}
function order(m) {
  if (m === './gen/meta.js') return -1;
  const p = files.find(x => modPath(x) === m);
  return p == null ? 1e9 : idx[p];
}
console.log(`codemod: ${report.files} files, ${report.exports} exported names, ${report.imports} imported names, ${report.late} uses of stand-ins`);
for (const [k, v] of Object.entries(report.dynamic)) console.log(`  dynamic ${k}: ${[...v].join(' ')}`);
if (report.problems.length) { console.log(`${report.problems.length} problem(s):\n  ` + report.problems.join('\n  ')); process.exitCode = 1; }
