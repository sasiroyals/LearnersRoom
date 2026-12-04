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
  /* where the line is looking: drawn from the trace, and the bubble never sits on top of a name or an object */
  const look = async (lg, id, k) => { await page.evaluate(lg => LR_COURSE.map(lg), lg); await page.evaluate(id => LR_COURSE.open(id), id); await page.evaluate(k => LR_COURSE.go(k), k); };
  await look('py', 'py-for-list', 2);
  if (!(await page.$('#co-svg .co-cur.loop')) || !(await page.textContent('#co-svg')).includes('round 1 of 3')) bad.push('py-for-list step 2: no loop cursor on item 0');
  await look('py', 'py-for-list', 8);
  if (!(await page.$('#co-svg .co-cur.end'))) bad.push('py-for-list end: no "no items left" marker');
  await look('py', 'py-binary-search', 11);
  const ptrs = await page.$$eval('#co-svg .co-ptr text', t => t.map(x => x.textContent).join(' '));
  if (!/lo/.test(ptrs) || !/mid/.test(ptrs) || !/hi/.test(ptrs)) bad.push('py-binary-search: lo, mid and hi are not marked on the list (' + ptrs + ')');
  if ((await page.$$('#co-svg .co-gone')).length !== 4) bad.push('py-binary-search step 11: slots 0-3 should be greyed out (out of lo..hi)');
  await look('java', 'java-array-loop', 7);
  if (!(await page.$('#co-svg .co-cur'))) bad.push('java-array-loop: temps[i] is not marked');
  for (const [lg, id, k] of [['py', 'py-binary-search', 7], ['py', 'py-for-list', 2], ['java', 'java-array-loop', 7]]) {
    await look(lg, id, k);
    const hit = await page.evaluate(() => { const b = document.getElementById('co-bubble'); if (b.hidden) return null; const r = b.getBoundingClientRect();
      return [...document.querySelectorAll('#co-svg .co-o .co-oface, #co-svg .co-frame .co-face')].some(e => { const q = e.getBoundingClientRect(); return r.left < q.right - 2 && r.right > q.left + 2 && r.top < q.bottom - 2 && r.bottom > q.top + 2; }); });
    if (hit) bad.push(`${id} step ${k}: the speech bubble covers a frame or an object`);
  }
  await browser.close();
  if (errors.length) bad.push(...errors.map(e => 'page error: ' + e));
  if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
  console.log(`course: ${lessons} lessons, ${steps} steps and ${asked} guess questions checked`);
})();
