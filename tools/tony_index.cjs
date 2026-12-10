// Tony's library, built ahead of time (Phase 2: the Tony bundle was 2.1 MB because it needed every track to build
// its index in the page).
//
//   python3 build.py && node tools/tony_index.cjs          writes content/tony/index.json, then run build.py again
//   node tools/tony_index.cjs --check                       fails if content/tony/index.json is not what the
//                                                           current lessons give (CI: tests/e2e/check_tony.cjs)
//
// Opens the built site in a browser, loads every track, and lets Tony's own code (33-tony-kb.js tkCollect + tkBuild)
// collect the passages and their word counts, exactly as the page did before. The file keeps, per passage, what
// search needs (where it came from, title, module, level, tier, word weights) apart from what only an answer needs
// (the passage text and code). build.py turns it into the small "tony-idx" bundle Tony loads first and a few text
// bundles ("tony-t<n>") Tony loads only when an answer quotes a passage from them.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const site = require('../tests/e2e/lib/site.cjs');

const OUT = path.join(site.ROOT, 'content', 'tony', 'index.json');

async function collect() {
  const s = await site.serve();
  const browser = await chromium.launch();
  try {
    const page = await (await site.context(browser, { viewport: { width: 1280, height: 800 } })).newPage();
    const errs = []; page.on('pageerror', e => errs.push(String(e)));
    await page.goto(s.base + '/');
    await site.loadAll(page);
    const out = await page.evaluate(() => tkExport());
    if (errs.length) throw new Error('page errors while collecting: ' + errs.join(' | '));
    return out;
  } finally { await browser.close(); s.close(); }
}

(async () => {
  const check = process.argv.includes('--check');
  const idx = await collect();
  const text = JSON.stringify(idx);
  if (check) {
    const old = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8').trim() : '';
    if (old !== text) {
      const o = old ? JSON.parse(old) : { ver: '-', docs: [] };
      console.log(`content/tony/index.json is out of date (lessons give ${idx.docs.length} passages, version ${idx.ver}; the file has ${o.docs.length}, version ${o.ver}).`);
      console.log('Run: python3 build.py && node tools/tony_index.cjs && python3 build.py');
      process.exit(1);
    }
    console.log(`ok tony index: ${idx.docs.length} passages, version ${idx.ver}`);
    return;
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, text + '\n');
  const gz = b => require('zlib').gzipSync(b, { level: 9 }).length;
  const meta = JSON.stringify({ ...idx, text: undefined }), body = JSON.stringify(idx.text);
  console.log(`wrote ${path.relative(site.ROOT, OUT)}: ${idx.docs.length} passages, ${idx.terms.length} words; search part ${Math.round(gz(meta) / 1024)} KB gzip, text ${Math.round(gz(body) / 1024)} KB gzip`);
})().catch(e => { console.error(e); process.exit(1); });
