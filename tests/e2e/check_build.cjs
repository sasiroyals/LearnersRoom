// Checks the architecture playground in a real browser:
//   1. every preset loads, solves to finite numbers, and reviews without errors,
//   2. adding a part and connecting it changes where traffic goes (a cache takes reads off the database),
//   3. the flash sale scenario really climbs to 50k requests a second and overloads the small starter design,
//   4. connections that would loop back are refused.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**', r => r.abort());
  await page.route(/cdn\.jsdelivr\.net/, r => r.abort());
  await page.setContent(html);
  const bad = [];
  await page.evaluate(() => { location.hash = '#/build'; });
  await page.waitForSelector('#bd-rig svg');
  for (const k of ['starter', 'cached', 'async', 'blank']) {
    await page.selectOption('#bd-preset', k); await page.click('#bd-load');
    await page.waitForSelector('#bd-rig svg');
    const M = await page.evaluate(() => { const M = window.LR_BUILD.solve(); return [M.ok, M.p50, M.p95, M.p99, M.cost, M.errPct]; });
    if (M.some(x => !isFinite(x))) bad.push(`${k}: numbers are not finite: ${M}`);
    await page.click('#bd-review');
    if (!(await page.$$('.bd-revl li')).length) bad.push(`${k}: the review is empty`);
  }
  /* a cache in front of the database takes most reads off it */
  await page.selectOption('#bd-preset', 'starter'); await page.click('#bd-load'); await page.waitForSelector('#bd-rig svg');
  const before = await page.evaluate(() => window.LR_BUILD.solve().node.db.offered);
  const after = await page.evaluate(() => { const X = window.LR_BUILD; X.state.sel = null; X.add('cache', 600, 140); const c = X.state.B.nodes.find(n => n.kind === 'cache').id; X.link('app', c); X.link(c, 'db'); return X.solve().node.db.offered; });
  if (!(after < before * 0.3)) bad.push(`cache: database still gets ${after}/s (was ${before}/s)`);
  /* no loops */
  const edges = await page.evaluate(() => { const X = window.LR_BUILD; const n = X.state.B.edges.length; X.link('db', 'lb'); return [n, X.state.B.edges.length]; });
  if (edges[1] !== edges[0]) bad.push('a loop from the database back to the load balancer was accepted');
  /* the flash sale, sped up */
  await page.selectOption('#bd-preset', 'starter'); await page.click('#bd-load'); await page.waitForSelector('#bd-rig svg');
  await page.evaluate(() => { window.LR_BUILD.state.speed = 16; });
  await page.click('[data-scen="flash"]');
  await page.waitForFunction(() => window.LR_BUILD.state.hist.some(h => h.rps >= 49000), null, { timeout: 15000 }).catch(() => bad.push('flash sale never reached 50k/s'));
  const peakErr = await page.evaluate(() => Math.max(...window.LR_BUILD.state.hist.map(h => h.err)));
  if (!(peakErr > 50)) bad.push(`the three-server starter survived 50k/s (peak failed ${peakErr}%)`);
  if (errors.length) bad.push(...errors.map(e => 'page error: ' + e));
  await browser.close();
  console.log(`Playground: 4 presets solved and reviewed, cache routing, loop guard and the flash sale checked`);
  if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
})();
