// The route through System Design (src/js/07f-sd-path.js, 12-design.js): the same numbered steps stand in the bar
// under the header on every page of it, with the Playground at its end; one lesson is offered to open now, a finished lesson is remembered, and every end leads to the next thing.
// Also the header: its steps are named and no tab is ever cut off.
const { chromium } = require('playwright');
const site = require('./lib/site.cjs');
const bad = []; let n = 0;
const ok = (c, what) => { n++; if (!c) { bad.push(what); console.log('  FAIL ' + what); } };

(async () => {
  const s = await site.serve(), browser = await chromium.launch();
  const ctx = await site.context(browser, { viewport: { width: 1288, height: 730 } }), page = await ctx.newPage();
  page.on('pageerror', e => bad.push('page error ' + String(e).slice(0, 200)));
  const go = async (h, sel) => { await page.goto(s.base + '/#/' + h); await page.waitForSelector(sel + ':visible'); await page.waitForFunction(() => !document.body.classList.contains('lr-fetching')); };
  const step = () => page.evaluate(() => { const c = [...document.querySelectorAll('#area-bar [aria-current="step"]')].filter(b => b.offsetParent); return c.length === 1 ? c[0].querySelector('b').textContent : c.length + ' steps marked'; });

  // 1. every page of the route shows where it is
  for (const [h, name] of [['system-design', 'Learn the parts'], ['system-design/evolution', 'Grow one system'], ['system-design/problems', 'Design products'], ['build/challenges', 'Build and defend'], ['ai-system-design', 'Learn the parts'], ['ai-system-design/problems', 'Design AI products']]) {
    await go(h, '#area-bar'); await page.waitForTimeout(150); ok(await step() === name, `#/${h}: the route marks "${await step()}"`);
  }
  // ...and its steps can be walked by clicking
  await go('system-design', '#area-bar');
  for (const [id, hash] of [['#sd-evo', '#/system-design/evolution'], ['#sd-build', '#/build/challenges']]) { await page.click(id); await page.waitForFunction(h => location.hash === h, hash, { timeout: 10000 }).catch(() => ok(false, `${id} did not open ${hash}`)); await page.click('#area-bar [data-step="concepts"]'); await page.waitForSelector('.sd-now'); }

  // ...the Playground is one click away on all of them, and its button says when you are in it
  for (const [from, hash] of [['system-design/evolution', '#/build'], ['ai-system-design/problems', '#/build/ai']]) {
    await go(from, '#ab-play'); await page.click('#ab-play'); await page.waitForSelector('#bd-rig .rig-n:visible');
    ok(await page.evaluate(() => location.hash) === hash && await page.locator('#ab-play[aria-current="page"]').count() === 1, `the Playground button on #/${from} opened ${await page.evaluate(() => location.hash)}`);
    ok(await page.locator('.modes .tab[aria-selected="true"]').getAttribute('data-mode') === (hash === '#/build' ? 'design' : 'ai'), `${hash} lights the wrong header tab`);
  }
  // ...AI and ML offers its three playgrounds, by keyboard too
  await go('ai', '#ab-play'); await page.focus('#ab-play'); await page.keyboard.press('Enter');
  ok(await page.locator('#ab-plays button').count() === 3 && await page.getAttribute('#ab-play', 'aria-expanded') === 'true', 'the AI and ML button lists three playgrounds');
  await page.keyboard.press('Escape'); ok(await page.locator('#ab-plays').count() === 0 && await page.evaluate(() => document.activeElement.id) === 'ab-play', 'Escape closes the list and returns to the button');
  for (const [i, hash] of ['#/learnml/play', '#/llms/play', '#/build/ai'].entries()) { await go('ai', '#ab-play'); await page.click('#ab-play'); await page.locator('#ab-plays button').nth(i).click(); ok(await page.waitForFunction(h => location.hash === h, hash, { timeout: 10000 }).then(() => true, () => false), `playground ${i + 1} did not open ${hash}`); }
  // ...the counts are the real ones, and a lesson keeps its own bar
  await go('system-design', '#area-bar');
  const nums = await page.evaluate(() => ({ bar: [...document.querySelectorAll('#area-bar .ab-n')].map(x => parseInt(x.textContent)), rows: document.querySelectorAll('.pset-row[data-sd]').length }));
  await go('system-design/evolution', '#evo-guide'); nums.steps = parseInt((await page.textContent('.pset-sub')).match(/grown in (\d+)/)[1]);
  ok(nums.bar[0] === nums.rows && nums.bar[1] === nums.steps, `counts in the bar: ${JSON.stringify(nums)}`);
  for (const h of ['system-design/caching', 'build/c/url-shortener']) { await go(h, h[0] === 's' ? '#sd-back' : '#ch-run'); ok(!await page.isVisible('#area-bar'), `#/${h} shows two bars`); }
  await page.evaluate(() => localStorage.clear()); await page.goto('about:blank'); await go('system-design', '.sd-now');

  // 2. a new learner: one lesson offered, one stage open, every lesson still on the page
  const first = await page.evaluate(() => ({ now: document.querySelector('.sd-now').dataset.sd, k: document.querySelector('.sd-now-k').textContent, open: document.querySelectorAll('.sd-st[open]').length, st: document.querySelectorAll('.sd-st').length, rows: document.querySelectorAll('.pset-row[data-sd]').length, all: LR_SD.concepts ? LR_SD.concepts().length : 0, row: document.querySelector('.pset-row[data-sd]').dataset.sd }));
  ok(first.now === first.row && first.k === 'Start here', `a new learner starts at the first concept (${JSON.stringify(first)})`);
  ok(first.open === 1 && first.st > 5, `one stage stands open (${first.open} of ${first.st})`);
  await page.locator('.sd-st:not([open]) summary').first().click(); ok(await page.locator('.sd-st[open]').count() === 2, 'another stage opens with a click');

  // 3. watched to the end: remembered after a reload, and the way on is offered
  await page.click('.sd-now'); await page.waitForSelector('#sd-back');
  const sims = await page.evaluate(() => LR_SD.prob().sim.map(x => x.step.length));
  for (let i = 0; i < sims.length; i++) { if (sims.length > 1) await page.click(`[data-scen="${i}"]`); /* a lesson with one chapter shows no list of chapters */ await page.evaluate(k => LR_SD.go(k), sims[i]); if (i === 0) { await page.waitForTimeout(200); ok(await page.evaluate(id => JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.endsWith('lr.sd.p.' + id)))).c.length, first.now) === 1, 'the first chapter is saved'); } }
  await page.waitForSelector('#sd-nextup');
  ok(/yourself/.test(await page.textContent('#sd-nextup')) && /^Next concept: /.test(await page.textContent('#sd-nextc')), 'the last chapter offers doing it, then the next concept');
  await page.click('#sd-nextup'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => document.querySelector('#sd .sd-mode [aria-selected="true"]').dataset.mode) !== 'watch', 'the button opens the hands-on part');
  await go('system-design/concepts', '.sd-now'); await page.reload(); await page.waitForSelector('.sd-now');
  const after = await page.evaluate(id => ({ now: document.querySelector('.sd-now').dataset.sd, done: !!document.querySelector(`.pset-row[data-sd="${id}"] .sd-r-done`), c: document.querySelector('#area-bar .on .ab-n').textContent, st: document.querySelector('.sd-st .sd-st-c').textContent }), first.now);
  ok(after.done && after.now !== first.now && /^1 of /.test(after.c) && /^1 of /.test(after.st), `progress is kept and the next lesson offered (${JSON.stringify(after)})`);

  // 4. the end of the track leads on
  await go('system-design/evolution', '#evo-guide'); for (let i = 0; i < 16; i++) await page.locator('button:visible', { hasText: /^Next( step)?$/ }).first().click();
  if (await page.waitForSelector('#evo-on', { timeout: 5000 }).catch(() => null)) { await page.click('#evo-on'); await page.waitForSelector('.sd-now'); ok(await step() === 'Design products', 'the last step of the track leads to the problems'); } else ok(false, 'the last step of the track offers no way on');
  await ctx.close();

  // 5. the header: the steps named in order, no tab cut at any width, with and without the language switch
  await Promise.all([768, 900, 1024, 1200, 1280, 1440, 1512, 1920].map(async w => {
    const c = await site.context(browser, { viewport: { width: w, height: 700 } }), p = await c.newPage();
    for (const h of ['ai', 'learn/py']) {
      await p.goto(s.base + '/#/' + h); await p.waitForTimeout(900);
      const r = await p.evaluate(() => { const m = document.querySelector('.modes'); return { cut: m.scrollWidth - m.clientWidth, h: [...m.querySelectorAll('.nav-h')].map(x => x.textContent).join(' ') }; });
      ok(r.cut <= 0, `header at ${w}px on #/${h}: ${r.cut}px cut off`); ok(r.h === '1Learn 2Practice 3Get ready Any time', `header steps: ${r.h}`);
    }
    await c.close();
  }));
  await browser.close(); s.close();
  console.log(bad.length ? `check_sd_path: ${bad.length} of ${n} failed\n  ${bad.join('\n  ')}` : `check_sd_path: OK (${n} checks)`); process.exit(bad.length ? 1 : 0);
})();
