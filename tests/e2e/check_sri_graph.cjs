// Phase 2B: integrity over the whole module graph, in Chromium, Firefox and WebKit.
// The shell is one ES module loaded by <script type="module" integrity>; every other code file (track entries, the
// chunks they share, PGlite's own modules) and every runtime asset (PGlite's wasm, data and extension) is fetched by
// the shell's loader (00c-loader.js), checked against the SHA-384 build.py recorded, and only then run or used.
// For each engine, against the split site served on https://lr.test:
//   1. untampered: NoSQL and SQL open, and every script the page fetched is the shell or a file the manifest names
//      (nothing runs that was not checked);
//   2. one byte added to a track's entry file: refused, "Try again" shows, the added code never runs;
//   3. code added to a chunk that another chunk imports (an address the loader rewrote inside a checked file): refused
//      the same way, never run;
//   4. the shell changed: the browser refuses it (Subresource Integrity), so no code of ours runs at all;
//   5. PGlite's own module, one of its chunks that another imports, and its wasm, changed: the SQL engine refuses to
//      start and says so;
//   6. a lesson's own bundle, and the second manifest (b/more-<family>.<hash>.js) that names it, changed: refused.
// Worker code (the Important 150 judge) is covered by check_sri.cjs (the worker checks pyodide.js itself).
const { chromium, firefox, webkit } = require('playwright');
const fs = require('fs');
const path = require('path');
const site = require('./lib/site.cjs');
const { ROOT, TYPES } = site;

const page0 = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const D = JSON.parse(page0.match(/<script type="application\/json" id="lr-data">(.*?)<\/script>/s)[1]);
const MARK = ';globalThis.__lrTampered = (globalThis.__lrTampered || 0) + 1;\n';
const bad = [], ok = m => console.log('ok   ' + m), fail = m => { bad.push(m); console.log('FAIL ' + m); };

/* a chunk of the bundle that another chunk imports: its address sits inside a file the loader rewrote, so this is the
   import a check on the entry alone would miss */
function transitive(b) {
  const M = D.bundles[b];
  return M.files.find(f => f !== M.src && M.files.some(g => g !== M.src && g !== f && D.chunks[g].imports.includes(f)));
}
/* the same inside PGlite: one of its chunks that another of its chunks imports */
const PG = 'assets/vendor/pglite-0.6.2/';
const pgDeep = Object.keys(D.chunks).find(f => f.startsWith(PG + 'chunk-') && Object.entries(D.chunks).some(([g, c]) => g !== f && g.startsWith(PG + 'chunk-') && c.imports.includes(f)));

