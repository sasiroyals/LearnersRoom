#!/usr/bin/env node
/* tools/esm/bundle.mjs (Phase 2B): build.py's call into esbuild (pinned in package.json). It reads a JSON job on stdin
   and writes the result as JSON on stdout; build.py names, hashes and checks the files.
     {"root": repo, "mode": "split", "shell": "src/js/gen/entry.shell.js", "shellFiles": [...], "tracks": {name: entry}}
       shell: one ES module, no splitting (the page loads it with <script type=module integrity>)
       tracks: one build with code splitting; an import of any shell file stays an import of "lr-shell", which the
       loader (00c-loader.js) points at the shell already on the page, so the shell runs once
     {"root": repo, "mode": "single", "entry": "src/js/gen/entry.single.js"}
       one classic script (IIFE) with everything, for build.py --single
   Output: {"shell": text, "files": {"<name>.<hash>.js" | "c.<hash>.js": text}, "meta": esbuild metafile} or {"single": text}.
   No minifying (the page's code stays readable; the server compresses), comments esbuild keeps are legal ones only.
   Warnings fail the build: "import X will always be undefined" means a name no module exports. */
import * as esbuild from 'esbuild';
import path from 'node:path';
import fs from 'node:fs';

const job = JSON.parse(fs.readFileSync(0, 'utf8'));
const root = path.resolve(job.root);
const common = {
  absWorkingDir: root, bundle: true, write: false, platform: 'browser', target: 'esnext', charset: 'utf8',
  legalComments: 'inline', logLevel: 'silent', metafile: true, sourcemap: false, treeShaking: true,
};
function fail(r) {
  const msgs = [...(r.errors || []), ...(r.warnings || [])];
  if (!msgs.length) return;
  const text = esbuild.formatMessagesSync(msgs, { kind: 'error', color: false }).join('\n');
  process.stderr.write(text);
  process.exit(1);
}
async function run(opts) {
  try { const r = await esbuild.build({ ...common, ...opts }); fail(r); return r; }
  catch (e) { fail(e); throw e; }
}

if (job.mode === 'single') {
  const r = await run({ entryPoints: [job.entry], format: 'iife', outfile: 'single.js' });
  process.stdout.write(JSON.stringify({ single: r.outputFiles[0].text }));
} else {
  const shellFiles = new Set(job.shellFiles.map(f => path.resolve(root, f)));
  const shell = await run({ entryPoints: [job.shell], format: 'esm', outfile: 'b/shell.js' });
  const external = {
    name: 'lr-shell',
    setup(b) {
      b.onResolve({ filter: /^\./ }, a => {
        const p = path.resolve(a.resolveDir, a.path);
        return shellFiles.has(p) ? { path: 'lr-shell', external: true } : undefined;
      });
    },
  };
  const tracks = await run({
    entryPoints: Object.entries(job.tracks).map(([out, input]) => ({ in: input, out })),
    format: 'esm', splitting: true, outdir: 'b', entryNames: '[name].[hash]', chunkNames: 'c.[hash]', plugins: [external],
  });
  const files = {};
  for (const f of tracks.outputFiles) files[path.relative(path.join(root, 'b'), f.path)] = f.text;
  process.stdout.write(JSON.stringify({ shell: shell.outputFiles[0].text, files, meta: tracks.metafile, shellMeta: shell.metafile }));
}
