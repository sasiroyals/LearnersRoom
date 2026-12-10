// After each deploy (Phase 2 B5): open the live site like a learner and fail if any track is broken.
//   node tools/smoke_live.cjs https://learners-room.com
// Opens Home and one lesson or page per track in a fresh browser (cold cache), waits for the page to settle, and
// fails on page errors, a failed or refused file (404, integrity), a blank page, or a Home first load over the
// 350 KB compressed budget. Writes one line per address and a GitHub step summary when GITHUB_STEP_SUMMARY is set.
// Sends nothing anywhere but the site itself; it is a visitor, not a monitor.
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = (process.argv[2] || '').replace(/\/$/, '');
const HOME_BUDGET = 350 * 1024;   // compressed; --no-budget for a local, uncompressed server
const BUDGET = !process.argv.includes('--no-budget');
const ROUTES = ['#/', '#/learn/py/py-alias', '#/learn/java', '#/practice', '#/dsa/learn/binary-search', '#/dsa/150',
  '#/system-design/url-shortener', '#/build', '#/sql/learn/foreign-keys', '#/nosql', '#/learnml', '#/llms',
  '#/interview', '#/plan', '#/tony', '#/credits'];

(async () => {
  if (!/^https:\/\/|^http:\/\/127\.0\.0\.1:/.test(BASE)) { console.error('usage: node tools/smoke_live.cjs https://<site>'); process.exit(2); }
  const browser = await chromium.launch();
  const bad = [], lines = [];
  for (const r of ROUTES) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const errs = []; let bytes = 0;
    page.on('pageerror', e => errs.push('page error: ' + e.message.slice(0, 160)));
    page.on('console', m => { if (m.type() === 'error' && /integrity|Failed to load|Could not load/i.test(m.text()) && !/\/config\//.test((m.location() || {}).url || '')) errs.push(m.text().slice(0, 160)); });
    page.on('response', async res => {
      // config/*.json is absent while its feature is off (accounts), which the site expects
      if (res.status() >= 400 && res.url().startsWith(BASE) && !/\/config\//.test(res.url())) errs.push(res.status() + ' ' + res.url());
    });
    const t0 = Date.now();
    try {
      await page.goto(BASE + '/' + r, { waitUntil: 'load', timeout: 60000 });
      await page.waitForFunction(() => document.body && !document.body.classList.contains('lr-fetching'), null, { timeout: 60000 });
      await page.waitForTimeout(r === '#/' ? 3000 : 1000);
      const text = await page.evaluate(() => (document.querySelector('main, #main, body').innerText || '').trim().length);
      if (text < 200) errs.push(`blank page (${text} characters)`);
    } catch (e) { errs.push('did not load: ' + String(e.message).split('\n')[0]); }
    // bytes over the network (compressed, headers included), as the browser's resource timing reports them
    bytes = await page.evaluate(() => performance.getEntriesByType('navigation').concat(performance.getEntriesByType('resource'))
      .reduce((n, e) => n + (e.transferSize || 0), 0)).catch(() => 0);
    if (BUDGET && r === '#/' && bytes > HOME_BUDGET) errs.push(`Home first load ${Math.round(bytes / 1024)} KB, budget ${HOME_BUDGET / 1024} KB`);
    lines.push(`${errs.length ? 'FAIL' : 'ok  '} ${r}  ${Math.round(bytes / 1024)} KB  ${Date.now() - t0} ms${errs.length ? '  ' + errs.join('; ') : ''}`);
    errs.forEach(e => bad.push(`${r}: ${e}`));
    await ctx.close();
  }
  await browser.close();
  console.log(lines.join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '```\n' + lines.join('\n') + '\n```\n');
  if (bad.length) { console.log(`\n${bad.length} problems`); process.exit(1); }
  console.log(`\nlive site: ${ROUTES.length} addresses load with no errors; Home within ${HOME_BUDGET / 1024} KB`);
})().catch(e => { console.error(e); process.exit(1); });
