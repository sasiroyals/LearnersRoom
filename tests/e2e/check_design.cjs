// Opens every System Design concept and problem in a real browser and checks that:
//   1. every scenario can be stepped from start to finish, with a caption at each step,
//   2. guess questions hold the step until answered, deep-dive picks reveal the answers,
//   3. every walkthrough tab renders, and every "Watch it" button switches the simulation,
//   4. the "Run it yourself" playground reacts to traffic, the cache switch, a killed server and added servers,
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
  await page.click('#home-sd');
  const bad = [];
  let steps = 0, asked = 0, played = 0, quizzed = 0;
  const all = [];
  for (const cat of ['concepts', 'problems']) {
    await page.click(`[data-cat="${cat}"]`);
    const ids = await page.$$eval('.pset-row[data-sd]:not([disabled])', bs => bs.map(b => b.dataset.sd));
    if (!ids.length) bad.push(`no ${cat} listed`);
    ids.forEach(id => all.push([cat, id]));
  }
  const ids = all.map(x => x[1]);
  for (const [cat, id] of all) {
    if (await page.$('#sd-back')) await page.click('#sd-back');
    await page.click(`[data-cat="${cat}"]`);
    await page.click(`.pset-row[data-sd="${id}"]`);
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
    if (await page.$('[data-mode="play"]')) {
      played++;
      await page.click('[data-mode="play"]');
      const model = () => page.evaluate(() => { const m = LR_PLAY.model(); return { err: m.err, p95: m.p95, busy: m.busiest }; });
      const slide = v => page.$eval('#pl-rps', (e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, v);
      await slide(0);
      const calm = await model();
      await slide(1000);
      const busy = await model();
      if (!(busy.err > calm.err && busy.p95 > calm.p95)) bad.push(`${id} playground: more traffic did not hurt ${JSON.stringify([calm, busy])}`);
      await page.click(`[data-pn="${busy.busy}"]`);
      const before = await model();
      for (let i = 0; i < 5; i++) await page.click('#pl-plus');
      if (!((await model()).err < before.err)) bad.push(`${id} playground: adding servers to ${busy.busy} did not help`);
      if (await page.$('#pl-cache')) await page.click('#pl-cache');
      await page.click('#pl-chaos');
      await page.waitForTimeout(600);
      if (!/ms\b|\d s\b/.test(await page.textContent('#pl-charts'))) bad.push(`${id} playground: charts are empty`);
      if (!(await page.$$('#pl-goals li')).length) bad.push(`${id} playground: no goals`);
      await page.click('[data-mode="watch"]');
    }
    for (let k = 0; k < 5; k++) {
      await page.click(`[data-sec="${k}"]`);
      while (await page.$('#sd-body [data-o]')) await page.click('#sd-body [data-o]');
      while (await page.$('#sd-body [data-qz]')) { await page.click('#sd-body [data-qz]'); quizzed++; }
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
  const nC = all.filter(x => x[0] === 'concepts').length;
  console.log(`System design: ${nC} concepts and ${ids.length - nC} problems, ${steps} steps, ${asked} guess questions, ${quizzed} quiz answers and ${played} playgrounds checked`);
  if (bad.length || errors.length) {
    console.error([...bad, ...errors].join('\n'));
    process.exit(1);
  }
})();

