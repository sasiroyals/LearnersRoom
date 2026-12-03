// Checks the DSA lesson desk in a real browser, for every lesson:
//   1. the live simulation sits in the centre (to the right of the guide column) and starts stepping on its own,
//   2. every guide part (Problem, Idea, Cost, Check, Summary) renders on the left without restarting the simulation,
//   3. the natural-approach switch swaps what the centre shows, and the curriculum drawer opens and closes with Esc,
//   4. on a phone the simulation comes before the guide, and nothing throws along the way.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const browser = await chromium.launch();
  const bad = [], errors = [];
  const open = async (vp) => {
    const page = await browser.newPage({ viewport: vp });
    page.on('pageerror', e => errors.push(e.message));
    await page.route('https://fonts.googleapis.com/**', r => r.abort());
    await page.route('https://cdn.jsdelivr.net/**', r => r.abort());
    await page.setContent(html, { waitUntil: 'domcontentloaded' });
    return page;
  };
  const page = await open({ width: 1440, height: 900 });
  const ids = await page.evaluate(() => window.LR_DSA.lessons.map(L => L.id));
  for (const id of ids) {
    await page.evaluate(i => window.LR_DSA.open(i, 'problem'), id);
    await page.waitForTimeout(50);
    const g = await page.locator('#ds-guide').boundingBox(), c = await page.locator('#ds-main').boundingBox();
    if (!g || !c || !(g.x + g.width <= c.x + 1)) bad.push(`${id}: the guide is not to the left of the simulation`);
    const lab = await page.evaluate(i => !!window.LR_DSA.labs[window.LR_DSA.lessons.find(L => L.id === i).sims[0]], id);
    if (!lab) {
      if (!(await page.locator('#ds-main .ds-stage').count())) bad.push(`${id}: no simulation in the centre`);
      const playing = await page.evaluate(() => window.LR_DSA.state.player && window.LR_DSA.state.player.play);
      if (!playing) bad.push(`${id}: the simulation did not start on its own`);
    }
    await page.evaluate(() => { if (window.LR_DSA.state.player) window.LR_DSA.state.player.mark = 1; });
    for (const ch of ['idea', 'cost', 'check', 'summary', 'problem']) {
      await page.click(`.ds-gtabs [data-ch="${ch}"]`);
      if ((await page.locator('#ds-chbody .ds-read, #ds-chbody .ds-quiz').count()) === 0) bad.push(`${id}: guide part ${ch} is empty`);
      if (await page.locator(`.ds-gtabs [data-ch="${ch}"][aria-selected="true"]`).count() !== 1) bad.push(`${id}: tab ${ch} not selected`);
    }
    if (!lab) {
      const same = await page.evaluate(() => window.LR_DSA.state.player.mark === 1 && window.LR_DSA.state.player.alive);
      if (!same) bad.push(`${id}: switching guide parts restarted the simulation`);
      const sw = page.locator('#ds-sw [data-si]');
      if (await sw.count() > 1) {
        await sw.last().click();
        const s = await page.evaluate(() => window.LR_DSA.state.player.A.id);
        const want = await sw.last().getAttribute('data-si');
        if (s !== want) bad.push(`${id}: the switch did not show ${want}`);
      }
    }
  }
  await page.click('#ds-navt');
  if (await page.locator('#ds-nav').isHidden()) bad.push('the curriculum drawer did not open');
  await page.keyboard.press('Escape');
  if (await page.locator('#ds-nav').isVisible()) bad.push('Esc did not close the curriculum drawer');
  if (await page.evaluate(() => location.hash) === '') bad.push('no route');
  await page.close();

  const phone = await open({ width: 390, height: 844 });
  await phone.evaluate(() => window.LR_DSA.open('array-max', 'problem'));
  const s = await phone.locator('#ds-main').boundingBox(), t = await phone.locator('.ds-gtabs').boundingBox();
  if (!(s.y < t.y)) bad.push('phone: the simulation should come before the guide');
  const wide = await phone.evaluate(() => document.documentElement.scrollWidth);
  if (wide > 390) bad.push(`phone: page scrolls sideways (${wide}px)`);
  await phone.close();

  await browser.close();
  errors.forEach(e => bad.push('page error: ' + e));
  if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
  console.log(`DSA lessons: ${ids.length} lessons keep the live simulation in the centre with the guide on the left, on desktop and phone`);
})();
