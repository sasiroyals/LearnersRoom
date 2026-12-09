// ML code exercises (#/learnml/practice/<id>, src/js/52-ml-9b-practice.js, content/ml/code.toml). Runs in a real browser with
// Skulpt, the runner students use. Checks:
//   1. the Exercises tab lists every code exercise; one opens at its own address with its two examples,
//   2. for EVERY exercise: the reference solution passes all tests, and the starter code does not,
//   3. Run examples runs only the first two tests; a wrong answer shows expected and got; an error shows its type and line,
//   4. the draft is kept when the exercise is opened again; Start over restores the starter,
//   5. Submit with all tests passing stores the solved mark and shows why it works; the list then shows it solved,
//   6. phone: no sideways scroll; no page errors.
// Set SKULPT_DIR to a folder holding skulpt.min.js and skulpt-stdlib.js to run offline (CI downloads them from the CDN).
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
let fails = 0;
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails++; };
async function site(browser, opts) {
  const ctx = await browser.newContext(opts);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  if (process.env.SKULPT_DIR) await ctx.route(/cdn\.jsdelivr\.net\/npm\/skulpt@1\.2\.0\/dist\/(.*)/, r =>
    r.fulfill({ path: path.join(process.env.SKULPT_DIR, r.request().url().split('/').pop()), contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } }));
  await ctx.route('http://lr.test/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: html }));
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  return { page, errors };
}
const setCode = (page, code) => page.$eval('#mlcx-ed', (t, c) => { t.value = c; t.dispatchEvent(new Event('input')); }, code);
const runIt = async (page, which) => { await page.click(`.mlcx [data-${which}]`); await page.waitForFunction(() => !LR_ML_PRACTICE.busy && LR_ML_PRACTICE.res, null, { timeout: 60000 }); return page.evaluate(() => { const r = LR_ML_PRACTICE.res; return { kind: r.kind, n: r.items.length, pass: r.items.filter(x => x.ok).length, items: r.items, fail: r.fail }; }); };

(async () => {
  const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  const { page, errors } = await site(browser, { viewport: { width: 1440, height: 900 } });
  // 1
  await page.goto('http://lr.test/#/learnml/practice');
  await page.waitForSelector('.mlch-list [data-cx]');
  const list = await page.evaluate(() => LR_ML_PRACTICE.code.map(c => ({ id: c.id, starter: c.starter, solution: c.solution, n: c.tests.length, ex: c.tests.slice(0, 2) })));
  ok(list.length >= 25 && await page.$$eval('.mlch-list [data-cx]', b => b.length) === list.length, `the list shows all ${list.length} code exercises`);
  await page.click(`[data-cx="${list[0].id}"]`);
  await page.waitForSelector('#mlcx-ed');
  ok(page.url().endsWith('#/learnml/practice/' + list[0].id), 'a code exercise has its own address');
  ok(await page.$$eval('.mlcx-ex li', l => l.length) === 2, 'two examples are shown');
  // 2 (in its own browser context, so the solved marks it leaves do not affect the checks after it)
  const all2 = await site(browser, { viewport: { width: 1440, height: 900 } }), p2 = all2.page;
  await p2.goto('http://lr.test/#/learnml/practice/' + list[0].id);
  await p2.waitForSelector('#mlcx-ed');
  const bad = [];
  for (const c of list) {
    await p2.evaluate(id => LR_ML_PRACTICE.open(id), c.id);
    await p2.waitForSelector('#mlcx-ed');
    await setCode(p2, c.solution);
    let r = await runIt(p2, 'submit');
    if (r.fail || r.n !== c.n || r.pass !== c.n) bad.push(`${c.id}: solution passes ${r.pass}/${r.n} ${r.fail || ''} ${JSON.stringify(r.items.find(x => !x.ok) || '')}`);
    await setCode(p2, c.starter);
    r = await runIt(p2, 'submit');
    if (r.pass === r.n) bad.push(`${c.id}: the starter already passes`);
  }
  ok(bad.length === 0, `every solution passes all its tests in Skulpt and no starter does (${list.length} exercises)` + (bad.length ? ': ' + bad.join(' | ') : ''));
  errors.push(...all2.errors);
  // 3
  const c = list.find(x => x.id === 'mse');
  await page.evaluate(() => LR_ML_PRACTICE.open('mse'));
  await page.waitForSelector('#mlcx-ed');
  await setCode(page, 'def mse(y, p):\n    return sum(abs(a - b) for a, b in zip(y, p)) / len(y)\n');
  let r = await runIt(page, 'run');
  ok(r.kind === 'run' && r.n === 2, 'Run examples runs the two examples only');
  ok(r.pass < 2 && (await page.textContent('.mlcx-out')).includes('Expected'), 'a wrong answer shows what was expected and what came back');
  await setCode(page, 'def mse(y, p):\n    return total / len(y)\n');
  r = await runIt(page, 'run');
  ok(r.items[0].error && r.items[0].error.startsWith('NameError') && r.items[0].line === 2, 'an error shows its type and line (' + (r.items[0].error || '') + ', line ' + r.items[0].line + ')');
  // 4
  await page.evaluate(() => LR_ML_PRACTICE.open('dot-product'));
  await page.waitForSelector('#mlcx-ed');
  await page.evaluate(() => LR_ML_PRACTICE.open('mse'));
  await page.waitForSelector('#mlcx-ed');
  ok((await page.$eval('#mlcx-ed', t => t.value)).includes('return total / len(y)'), 'the draft is kept when the exercise is opened again');
  await page.click('.mlcx [data-reset]');
  ok(await page.$eval('#mlcx-ed', t => t.value) === c.starter, 'Start over restores the starter code');
  // 5
  ok(!(await page.evaluate(() => LR_ML_PRACTICE.codeDone('mse'))), 'not solved yet');
  await setCode(page, c.solution);
  r = await runIt(page, 'submit');
  ok(r.pass === r.n && r.n === c.n, `Submit runs all ${c.n} tests`);
  ok(await page.evaluate(() => LR_ML_PRACTICE.codeDone('mse')), 'passing every test stores the solved mark');
  ok(await page.$('.mlcx .mlch-win') !== null && await page.$('.mlcx .mlcx-sol') !== null, 'the page then explains why it works and shows a reference solution');
  await page.click('.mlcx [data-back]');
  await page.waitForSelector('[data-cx="mse"].done');
  ok(true, 'the list shows the exercise as solved');
  // 6
  const phone = await site(browser, { viewport: { width: 390, height: 844 }, isMobile: true });
  await phone.page.goto('http://lr.test/#/learnml/practice/fit-a-line');
  await phone.page.waitForSelector('#mlcx-ed');
  await phone.page.waitForTimeout(400);
  ok(await phone.page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, 'phone: no sideways scroll');
  const all = [...errors, ...phone.errors];
  ok(all.length === 0, 'no page errors' + (all.length ? ': ' + all.slice(0, 3).join(' | ') : ''));
  await browser.close();
  console.log(fails ? `${fails} check(s) failed` : 'all ML code exercise checks passed');
  process.exit(fails ? 1 : 0);
})();
