// Tony's current search results for a question file, saved for tuning the model blend offline:
//   node tools/tony_model/bm25_dump.cjs <questions.json> <out.json>
// For every question: the top 40 items of LR_TONY_KB.search (one per item, track items cut to track/<t>:<item>) with
// score and cover, and LR_TONY.library(q).kind.
const { chromium } = require('playwright');
const fs = require('fs');
const { serve, context } = require('../../tests/e2e/lib/site.cjs');
const [, , FILE, OUT] = process.argv;
const E = JSON.parse(fs.readFileSync(FILE, 'utf8'));
(async () => {
  const site = await serve();
  const browser = await chromium.launch();
  const page = await (await context(browser, { viewport: { width: 1280, height: 800 } })).newPage();
  await page.goto(site.base + '/#/tony');
  await page.waitForFunction(() => window.LR_TONY_KB && window.LR_TONY);
  const qs = [...E.supported.map(x => x.q), ...(E.outside || []).map(x => x.q)];
  const res = await page.evaluate(qs => qs.map(q => {
    const unit = r => r.startsWith('track/') ? r.split(':').slice(0, 2).join(':') : r;
    const seen = new Set(), top = [];
    for (const h of window.LR_TONY_KB.search(q, { k: 80 })) { const u = unit(h.doc.ref); if (seen.has(u)) continue; seen.add(u); top.push([u, h.score, h.cover, h.doc.kind]); if (top.length >= 40) break; }
    return { q, top, lib: window.LR_TONY.library(q).kind };
  }), qs);
  await browser.close(); site.close && site.close();
  fs.writeFileSync(OUT, JSON.stringify(res));
  console.log(res.length + ' questions');
})().catch(e => { console.error(e); process.exit(1); });
