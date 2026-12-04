// Checks Important 150 in a real browser, with the real Python judge (Pyodide in a Web Worker):
//   1. every one of the 150 Python reference solutions passes every test when judged in the page,
//   2. the empty starter and a wrong answer fail, a syntax error points at its line, and an endless loop is
//      stopped by the time limit (and the judge still works afterwards),
//   3. the list filters by topic, level and search; solving a problem marks it solved,
//   4. the "I'm stuck" ladder reveals one step at a time and the solution stays locked until asked for,
//   5. the Java tab says plainly that Java is not judged in the browser,
//   6. an interview test locks hints, runs against the clock and ends with a report,
//   7. the phone layout does not scroll sideways, and nothing throws.
// Pyodide comes from the CDN, or from PYODIDE_DIR (an unpacked `npm pack pyodide@0.29.5`) when the CDN is blocked.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const PYO = process.env.PYODIDE_DIR;
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.zip': 'application/zip' };

(async () => {
  const browser = await chromium.launch();
  const bad = [], errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.route('https://lr.test/**', r => r.fulfill({ body: html, contentType: 'text/html' }));
  await ctx.route('https://fonts.googleapis.com/**', r => r.abort());
  await ctx.route('https://fonts.gstatic.com/**', r => r.abort());
  if (PYO) await ctx.route('https://cdn.jsdelivr.net/npm/pyodide@0.29.5/**', r => {
    const f = path.join(PYO, new URL(r.request().url()).pathname.split('/').pop());
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream', headers: { 'access-control-allow-origin': '*' } });
  });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('https://lr.test/#/dsa/150');
  await page.waitForSelector('.ix-rows');

  // 3. the list
  const rows = await page.locator('.ix-rows li').count();
  if (rows !== 150) bad.push(`list shows ${rows} problems, not 150`);
  await page.click('[data-top="graphs"]');
  if (await page.locator('.ix-rows li').count() !== 13) bad.push('topic filter: graphs should show 13');
  await page.click('[data-lev="Hard"]');
  const hard = await page.evaluate(() => window.LR_I150.problems.filter(p => p.topic === 'graphs' && p.level === 'Hard').length);
  if (await page.locator('.ix-rows li').count() !== hard) bad.push('level filter is wrong');
  await page.click('[data-lev="all"]'); await page.click('[data-top="all"]');
  await page.fill('#ix-q', 'rooms');
  if (await page.locator('.ix-rows li').count() < 1) bad.push('search found nothing for "rooms"');
  await page.fill('#ix-q', '');

  // 1. every reference solution, judged in the browser
  const t0 = Date.now();
  const all = await page.evaluate(async () => {
    const out = [];
    for (const p of window.LR_I150.problems) {
      const r = await window.LR_I150.judge(p, p.py, p.tests);
      const ok = !r.load && r.limit == null && r.results.length === p.tests.length && r.results.every(x => x.ok);
      if (!ok) out.push(`${p.id}: ${r.load || (r.limit != null ? 'time limit' : JSON.stringify(r.results.find(x => !x.ok)))}`);
    }
    return out;
  });
  all.forEach(x => bad.push('reference solution fails in the browser: ' + x));
  const secs = ((Date.now() - t0) / 1000).toFixed(1);

  // 2. the editor and the results
  await page.evaluate(() => window.LR_I150.open('where-it-goes'));
  await page.waitForSelector('#ix-code');
  const centre = await page.locator('#ds-main').boundingBox(), guide = await page.locator('#ds-guide').boundingBox();
  if (!(guide.x + guide.width <= centre.x + 1)) bad.push('the statement should be left of the editor');
  await page.click('#ix-run');
  await page.waitForSelector('.ix-rh:not(:has(.ix-spin))');
  if (!/0 of 3 examples pass/.test(await page.locator('.ix-rh').innerText())) bad.push('the empty starter should fail the examples: ' + await page.locator('.ix-rh').innerText());
  const ref = await page.evaluate(() => window.LR_I150.problems.find(p => p.id === 'where-it-goes').py);
  await page.fill('#ix-code', ref.replace('lo = mid + 1', 'lo = mid'));
  await page.click('#ix-sub');
  await page.waitForSelector('.ix-rh:not(:has(.ix-spin))', { timeout: 30000 });
  const wrong = await page.locator('.ix-rh').innerText();
  if (!/stopped|pass/i.test(wrong) || /Accepted/.test(wrong)) bad.push('a wrong answer was accepted: ' + wrong);
  await page.fill('#ix-code', 'def where_it_goes(nums, target):\n    return (\n');
  await page.click('#ix-run');
  await page.waitForSelector('.ix-rh:not(:has(.ix-spin))', { timeout: 30000 });
  if (!/did not load/.test(await page.locator('.ix-rh').innerText())) bad.push('a syntax error should say the code did not load');
  await page.fill('#ix-code', 'def where_it_goes(nums, target):\n    while True:\n        pass\n');
  const tl = Date.now();
  await page.click('#ix-run');
  await page.waitForSelector('.ix-rh:not(:has(.ix-spin))', { timeout: 60000 });
  if (!/Stopped/.test(await page.locator('.ix-rh').innerText())) bad.push('an endless loop should be stopped by the time limit');
  if (Date.now() - tl > 30000) bad.push('the time limit took too long');
  await page.fill('#ix-code', ref);
  await page.click('#ix-sub');
  await page.waitForSelector('.ix-rh:not(:has(.ix-spin))', { timeout: 60000 });
  if (!/Accepted/.test(await page.locator('.ix-rh').innerText())) bad.push('the judge did not recover after the time limit: ' + await page.locator('.ix-rh').innerText());
  if (!(await page.evaluate(() => window.LR_I150.solved('where-it-goes')))) bad.push('solving did not record progress');

  // 4. the "I'm stuck" ladder and the locked solution
  await page.evaluate(() => window.LR_I150.open('kth-biggest'));
  await page.click('#ix-gt-solution');
  if (!(await page.locator('#ix-saw').count())) bad.push('the solution should be locked before solving');
  await page.click('#ix-gt-stuck');
  await page.click('#ix-more'); await page.click('#ix-more');
  if (await page.locator('.ix-ladder .on').count() !== 2) bad.push('two clicks should reveal two steps');
  await page.click('#ix-gt-solution');
  await page.click('#ix-saw');
  if (!(await page.locator('.ix-sol').count())) bad.push('the solution did not open');
  await page.click('[data-sl="java"]');
  if (!/PriorityQueue/.test(await page.locator('.ix-sol').innerText())) bad.push('the Java solution is missing');

  // 5. Java is not judged, and says so
  await page.click('[data-lg="java"]');
  if (!/cannot run in the browser/.test(await page.locator('#ix-foot').innerText())) bad.push('the Java tab must say it is not judged');
  if (await page.locator('#ix-sub').count()) bad.push('Java must not offer Submit');
  if (!/class Solution/.test(await page.inputValue('#ix-code'))) bad.push('the Java starter is missing');
  await page.click('[data-lg="py"]');

  // a design problem through the page
  await page.evaluate(() => window.LR_I150.open('stack-with-min'));
  const ms = await page.evaluate(() => window.LR_I150.problems.find(p => p.id === 'stack-with-min').py);
  await page.fill('#ix-code', ms);
  await page.click('#ix-sub');
  await page.waitForSelector('.ix-rh:not(:has(.ix-spin))', { timeout: 30000 });
  if (!/Accepted/.test(await page.locator('.ix-rh').innerText())) bad.push('the design problem was not accepted');

  // 6. an interview test
  await page.evaluate(() => { location.hash = '#/dsa/150'; });
  await page.waitForSelector('#ix-test'); await page.click('#ix-test');
  await page.click('[data-tn="2"]');
  await page.waitForSelector('#ix-clock');
  if (!/left/.test(await page.locator('#ix-clock').innerText())) bad.push('the test clock is not running');
  if (!(await page.locator('#ix-gt-stuck[disabled]').count())) bad.push('hints must be locked during a test');
  await page.click('#ix-finish');
  await page.waitForSelector('.ix-report');
  if (!/of 2 solved/.test(await page.locator('.ix-report h2').innerText())) bad.push('the test report is missing');
  await page.click('#ix-tback');

  // 7. phone
  const phone = await ctx.newPage();
  phone.on('pageerror', e => errors.push(e.message));
  await phone.setViewportSize({ width: 390, height: 844 });
  await phone.goto('https://lr.test/#/dsa/150/where-it-goes');
  await phone.waitForSelector('#ix-code');
  const w = await phone.evaluate(() => document.documentElement.scrollWidth);
  if (w > 390) bad.push(`phone: the problem page scrolls sideways (${w}px)`);
  const s = await phone.locator('.ds-gpart').boundingBox(), e = await phone.locator('#ds-main').boundingBox();
  if (!(s.y < e.y)) bad.push('phone: the statement should come before the editor');

  await browser.close();
  errors.forEach(x => bad.push('page error: ' + x));
  if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
  console.log(`Important 150: ${rows} problems; all 150 reference solutions pass in the browser judge (${secs} s); errors, the time limit, the ladder, Java, the interview test and the phone layout checked`);
})();
