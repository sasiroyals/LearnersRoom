// Phase 2 B2: crawl every address the audit crawled (docs/product-audit/data/routes.json, 4,072 routes on d0f4f8b)
// on the split site, under the live report-only content policy, and record per route what a learner would notice:
// page errors, console errors, failed or 404 requests, a blank page, horizontal overflow, the title, and any
// content-policy report. One page session per worker, moving by hash like a learner clicking through.
//
//   node tools/crawl_routes.cjs [--workers 3] [--width 1440 --height 900] [--only <word>] [--out crawl.json]
//
// Serves the repository (index.html + b/ + assets/) like tests/e2e/lib/site.cjs; Skulpt/Pyodide from SKULPT_DIR /
// PYODIDE_DIR when set. Prints a summary that compares with the audit's numbers (docs/product-audit/route-crawl.md).
process.env.LR_CSP = '1';
process.env.LR_CSP_LOG = process.env.LR_CSP_LOG || `/tmp/lr-crawl-csp-${process.pid}.log`;
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const site = require('../tests/e2e/lib/site.cjs');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const WORKERS = +arg('workers', 3), W = +arg('width', 1440), H = +arg('height', 900);
const OUT = arg('out', 'crawl.json'), ONLY = arg('only', '');
const ROUTES = JSON.parse(fs.readFileSync(path.join(site.ROOT, 'docs/product-audit/data/routes.json'), 'utf8'))
  .filter(r => !ONLY || r.hash.includes(ONLY) || r.module.includes(ONLY));

async function worker(browser, base, list, results) {
  const ctx = await site.context(browser, { viewport: { width: W, height: H } });
  const page = await ctx.newPage();
  let cur = null;
  const note = (k, v) => { if (cur) (cur[k] = cur[k] || []).push(String(v).slice(0, 240)); };
  page.on('pageerror', e => note('pageErrors', e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Content Security Policy/.test(m.text())) note('consoleErrors', m.text()); });
  page.on('requestfailed', r => { if (!/fonts\.g/.test(r.url())) note('failed', r.url() + ' ' + (r.failure() || {}).errorText); });
  page.on('response', r => { if (r.status() >= 400) note('http', r.status() + ' ' + r.url()); });
  await page.goto(base + '/');
  await page.waitForFunction(() => typeof setMode === 'function', null, { timeout: 30000 });
  for (const r of list) {
    const before = fs.existsSync(site.CSP_LOG) ? fs.statSync(site.CSP_LOG).size : 0;
    cur = { hash: r.hash, module: r.module, kind: r.kind };
    const t0 = Date.now();
    try {
      await page.evaluate(h => { location.hash = h; }, r.hash);
      await page.waitForFunction(() => !document.body.classList.contains('lr-fetching'), null, { timeout: 45000 });
      await page.waitForTimeout(250);
      Object.assign(cur, await page.evaluate(() => {
        const head = document.querySelector('header, .topbar, .modes');
        const all = (document.body.innerText || '').trim().length, top = head ? (head.innerText || '').trim().length : 0;
        const vis = [...document.querySelectorAll('h1')].filter(h => h.getClientRects().length && getComputedStyle(h).visibility !== 'hidden');
        return { title: document.title, final: location.hash, text: all - top, h1: vis.length,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
      }));
    } catch (e) { cur.navError = String(e.message || e).split('\n')[0].slice(0, 200); }
    cur.ms = Date.now() - t0;
    const after = fs.existsSync(site.CSP_LOG) ? fs.statSync(site.CSP_LOG).size : 0;
    if (after > before) {
      const fd = fs.openSync(site.CSP_LOG, 'r'), buf = Buffer.alloc(after - before);
      fs.readSync(fd, buf, 0, buf.length, before); fs.closeSync(fd);
      cur.csp = buf.toString().trim().split('\n').map(l => JSON.parse(l).text);
    }
    results.push(cur);
    if (results.length % 250 === 0) console.log(`${results.length} / ${ROUTES.length}`);
  }
  await ctx.close();
}

(async () => {
  try { fs.unlinkSync(site.CSP_LOG); } catch (e) {}
  const s = await site.serve();
  const browser = await chromium.launch();
  const results = [], t0 = Date.now();
  const parts = Array.from({ length: WORKERS }, (_, i) => ROUTES.filter((_, j) => j % WORKERS === i));
  await Promise.all(parts.map(p => worker(browser, s.base, p, results)));
  await browser.close(); s.close();
  results.sort((a, b) => ROUTES.findIndex(r => r.hash === a.hash) - ROUTES.findIndex(r => r.hash === b.hash));
  fs.writeFileSync(OUT, JSON.stringify(results, null, 1));
  const n = f => results.filter(f).length;
  const titles = new Map(); results.forEach(r => r.title && titles.set(r.title, (titles.get(r.title) || 0) + 1));
  const sum = {
    routes: results.length, minutes: +((Date.now() - t0) / 60000).toFixed(1), viewport: `${W}x${H}`,
    navErrors: n(r => r.navError), pageErrors: n(r => r.pageErrors), consoleErrors: n(r => r.consoleErrors),
    failedRequests: n(r => r.failed), http4xx5xx: n(r => r.http), blank: n(r => !r.navError && r.text < 80),
    overflow: n(r => r.overflow > 0), cspRoutes: n(r => r.csp), noH1: n(r => r.h1 === 0), manyH1: n(r => r.h1 > 1),
    genericTitle: n(r => r.title === 'Learners Room'), distinctTitles: titles.size,
    redirected: n(r => r.final && r.final !== r.hash),
    slowest: results.filter(r => r.ms).sort((a, b) => b.ms - a.ms).slice(0, 5).map(r => `${r.hash} ${r.ms} ms`),
  };
  console.log(JSON.stringify(sum, null, 1));
  for (const k of ['navError', 'pageErrors', 'consoleErrors', 'failed', 'http', 'csp'])
    results.filter(r => r[k]).slice(0, 8).forEach(r => console.log(`  ${k} ${r.hash}: ${[].concat(r[k])[0]}`));
  results.filter(r => !r.navError && r.text < 80).slice(0, 8).forEach(r => console.log(`  blank ${r.hash} (${r.text} chars)`));
  results.filter(r => r.overflow > 0).slice(0, 8).forEach(r => console.log(`  overflow ${r.hash} +${r.overflow}px`));
})().catch(e => { console.error(e); process.exit(1); });
