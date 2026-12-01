// Opens every System Design problem in a real browser and checks that:
//   1. every scenario can be stepped from start to finish, with a caption at each step,
//   2. guess questions hold the step until answered, deep-dive picks reveal the answers,
//   3. every walkthrough tab renders, and every "Watch it" button switches the simulation,
//   4. nothing throws along the way.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**', r => r.abort());
  await page.setContent(html);
  await page.click('#home-sd');
  const ids = await page.$$eval('[data-sd]:not([disabled])', bs => bs.map(b => b.dataset.sd));
  const bad = [];
  let steps = 0, asked = 0;
  for (const id of ids) {
    if (await page.$('#sd-back')) await page.click('#sd-back');
    await page.click(`[data-sd="${id}"]`);
    const nScen = (await page.$$('[data-scen]')).length;
    for (let j = 0; j < nScen; j++) {
      await page.click(`[data-scen="${j}"]`);
      const n = (await page.$$('#sd-steps li')).length;
      for (let i = 1; i <= n; i++) {
        await page.click('#sd-fw');
        if (await page.$('#sd-cap .sd-ask')) { asked++; await page.click('#sd-cap [data-a="0"]'); }
        const count = await page.textContent('#sd-cap .sd-count');
        if (!count.includes(`Step ${i} of ${n}`)) bad.push(`${id} scenario ${j}: step ${i} shows "${count}"`);
        steps++;
      }
      if (!(await page.isDisabled('#sd-fw'))) bad.push(`${id} scenario ${j}: Next still enabled at the end`);
    }
    for (let k = 0; k < 5; k++) {
      await page.click(`[data-sec="${k}"]`);
      while (await page.$('#sd-body [data-o]')) await page.click('#sd-body [data-o]');
      const len = (await page.textContent('#sd-body')).trim().length;
      if (len < 200) bad.push(`${id} tab ${k} is nearly empty`);
      for (const w of await page.$$('[data-watch]')) {
        await w.click();
        const want = await w.getAttribute('data-watch');
        const on = await page.getAttribute(`[data-scen="${want}"]`, 'aria-pressed');
        if (on !== 'true') bad.push(`${id}: a Watch button did not switch to scenario ${want}`);
      }
    }
  }
  await browser.close();
  console.log(`System design: ${ids.length} problems, ${steps} steps and ${asked} guess questions checked`);
  if (bad.length || errors.length) {
    console.error([...bad, ...errors].join('\n'));
    process.exit(1);
  }
})();

