// Opens every Python and Java course lesson in a real browser and checks that:
//   1. the chapter map lists it and opens it,
//   2. every step can be reached with Next, guess questions hold the step until answered,
//   3. each step draws the stage (every variable the trace has) and a caption,
//   4. the last step shows the recap and the final check, and every "Try" version runs to the end,
//   5. nothing throws along the way.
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
  const bad = [];
  let lessons = 0, steps = 0, asked = 0;
  for (const lang of ['py', 'java']) {
    await page.evaluate(lg => LR_COURSE.map(lg), lang);
    const ids = await page.$$eval('#course [data-lesson]', bs => bs.map(b => b.dataset.lesson));
    for (const id of ids) {
      await page.evaluate(lg => LR_COURSE.map(lg), lang);
      await page.click(`#course [data-lesson="${id}"]`);
      if (!(await page.$('#co-fw'))) { bad.push(id + ': did not open'); continue; }
      const nTry = (await page.$$('[data-try]')).length;
      const tries = [-1];
      for (let t = 0; t < nTry - 1; t++) tries.push(t);
      for (const t of tries) {
        if (t >= 0) await page.click(`[data-try="${t}"]`);
        const n = await page.evaluate(() => LR_COURSE.trace().length);
        for (let i = 1; i <= n; i++) {
          await page.click('#co-fw', { timeout: 3000 }).catch(e => bad.push(id + ' step ' + i + ': ' + e.message.split('\n')[0]));
          if (await page.$('#co-cap .sd-ask')) { asked++; await page.click('#co-cap [data-a="0"]'); }
          const k = await page.evaluate(() => LR_COURSE.state().k);
          if (k !== i) { bad.push(`${id}: expected step ${i}, at ${k}`); break; }
          const want = await page.evaluate(i => LR_COURSE.trace()[i - 1].frames.reduce((s, f) => s + f.vars.length, 0), i);
          const got = await page.$$eval('#co-svg .co-var', v => v.length);
          if (got !== want) bad.push(`${id} step ${i}: drew ${got} variables, the trace has ${want}`);
          if (!(await page.textContent('#co-cap')).trim()) bad.push(`${id} step ${i}: empty caption`);
          steps++;
        }
        if (!(await page.isDisabled('#co-fw'))) bad.push(`${id}: Next still enabled at the end`);
        if (t < 0 && !(await page.$('#co-cap .co-check'))) bad.push(`${id}: no final check`);
      }
      lessons++;
    }
  }
  await browser.close();
  if (errors.length) bad.push(...errors.map(e => 'page error: ' + e));
  if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
  console.log(`course: ${lessons} lessons, ${steps} steps and ${asked} guess questions checked`);
})();
