// Tony's "not covered" gate, Phase 3: the top hit's numbers for every question of a file (developer tuning only).
//   node tools/tony_gate/features.cjs <questions.json> <out.json>
const { chromium } = require('playwright');
const fs = require('fs');
const { serve, context } = require('../../tests/e2e/lib/site.cjs');
const [, , FILE, OUT] = process.argv;
const E = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const unit = r => r.startsWith('track/') ? r.split(':').slice(0, 2).join(':') : r;
(async () => {
  const site = await serve(); const browser = await chromium.launch();
  const page = await (await context(browser, { viewport: { width: 1280, height: 800 } })).newPage();
  await page.goto(site.base + '/#/tony'); await page.waitForFunction(() => window.LR_TONY_KB && window.LR_TONY);
  const qs = [...E.supported.map(x => ({ ...x, out: false })), ...(E.outside || []).map(x => ({ ...x, out: true }))];
  const res = await page.evaluate(qs => qs.map(x => {
    const K = window.LR_TONY_KB, hs = K.search(x.q, { k: 3, spoilers: false, secBoost: { idea: 1.5, term: 1.3, how: 1.1, cost: 0.7, check: 0.7, mistakes: 0.8 } });
    const h = hs[0] || {}, h2 = hs[1] || {};
    return { q: x.q, out: x.out, type: x.type, style: x.style, refs: x.refs, top: h.doc && h.doc.ref, score: h.score, cover: h.cover, icover: h.icover, unknown: h.unknown, s2: h2.score, toks: K.tokens(x.q).length, lib: window.LR_TONY.library(x.q).kind, extra: Object.keys(h).filter(k => !['doc'].includes(k)) };
  }), qs);
  res.forEach(r => { r.right = !r.out && r.top && r.refs.map(unit).includes(unit(r.top)); });
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
  console.log(res.length, 'questions; hit fields:', res[0].extra.join(','));
  await browser.close(); site.close();
})().catch(e => { console.error(e); process.exit(1); });
