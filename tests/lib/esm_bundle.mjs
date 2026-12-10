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
    return { contents: names(a.path).map(n => `export const ${n} = globalThis.${n};`).join('\n'), loader: 'js' };
  });
} };
const r = await esbuild.build({ stdin: { contents: job.entries.map(f => `export * from ${JSON.stringify('./' + f)};`).join('\n'), resolveDir: JS, sourcefile: 'test-entry.js' },
  bundle: true, write: false, format: 'iife', globalName: '__LR', platform: 'neutral', target: 'esnext', charset: 'utf8', logLevel: 'silent', plugins: [stub] });
process.stdout.write(r.outputFiles[0].text);
