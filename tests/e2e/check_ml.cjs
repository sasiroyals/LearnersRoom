// The Machine Learning module (#/learnml, src/js/52-ml-*.js). Checks:
//   1. the AI and ML header tab and its hub (#/ai) list the course (the AI tab stays lit inside it), and #/learnml lists every lesson with a picture,
//   2. every lesson opens with its simulation waiting for Play (LR2-EDU-008), the label above the stage names what computes it,
//      the right panel shows the step's arithmetic, and the guide's five parts all render,
//   3. every "Try it" button sets the simulation's inputs and replays it from the first step,
//   4. changing an input from the stage recomputes; Reset restores the defaults,
//   5. playing to the last step marks the lesson watched and the index shows it; quiz answers are kept,
//   6. keyboard: Space pauses, → steps, F hides the guide; the site search finds a lesson by name,
//   7. phone: nothing overflows sideways; dark theme renders the stage; no page errors anywhere.
// Set SHOTS=dir to save screenshots.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const SHOTS = process.env.SHOTS;
let fails = 0;
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails++; };

async function site(browser, opts, init) {
  const ctx = await browser.newContext(opts);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
  await require('./lib/site.cjs').routeSite(ctx, 'https://lr.test');
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  return { ctx, page, errors };
}
const stepOf = page => page.evaluate(() => { const P = LR_ML.player(); return P ? P.i : -1; });

