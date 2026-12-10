// Phase 2 B7: a first visit follows the device's light or dark setting; once the learner presses the theme button
// their choice is kept, and the device setting no longer changes it.
const { chromium } = require('playwright');
const site = require('./lib/site.cjs');
const bad = [];
(async () => {
  const s = await site.serve();
  const browser = await chromium.launch();
  const theme = p => p.evaluate(() => document.documentElement.dataset.theme);
  for (const scheme of ['dark', 'light']) {
    const ctx = await site.context(browser, { colorScheme: scheme });
    const page = await ctx.newPage();
    await page.goto(s.base + '/#/');
    await page.waitForTimeout(300);
    if (await theme(page) !== scheme) bad.push(`first visit on a ${scheme} device opened ${await theme(page)}`);
    if (await page.evaluate(() => localStorage.getItem('lr.theme')) !== null) bad.push(`first visit on a ${scheme} device saved a choice nobody made`);
    // the device switches: a learner who never chose follows it, without a reload
    const other = scheme === 'dark' ? 'light' : 'dark';
    await page.emulateMedia({ colorScheme: other });
    await page.waitForTimeout(200);
    if (await theme(page) !== other) bad.push(`device switched to ${other}, page stayed ${await theme(page)}`);
    // the learner chooses: kept across visits and device changes
    await page.click('#theme-btn');
    const chosen = await theme(page);
    await page.emulateMedia({ colorScheme: scheme });
    await page.waitForTimeout(200);
    if (await theme(page) !== chosen) bad.push(`after choosing ${chosen}, a device change switched the page to ${await theme(page)}`);
    await page.reload();
    await page.waitForTimeout(300);
    if (await theme(page) !== chosen) bad.push(`after choosing ${chosen}, the next visit opened ${await theme(page)}`);
    const label = await page.getAttribute('#theme-btn', 'aria-label');
    if (!label || !label.includes(chosen === 'dark' ? 'day' : 'dark')) bad.push(`theme button says "${label}" in ${chosen}`);
    await ctx.close();
  }
  await browser.close();
  s.close();
  if (bad.length) { console.log(`check_theme: ${bad.length} problem(s)\n  ` + bad.join('\n  ')); process.exit(1); }
  console.log('ok check_theme: first visit follows the device (dark and light), follows device changes until the learner chooses, then keeps the choice');
})().catch(e => { console.error(e); process.exit(1); });
