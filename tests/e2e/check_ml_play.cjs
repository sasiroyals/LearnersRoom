// The ML Playground (#/learnml/play, src/js/52-ml-9a-play.js). Checks:
//   1. the Machine Learning page has Learn and Playground tabs; the Playground tab opens #/learnml/play and the URL opens it directly,
//   2. a run trains on its own: the step bar moves through the checkpoints and the map, the accuracy chart and the confusion table draw,
//   3. the scores on the page are the scores of the run (training and new points) and the arithmetic panel shows them,
//   4. every dataset and every model button retrains; a model's settings appear for that model only; Reset restores its defaults,
//   5. New sample draws new points; a finished run joins "Your runs" and clicking it restores its settings,
//   6. the lesson index tab still works, the site search finds the Playground,
//   7. Exercises: the list shows every challenge; one opens at #/learnml/practice/<id> with its goal and locked settings; the starting
//      setup fails; applying the solution passes on this sample and on the second one, and the solved mark is stored,
//   8. phone: no sideways scroll; no page errors.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
let fails = 0;
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails++; };
async function site(browser, opts) {
  const ctx = await browser.newContext(opts);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
  await ctx.route('http://lr.test/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: html }));
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  return { page, errors };
}
const state = page => page.evaluate(() => { const s = LR_ML_PLAY.state, r = s.run, cp = r && r.cps[s.k];
  return { k: s.k, total: r ? r.total : 0, model: s.model, set: s.set, seed: s.seed, s: s.s[s.model], hist: s.hist.length, tr: cp && cp.tr.acc, te: cp && cp.te.acc, done: r && r.done, playing: s.playing, x0: r && r.D.X[0] }; });
const pct = v => Math.round(v * 100) + '%';
const settle = async page => { for (let i = 0; i < 80; i++) { const s = await state(page); if (!s.playing && s.k === s.total - 1) return s; await page.waitForTimeout(250); } return state(page); };

(async () => {
  const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  const { page, errors } = await site(browser, { viewport: { width: 1440, height: 900 } });
  // 1
  await page.goto('http://lr.test/#/learnml');
  await page.waitForSelector('#learnml .ds-tabs [data-tab="play"]');
  ok(await page.$$eval('#learnml .ds-tabs [data-tab]', b => b.map(x => x.dataset.tab).join()) === 'learn,play,practice,interview', 'the page has Learn, Playground, Exercises and Interview prep tabs');
  await page.click('#learnml [data-tab="play"]');
  await page.waitForSelector('#learnml .ml-play .mlpl-canvas .ml-svg');
  ok(page.url().endsWith('#/learnml/play'), 'the Playground tab opens #/learnml/play');
  // 2
  const s0 = await state(page);
  ok(s0.model === 'nn' && s0.total === 13, 'it starts with a neural network and 13 checkpoints');
  await page.waitForTimeout(900);
  const s1 = await state(page);
  ok(s1.k > 0 || !s1.playing, 'the run trains on its own (checkpoint ' + s1.k + ')');
  const s2 = await settle(page);
  ok(s2.k === 12 && s2.done, 'training reaches the last checkpoint');
  ok(await page.$eval('.ml-play .ds-ctl.lr-steps', e => e.dataset.k + '/' + e.dataset.n) === '13/13', 'the step bar shows step 13 of 13');
  ok(await page.$$eval('.ml-play .mlpl-canvas .ml-region rect', r => r.length) === 36 * 36, 'the map of the model\'s answers is drawn');
  ok(await page.$('.ml-play .mlpl-canvas path.ml-curve.c') !== null, 'the accuracy chart has the new-points curve');
  // 3
  const met = await page.$$eval('.ml-play .mlpl-met dd', d => d.map(x => x.textContent));
  ok(met[0] === pct(s2.tr) && met[1] === pct(s2.te), `the scores shown (${met[0]}, ${met[1]}) are the run's`);
  const cells = await page.$$eval('.ml-play .mlpl-cm td', d => d.map(x => +x.textContent));
  ok(cells.length === 4 && cells.reduce((a, b) => a + b, 0) === 200 && Math.abs((cells[0] + cells[3]) / 200 - s2.te) < 1e-9, 'the confusion table adds up to 200 new points and to the accuracy');
  ok((await page.textContent('.ml-play .mlpl-calc')).includes('test accuracy = '), 'the arithmetic panel shows how the accuracy is worked out');
  ok((await state(page)).hist === 1 && await page.$$eval('.mlpl-runs li', l => l.length) === 1, 'the finished run joins "Your runs"');
  // 4
  for (const set of ['circles', 'blobs', 'xor', 'spiral', 'moons']) {
    await page.click(`.ml-play [data-c="set"][data-v="${set}"]`);
    ok((await state(page)).set === set, `the ${set} button retrains on that data`);
  }
  for (const model of ['logistic', 'knn', 'tree', 'forest', 'svm']) {
    await page.click(`.ml-play [data-c="model"][data-v="${model}"]`);
    const s = await settle(page);
    const keys = await page.$$eval('.ml-play [data-c^="s."]', b => [...new Set(b.map(x => x.dataset.c.slice(2)))].join());
    ok(s.model === model && keys === Object.keys(s.s).join(), `${model}: trains and shows only its own settings (${keys})`);
    ok(await page.$$eval('.ml-play .mlpl-canvas .ml-region rect', r => r.length) === 1296, `${model}: the map is drawn`);
  }
  await page.click('.ml-play [data-c="s.gamma"][data-v="25"]');
  ok((await state(page)).s.gamma === '25', 'a setting button changes the setting');
  await page.click('.ml-play [data-reset]');
  ok((await state(page)).s.gamma === '1', 'Reset the settings restores the defaults');
  // 5
  const before = (await state(page)).x0;
  await page.click('.ml-play [data-new]');
  const after = await state(page);
  ok(after.seed === 2 && JSON.stringify(after.x0) !== JSON.stringify(before), 'New sample draws new points');
  const n = (await state(page)).hist;
  ok(n >= 5, `finished runs are listed (${n})`);
  await page.click('.mlpl-runs li:last-child button');
  const back = await settle(page);
  ok(back.model === 'nn' && back.seed === 1 && back.set === 'moons', 'clicking a past run restores its settings');
  // 6
  await page.click('#learnml [data-tab="learn"]');
  await page.waitForSelector('#learnml .ds-mods');
  ok(page.url().endsWith('#/learnml'), 'the Learn tab returns to the lesson index');
  await page.keyboard.press('Control+k');
  await page.keyboard.type('ML Playground');
  await page.waitForTimeout(300);
  ok((await page.textContent('body')).includes('train any model on any dataset'), 'the site search finds the ML Playground');
  await page.keyboard.press('Escape');
  // 7
  await page.click('#learnml [data-tab="practice"]');
  await page.waitForSelector('#learnml .mlch-list .mlch-card');
  const nCh = await page.evaluate(() => LR_ML_PRACTICE.list.length);
  ok(page.url().endsWith('#/learnml/practice'), 'the Exercises tab opens #/learnml/practice');
  ok(await page.$$eval('.mlch-card[data-ch]', c => c.length) === nCh && nCh >= 25, `the list shows all ${nCh} Playground challenges`);
  await page.click('.mlch-card[data-ch="circles-logistic"]');
  await page.waitForSelector('#mlch-play .mlpl-goal .mlch-gl');
  ok(page.url().endsWith('#/learnml/practice/circles-logistic'), 'an exercise has its own address');
  const lockedOk = await page.$$eval('#mlch-play [data-c="model"]', b => b.filter(x => x.dataset.v !== 'logistic').every(x => x.disabled));
  ok(lockedOk, 'the model buttons other than logistic regression are locked');
  ok(await page.$('#mlch-play [data-new]') === null, 'New sample is hidden in an exercise');
  let cs = await settle(page);
  ok(cs.model === 'logistic' && cs.set === 'circles' && cs.s.feat === 'raw', 'it opens on the starting setup');
  ok((await page.$$eval('.mlch-gl li', l => l.map(x => x.className).join())) === 'no', 'the starting setup misses the goal');
  const sol = await page.evaluate(() => LR_ML_PRACTICE.list.find(c => c.id === 'circles-logistic').solution);
  for (const [k, v] of Object.entries(sol)) await page.click(`#mlch-play [data-c="s.${k}"][data-v="${v}"]`);
  cs = await settle(page);
  ok(cs.s.feat === 'poly' && cs.te >= 0.95, `the solution reaches ${pct(cs.te)} on new points`);
  await page.waitForSelector('.mlch-win', { timeout: 15000 }).catch(() => {});
  ok(await page.$('.mlch-win') !== null, 'it is then judged on the second sample and marked Solved');
  ok(await page.evaluate(() => LR_ML_PRACTICE.done('circles-logistic')), 'the solved mark is stored');
  await page.click('.mlch-back');
  await page.waitForSelector('.mlch-card[data-ch="circles-logistic"].done');
  ok(true, 'the list shows the exercise as solved');
  // 8
  const phone = await site(browser, { viewport: { width: 390, height: 844 }, isMobile: true });
  await phone.page.goto('http://lr.test/#/learnml/play');
  await phone.page.waitForSelector('.ml-play .mlpl-canvas .ml-svg');
  await phone.page.waitForTimeout(800);
  ok(await phone.page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, 'phone: no sideways scroll');
  const all = [...errors, ...phone.errors];
  ok(all.length === 0, 'no page errors' + (all.length ? ': ' + all.slice(0, 3).join(' | ') : ''));
  await browser.close();
  console.log(fails ? `${fails} check(s) failed` : 'all ML Playground checks passed');
  process.exit(fails ? 1 : 0);
})();