(async () => {
  const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  const { page, errors } = await site(browser, { viewport: { width: 1440, height: 900 }, deviceScaleFactor: SHOTS ? 2 : 1 });
  await page.goto('https://lr.test/');
  await page.waitForTimeout(300);

  // 1
  ok(await page.isVisible('.modes .tab[data-mode="ai"]'), 'the AI and ML header tab is shown');
  await page.click('.modes .tab[data-mode="ai"]');
  await page.waitForSelector('#hub [data-lr-track="ml-course"]');
  await page.waitForSelector('#hub [data-lr-vis="ml-course"] .ml-svg', { timeout: 20000 }).catch(() => {});
  ok(page.url().endsWith('#/ai'), 'the tab opens the AI hub at #/ai');
  ok(await page.getAttribute('.modes .tab[data-mode="ai"]', 'aria-selected') === 'true', 'the AI tab is lit on the hub');
  ok(await page.$('#hub [data-lr-vis="ml-course"] .ml-svg') !== null, 'the hub card shows the live training picture');
  // on a laptop a plot is drawn whole inside its canvas, never cut at the bottom
  {
    const q = await page.context().newPage(); await q.setViewportSize({ width: 1288, height: 730 });
    for (const id of ['k-means', 'naive-bayes', 'decision-boundary', 'decision-threshold', 'feature-engineering']) {
      await q.goto(page.url().split('#')[0] + '#/learnml/' + id); await q.waitForSelector('.ds-stage.lr-fit .ml-svg');
      for (let k = 0; k < 2; k++) await q.locator('button:visible', { hasText: /^Next step$/ }).first().click();
      await q.waitForTimeout(250);
      const cut = await q.evaluate(() => { const c = document.querySelector('.ml-canvas'), b = c.getBoundingClientRect(); return Math.round(Math.max(c.scrollHeight - c.clientHeight, ...[...c.querySelectorAll('.ml-svg')].flatMap(s => { const r = s.getBoundingClientRect(); return [b.top - r.top, r.bottom - b.bottom]; }))); });
      ok(cut <= 2, `${id}: the plot fits its canvas (${cut}px over)`);
    }
    await q.close();
  }
  await page.click('#hub button[data-lr-track="ml-course"]');
  await page.waitForSelector('#learnml .ds-mods');
  ok(page.url().endsWith('#/learnml'), 'the card opens #/learnml');
  await page.evaluate(() => lrNeed('ml-l'));   // every lesson's text (Phase 2B: one bundle per lesson, ml-l brings them all) (test hook below)
  const data = await page.evaluate(() => ({ lessons: LR_ML.data.lessons.map(L => ({ id: L.id, title: L.title, sim: L.sim, tries: L.tries, quiz: L.quiz.length })),
    sims: Object.fromEntries(Object.entries(LR_ML.sims).map(([k, S]) => [k, { engine: S.engine, controls: S.controls.map(c => ({ k: c.k, type: c.type, def: c.def })) }])) }));
  await page.evaluate(() => document.querySelectorAll('#learnml .ds-mh[aria-expanded="false"]').forEach(b => b.click()));
  await page.waitForTimeout(600);
  const rows = await page.$$eval('#learnml .ds-mod:not(.ds-ref) .ds-topics [data-les]', b => b.map(x => x.dataset.les));   // the maths reference track repeats taught lessons
  ok(rows.length === data.lessons.length && data.lessons.every(L => rows.includes(L.id)), `the index lists all ${data.lessons.length} lessons`);
  ok(await page.$$eval('#learnml .db-thumb .ml-svg, #learnml .db-thumb .ml-sc', x => x.length) >= Math.min(8, rows.length), 'lesson tiles show their own simulation as a picture');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'ml-index.png') });

  // 2 + 3: every lesson, every try
  for (const L of data.lessons) {
    await page.evaluate(id => { location.hash = '#/learnml/' + id; }, L.id);
    await page.waitForSelector('#ml-player .ml-stage');
    const i0 = await stepOf(page);
    await page.waitForTimeout(700);
    ok(await page.evaluate(i => LR_ML.player() && !LR_ML.player().play && LR_ML.player().i === i, i0), `${L.id}: waits for Play on open`);
    const label = (await page.textContent('#ml-player .nq-model')).trim();
    ok(label.length > 4 && /maths|data|training/i.test(label), `${L.id}: the stage says what computes it ("${label.split(/(?=[A-Z][a-z]+ )/)[0].slice(0, 30)}")`);
    ok(await page.$('#ml-player .ml-canvas svg, #ml-player .ml-canvas .ml-mat') !== null, `${L.id}: the stage draws a picture`);
    const tabs = await page.$$eval('#learnml .ds-gtab', b => b.map(x => x.dataset.ch));
    for (const ch of tabs) { await page.click(`#learnml .ds-gtab[data-ch="${ch}"]`); ok((await page.textContent('#ml-chbody')).trim().length > 20, `${L.id}: guide part ${ch} renders`); }
    await page.click('#learnml .ds-gtab[data-ch="try"]');
    for (let t = 0; t < L.tries.length; t++) {
      await page.evaluate(() => LR_ML.player().stop());
      await page.evaluate(() => { const P = LR_ML.player(); P.go(P.run.steps.length - 1, true); });
      await page.click(`#ml-chbody [data-try="${t}"]`);
      const p = await page.evaluate(() => ({ p: LR_ML.player().p, i: LR_ML.player().i, err: LR_ML.player().err }));
      const set = L.tries[t].set;
      ok(Object.keys(set).every(k => String(p.p[k]) === String(set[k])) && p.i <= 1 && !p.err, `${L.id}: try ${t + 1} sets its inputs and replays from the start`);
    }
    const calc = await page.evaluate(() => { const P = LR_ML.player(); return P.run.steps.some(s => (s.calc || []).length); });
    ok(calc, `${L.id}: the right panel has real arithmetic to show`);
  }

  // 4
  await page.evaluate(() => { location.hash = '#/learnml/gradient-descent'; });
  await page.waitForSelector('#ml-player .ml-stage');
  await page.evaluate(() => LR_ML.player().stop());
  if (await page.getAttribute('#ml-player [data-a="inputs"]', 'aria-expanded') !== 'true') await page.click('#ml-player [data-a="inputs"]');   // LR2-VIS-001: inputs fold away until asked
  await page.click('#ml-player .nq-seg button[data-v="0.12"]');
  ok(await page.evaluate(() => { const P = LR_ML.player(); return P.p.rate === '0.12' && /diverged/.test(P.run.steps[P.run.steps.length - 1].note); }), 'choosing a learning rate that is too big really diverges');
  await page.click('#ml-player [data-reset]');
  ok(await page.evaluate(() => LR_ML.player().p.rate === '0.04'), 'Reset restores the default inputs');
  const calcTxt = await page.evaluate(() => { const P = LR_ML.player(); P.stop(); P.go(2, true); return document.querySelector('#ml-player .ml-calc').textContent; });
  ok(/w ← .* − 0\.04 ×/.test(calcTxt), 'the calculation panel shows the real weight update');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'ml-gd.png') });

  // 5
  await page.evaluate(() => { const P = LR_ML.player(); P.stop(); P.go(P.run.steps.length - 1); });
  await page.waitForTimeout(100);
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem('lr.ml.gradient-descent') || '{}').watched === 1), 'reaching the last step marks the lesson watched');
  await page.click('#learnml .ds-gtab[data-ch="test"]');
  await page.click('#ml-chbody [data-q="0"][data-o="0"]');
  await page.click('#ml-chbody [data-q="1"][data-o="0"]');
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem('lr.ml.gradient-descent')).quiz.of === 2), 'quiz answers are kept');
  await page.click('#ml-back');
  await page.waitForSelector('#learnml .ds-mods');
  ok(await page.$('#learnml [data-les="gradient-descent"] .ds-st.done') !== null, 'the index marks the lesson done');

  // 6
  await page.evaluate(() => { location.hash = '#/learnml/bayes'; });
  await page.waitForSelector('#ml-player .ml-stage');
  await page.evaluate(() => { LR_ML.player().stop(); document.activeElement && document.activeElement.blur(); });
  const s0 = await stepOf(page);
  await page.keyboard.press('ArrowRight');
  ok(await stepOf(page) === s0 + 1, '→ steps forward');
  await page.keyboard.press(' ');
  ok(await page.evaluate(() => LR_ML.player().play), 'Space plays');
  await page.keyboard.press(' ');
  ok(await page.evaluate(() => !LR_ML.player().play), 'Space pauses');
  await page.keyboard.press('f');
  ok(await page.isHidden('#ml-guide'), 'F hides the guide');
  await page.keyboard.press('f');
  await page.keyboard.press('Control+k');
  await page.keyboard.type('Bayes');
  await page.waitForTimeout(300);
  ok((await page.textContent('body')).includes('Machine Learning lesson'), 'the site search finds an ML lesson');
  await page.keyboard.press('Escape');

  // 7
  const phone = await site(browser, { viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOTS ? 3 : 1, isMobile: true, hasTouch: true });
  for (const h of ['#/ai', '#/learnml', '#/learnml/gradient-descent', '#/learnml/matrix-multiplication', '#/learnml/bayes']) {
    await phone.page.goto('https://lr.test/' + h); await phone.page.waitForTimeout(700);
    const over = await phone.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok(over <= 0, `phone: ${h} has no sideways scroll`);
  }
  if (SHOTS) await phone.page.screenshot({ path: path.join(SHOTS, 'ml-phone.png') });
  const dark = await site(browser, { viewport: { width: 1280, height: 860 } }, () => localStorage.setItem('lr.theme', 'dark'));
  await dark.page.goto('https://lr.test/#/learnml/normal-distribution');
  await dark.page.waitForSelector('#ml-player .ml-svg');
  ok(await dark.page.evaluate(() => document.documentElement.dataset.theme === 'dark' && getComputedStyle(document.querySelector('.ml-bar')).fill !== ''), 'dark theme renders the stage');
  if (SHOTS) await dark.page.screenshot({ path: path.join(SHOTS, 'ml-dark.png') });

  const all = [...errors, ...phone.errors, ...dark.errors];
  ok(all.length === 0, 'no page errors' + (all.length ? ': ' + all.slice(0, 3).join(' | ') : ''));
  await browser.close();
  console.log(fails ? `${fails} check(s) failed` : 'all Machine Learning checks passed');
  process.exit(fails ? 1 : 0);
})();