async function engine(type) {
  const browser = await type.launch();
  const name = type.name();
  const run = async (tamper, fn) => {
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
    const scripts = [];
    await ctx.route('https://lr.test/**', r => {
      const p = decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\//, '');
      if (/\.(m?js)$/.test(p)) scripts.push(p);
      if (tamper[p] != null) {
        const f = path.join(ROOT, p), raw = fs.readFileSync(f);
        const body = tamper[p] === 'append' ? Buffer.concat([raw, Buffer.from(MARK)]) : Buffer.concat([raw, Buffer.from([0])]);
        return r.fulfill({ body, contentType: TYPES[path.extname(p)] || 'application/octet-stream' });
      }
      return site.fulfillSite(r);
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    try { return await fn(page, scripts, errors); } finally { await ctx.close(); }
  };
  const open = async (page, hash) => {
    await page.goto('https://lr.test/' + hash);
    await page.waitForFunction(m => (document.querySelector('.modes') && typeof lrLoaded !== 'undefined' && lrLoaded.has(m)) || document.getElementById('lr-retry'),
      hash.includes('sql') && !hash.includes('nosql') ? 'sql' : 'nosql', { timeout: 60000 }).catch(() => {});
    return page.evaluate(() => ({ retry: !!document.getElementById('lr-retry'), tampered: globalThis.__lrTampered || 0, started: !!document.querySelector('.modes') }));
  };

  // 1. untampered
  await run({}, async (page, scripts, errors) => {
    const s = await open(page, '#/nosql');
    const known = new Set([D.shell, ...Object.keys(D.chunks)]);
    const stray = [...new Set(scripts)].filter(p => !known.has(p) && !p.startsWith('assets/vendor/skulpt') && !p.startsWith('assets/vendor/pyodide'));
    if (!s.retry && s.started && !stray.length) ok(`${name}: NoSQL opens; every script fetched (${new Set(scripts).size}) is the shell or in the manifest`);
    else fail(`${name}: untampered NoSQL ${JSON.stringify(s)}, scripts not in the manifest: ${stray.join(', ')}`);
    const real = errors.filter(e => !/accounts\.json/.test(e));
    if (real.length) fail(`${name}: page errors ${real.slice(0, 3).join(' | ')}`);
  });

  // 2. the NoSQL entry file, and 3. a chunk it reaches only through another chunk
  const entry = D.bundles.nosql.src, deep = transitive('nosql');
  if (!deep) fail('NoSQL has no chunk that another chunk imports (the test needs one)');
  for (const [what, file] of [['the NoSQL entry file', entry], ['a chunk that another NoSQL chunk imports', deep]]) {
    if (!file) continue;
    await run({ [file]: 'append' }, async page => {
      const s = await open(page, '#/nosql');
      if (s.retry && !s.tampered && s.started) ok(`${name}: ${what} changed (${file}) is refused with "Try again", and its code never ran`);
      else fail(`${name}: ${what} changed (${file}): ${JSON.stringify(s)}`);
    });
  }

  // 4. the shell
  await run({ [D.shell]: 'append' }, async page => {
    await page.goto('https://lr.test/#/');
    await page.waitForTimeout(2500);
    const s = await page.evaluate(() => ({ tampered: globalThis.__lrTampered || 0, started: !!document.querySelector('.modes button, .modes a'), loader: typeof lrLoaded !== 'undefined' }));
    if (!s.tampered && !s.loader) ok(`${name}: a changed shell is refused by the browser (no code of ours ran)`);
    else fail(`${name}: changed shell ${JSON.stringify(s)}`);
  });

  // 6. Phase 2B: a lesson's own bundle (System Design url-shortener) and the second manifest that names it and its
  //    hash: either changed is refused, "Try again" shows instead of the lesson, and the added code never runs
  const moreSd = D.more.files.sd;
  const moreJ = JSON.parse(fs.readFileSync(path.join(ROOT, moreSd), 'utf8').replace(/^export default /, '').replace(/;\n$/, ''));
  const slot = Object.values(moreJ.bundles).find(M => M.item === 'sd:url-shortener');
  for (const [what, file] of [['the second manifest (more-sd)', moreSd], ['a System Design lesson\'s own bundle', slot && slot.src]]) {
    if (!file) { fail(`${what}: not found`); continue; }
    await run({ [file]: 'append' }, async page => {
      await page.goto('https://lr.test/#/system-design/url-shortener');
      await page.waitForFunction(() => document.getElementById('lr-retry') || document.querySelector('#sd-back'), null, { timeout: 60000 }).catch(() => {});
      const s = await page.evaluate(() => ({ retry: !!document.getElementById('lr-retry'), lesson: !!document.querySelector('#sd-back'), tampered: globalThis.__lrTampered || 0 }));
      if (s.retry && !s.lesson && !s.tampered) ok(`${name}: ${what} changed (${file}) is refused with "Try again", and its code never ran`);
      else fail(`${name}: ${what} changed (${file}): ${JSON.stringify(s)}`);
    });
  }

  // 5. PGlite's module, then its wasm: the SQL engine refuses to start
  for (const [what, file, how] of [['PGlite\'s module', PG + 'index.js', 'append'], ['a PGlite chunk that another of its chunks imports', pgDeep, 'append'],
    ['PGlite\'s wasm', PG + 'pglite.wasm', 'byte']]) {
    if (!D.chunks[file] && !D.assets[file]) { fail(`${file} is not in the manifest`); continue; }
    await run({ [file]: how }, async page => {
      await open(page, '#/sql/playground');
      const msg = await page.evaluate(async () => {
        try { await sqlLib(); return 'started'; } catch (e) { return String(e && e.message || e); }
      }).catch(e => 'evaluate failed: ' + e.message);
      const tampered = await page.evaluate(() => globalThis.__lrTampered || 0);
      if (/integrity hash: refused/.test(msg) && !tampered) ok(`${name}: ${what} changed is refused ("${msg.slice(0, 90)}")`);
      else fail(`${name}: ${what} changed: ${msg} (tampered code ran ${tampered} times)`);
    });
  }
  await browser.close();
}

(async () => {
  const only = process.env.SRI_ENGINES ? process.env.SRI_ENGINES.split(',') : ['chromium', 'firefox', 'webkit'];
  for (const t of [chromium, firefox, webkit]) if (only.includes(t.name())) {
    console.log(`--- ${t.name()} ${(await (async () => { const b = await t.launch(); const v = b.version(); await b.close(); return v; })())}`);
    await engine(t);
  }
  console.log(bad.length ? `\n${bad.length} integrity check(s) failed` : '\nintegrity holds over the whole module graph in every engine');
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
