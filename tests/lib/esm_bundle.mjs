/* tests/lib/esm_bundle.mjs: tests/lib/esm.cjs's call into esbuild (a plugin needs the async API, so this runs as its own
   process). Job on stdin: {entries: [file in src/js], keep: regexp source}. Prints one script (IIFE) that leaves the
   entries' exports in globalThis.__LR. A src/js module whose name does not match `keep` is replaced by one that reads
   each of its exports from globalThis (the test's context), as when the tests concatenated only the files they test. */
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import * as acorn from 'acorn';
const job = JSON.parse(fs.readFileSync(0, 'utf8'));
const JS = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', 'src', 'js');
const keep = new RegExp(job.keep);
const names = p => acorn.parse(fs.readFileSync(p, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' }).body
  .filter(s => s.type === 'ExportNamedDeclaration' && s.declaration)
  .flatMap(s => s.declaration.declarations ? s.declaration.declarations.flatMap(d => d.id.type === 'Identifier' ? [d.id.name] : []) : [s.declaration.id.name]);
const stub = { name: 'stub', setup(b) {
  b.onLoad({ filter: /\.js$/ }, a => {
    if (path.dirname(a.path) !== JS || keep.test(path.basename(a.path))) return undefined;
    /* the loader's data helpers stay real, so a lesson's text split into per-lesson bundles (build.py heavy_split) joins up again */
    const own = path.basename(a.path) === '00c-loader.js' ? LOADER : {};
    return { contents: names(a.path).map(n => own[n] ? own[n] : `export const ${n} = globalThis.${n};`).join('\n'), loader: 'js' };
  });
} };
const LOADER = {
  lrLight: 'export function lrLight(T, ids, keys, b){ ids.forEach(id => T[id] && Object.defineProperty(T[id], "_b", {value: b, configurable: true})); }',
  lrHeavy: 'export function lrHeavy(T, H){ Object.entries(H).forEach(([id, f]) => Object.assign(T[id], f)); }',
  lrPrem: 'export function lrPrem(list, H){ list.forEach(r => { if (H[r.id]) { Object.assign(r, H[r.id]); delete r.prem; delete r.pb; } }); return true; }' };
/* Generated data split into a light module and per-lesson heavy ones (gen/X.js + gen/X.heavy.N.js): the tests read whole
   lessons, so every heavy part of each data module the entries reach is imported first (a heavy part imports its light module). The same for a list's
   premium fields (gen/X_PREM.js, build.py prem_split). */
const build = pre => esbuild.build({ stdin: { contents: [...pre.map(f => `import ${JSON.stringify(f)};`), ...job.entries.map(f => `export * from ${JSON.stringify('./' + f)};`)].join('\n'), resolveDir: JS, sourcefile: 'test-entry.js' },
  bundle: true, write: false, metafile: true, format: 'iife', globalName: '__LR', platform: 'neutral', target: 'esnext', charset: 'utf8', logLevel: 'silent', plugins: [stub] });
let r = await build([]);
const GEN = path.join(JS, 'gen'), genFiles = fs.existsSync(GEN) ? fs.readdirSync(GEN) : [];
const heavy = Object.keys(r.metafile.inputs).map(i => path.resolve(i)).filter(p => path.dirname(p) === GEN)
  .flatMap(p => { const base = path.basename(p, '.js'); return genFiles.filter(f => (f.startsWith(base + '.heavy.') && /\.heavy\.\d+\.js$/.test(f))
    || (/_PREM\.js$/.test(f) && fs.readFileSync(path.join(GEN, f), 'utf8').slice(0, 2000).includes(`'./${base}.js'`))).map(f => './gen/' + f); });
if (heavy.length) r = await build(heavy);
process.stdout.write(r.outputFiles[0].text);
