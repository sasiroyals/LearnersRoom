// Phase 6 (launch brief, final quality gate): one learner's whole visit in ONE tab, as a learner moves through the
// site, rather than each part opened fresh. 1440x900 (desktop first). In order:
//   1 home page draws its modes            2 a Python lesson played to its last step (marked done)
//   3 own Python code runs in practice      4 a DSA lesson steps forward          5 a System Design lesson steps
//   6 a typed SQL query runs on PostgreSQL 7 Tony answers a question            8 the mock interview asks a question
//   9 reload: the finished lesson is still done, the learner's own code is still there, and the home page still
//     knows where the learner was
// Fails on any page error, on a "Try again" box (a part that did not load), or on any step not reached.
const { chromium } = require('playwright');
const site = require('./lib/site.cjs');

(async () => {
  const s = await site.serve();
  const browser = await chromium.launch();
  const ctx = await site.context(browser, { viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errs = [], bad = [];
  page.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  const go = async hash => { await page.evaluate(h => { location.hash = h; }, hash); };
  const step = async (name, fn) => {
    const t0 = Date.now();
    try { await fn(); console.log(`ok   ${name} (${Date.now() - t0} ms)`); }
    catch (e) { bad.push(`${name}: ${String(e.message || e).split('\n')[0]}`); console.log(`FAIL ${name}: ${String(e.message || e).split('\n')[0]}`); }
    const retry = await page.locator('.lr-retry:visible').count();
    if (retry) bad.push(`${name}: a "Try again" box is showing`);
  };
  const stepBar = sc => page.locator(`${sc} .lr-steps:visible`).first();
  const pressNext = async (sc, times) => {
    const bar = stepBar(sc);
    await bar.waitFor({ timeout: 30000 });
    const k0 = await bar.getAttribute('data-k');
    for (let i = 0; i < times; i++) {
      const skip = page.locator('.lr-guess [data-gx="skip"]:visible');
      if (await skip.count()) { await skip.first().click(); await page.waitForTimeout(200); }
      const next = bar.locator('[data-s="next"]');
      if (!(await next.isEnabled().catch(() => false))) break;
      await next.click();
      await page.waitForTimeout(150);
    }
    const k1 = await bar.getAttribute('data-k');
    if (k1 === k0) throw new Error(`step did not move (still ${k0})`);
  };

  await step('1 home', async () => {
    await page.goto(s.base + '/');
    await page.locator('.modes').first().waitFor({ timeout: 30000 });
  });

  await step('2 Python lesson to the end', async () => {
    await go('#/learn/py/py-print');
    await page.locator('#co-cap').waitFor({ timeout: 30000 });
    for (let i = 0; i < 80; i++) {
      if (await page.evaluate(() => localStorage.getItem('lr.course.done.py-print') === '1')) return;
      const skip = page.locator('.lr-guess [data-gx="skip"]:visible');
      if (await skip.count()) { await skip.first().click(); await page.waitForTimeout(150); continue; }
      const opt = page.locator('#co-cap .sd-opt-btn:visible');   // the lesson's own "guess before you look": answer it
      if (await opt.count()) { await opt.first().click(); await page.waitForTimeout(150); continue; }
      const fw = page.locator('#co-fw');
      if (!(await fw.isEnabled().catch(() => false))) break;
      await fw.click();
      await page.waitForTimeout(60);
    }
    if (!(await page.evaluate(() => localStorage.getItem('lr.course.done.py-print') === '1'))) throw new Error('lesson not marked done at its last step');
  });

  await step('3 own Python code runs', async () => {
    await go('#/practice/py/banner');
    const b = page.locator('#pr-test');
    await b.waitFor({ timeout: 30000 });
    await page.waitForFunction(() => { const b = document.querySelector('#pr-test'); return b && !b.hidden && !b.disabled; }, null, { timeout: 30000 });
    // the learner writes their own answer (it is saved as a draft as they type)
    await page.locator('#pr-code').fill("line = '*' * 5\nprint(line)\nprint('Hi!')\nprint(line)\n");
    await page.evaluate(() => { const c = document.querySelector('#pr-console'); if (c) c.textContent = ''; });
    await b.click();
    await page.waitForFunction(() => { const b = document.querySelector('#pr-test'), c = document.querySelector('#pr-console');
      return b && !b.disabled && c && c.textContent.trim().length > 3; }, null, { timeout: 90000 });
    const out = (await page.locator('#pr-console').textContent()).trim();
    if (!/1 of 1 examples passed|All .*passed|passed/i.test(out) || /Not right yet/.test(out)) throw new Error('own correct code did not pass: ' + out.slice(0, 120));
  });

  await step('4 DSA lesson steps', async () => { await go('#/dsa/learn/binary-search'); await pressNext('#dsa', 3); });

  await step('5 System Design lesson steps', async () => {
    await go('#/system-design/url-shortener');
    const cap = page.locator('#sd-cap');
    await cap.waitFor({ timeout: 30000 });
    const before = (await cap.textContent()) || '';
    const next = page.locator('#sd-ctl [data-s="next"]');
    await next.waitFor({ timeout: 30000 });
    await next.click();
    await page.waitForFunction(b => (document.querySelector('#sd-cap') || {}).textContent !== b, before, { timeout: 10000 });
  });

  await step('6 typed SQL query on PostgreSQL', async () => {
    await go('#/sql/learn/what-is-a-database');
    await page.locator('#sql [data-a="edit"]').first().waitFor({ timeout: 30000 });
    await page.locator('#sql [data-a="edit"]').first().click();
    const ta = page.locator('#sql .sq-form textarea').first();
    await ta.waitFor({ timeout: 10000 });
    await ta.fill('SELECT 6 * 7 AS answer;');
    await page.evaluate(() => document.querySelector('#sql .sq-form').requestSubmit());
    await page.waitForFunction(() => /Real PostgreSQL/.test((document.querySelector('#sql .sq-badge') || {}).textContent || ''), null, { timeout: 90000 });
    await page.waitForFunction(() => /\b42\b/.test((document.querySelector('#sql') || {}).textContent || ''), null, { timeout: 30000 });
  });

  await step('7 Tony answers', async () => {
    await go('#/tony');
    const ta = page.locator('#cx-text');
    await ta.waitFor({ timeout: 30000 });
    await ta.fill('what is a hash table');
    await ta.press('Enter');
    await page.locator('.tn-lib, .cx-m.ai .tn-prov').first().waitFor({ timeout: 30000 });
  });

  await step('8 mock interview asks', async () => {
    await go('#/interview/py/mock');
    const start = page.locator('#cx-start');
    await start.waitFor({ timeout: 30000 });
    const n = await page.locator('.cx-m.ai').count();
    await start.click();
    await page.waitForFunction(n => document.querySelectorAll('.cx-m.ai').length > n, n, { timeout: 30000 });
  });

  await step('9 progress after reload', async () => {
    await page.goto(s.base + '/');
    await page.reload();
    await page.locator('.modes').first().waitFor({ timeout: 30000 });
    const st = await page.evaluate(() => ({ done: localStorage.getItem('lr.course.done.py-print'), last: localStorage.getItem('lr.last') }));
    if (st.done !== '1') throw new Error('finished lesson lost after reload');
    if (!st.last) throw new Error('home page has no "continue where you were"');
    await go('#/practice/py/banner');
    await page.locator('#pr-code').waitFor({ timeout: 30000 });
    if (!/print\('Hi!'\)/.test(await page.locator('#pr-code').inputValue())) throw new Error('own code lost after reload');
    await go('#/learn/py');
    await page.waitForTimeout(1500);
  });

  if (errs.length) bad.push(...errs.map(e => 'page error: ' + e));
  await browser.close(); s.close();
  if (bad.length) { console.log('FAIL\n' + bad.join('\n')); process.exit(1); }
  console.log('PASS: one learner, one tab, 9 steps');
})();
