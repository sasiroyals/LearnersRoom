// Checks every drill in a real browser, with Python running in Skulpt as students use it:
//   predict:  the code runs, and exactly one choice is what it really prints
//   bug:      the fixed program runs, and prints something different from the buggy one
//   arrange:  the reference order runs; complete: the reference answer runs and a wrong one does not pass
//   capacity and bottleneck generators give sensible numbers for many seeds
// Then it answers one drill of every type through the page, the way a student would.
// Set SKULPT_DIR to a folder holding skulpt.min.js and skulpt-stdlib.js to run offline.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  if (process.env.SKULPT_DIR) {
    await page.route(/cdn\.jsdelivr\.net\/npm\/skulpt@1\.2\.0\/dist\/(.*)/, r =>
      r.fulfill({ path: path.join(process.env.SKULPT_DIR, r.request().url().split('/').pop()), contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } }));
  }
  await page.route('https://fonts.googleapis.com/**', r => r.abort());
  await page.setContent(html);
  const report = await page.evaluate(async () => {
    const X = window.LR_DRILLS, bad = [], counts = {};
    for (const d of X.DRILLS) {
      counts[d.type] = (counts[d.type] || 0) + 1;
      if (d.type === 'predict') {
        const t = await X.truth(d);
        if (d.wrong.includes(t)) bad.push(`${d.id}: a wrong choice equals the real output ${JSON.stringify(t)}`);
        if (new Set(d.wrong).size !== d.wrong.length) bad.push(`${d.id}: two wrong choices are the same`);
      } else if (d.type === 'bug') {
        const a = await X.run(d.code), f = await X.run(X.fixed(d));
        if (f.error) bad.push(`${d.id}: the fix fails: ${f.error}`);
        if (!a.error && a.out === f.out) bad.push(`${d.id}: the bug does not change the output`);
      } else if (d.type === 'arrange') {
        const r = await X.run(d.code);
        if (r.error || !r.out.trim()) bad.push(`${d.id}: reference does not run: ${r.error}`);
        const L = d.code.split('\n');
        if (new Set(L).size !== L.length) bad.push(`${d.id}: two lines are identical`);
      } else if (d.type === 'complete') {
        const [a, b] = d.code.split('____');
        const r = await X.run(a + d.answer + b);
        if (r.error) bad.push(`${d.id}: reference answer fails: ${r.error}`);
        const w = await X.run(a + 'zz' + b);
        if (!w.error && w.out === r.out) bad.push(`${d.id}: a wrong answer passes`);
      } else if (d.gen) {
        for (let s = 1; s < 60; s++) {
          const g = d.gen(X.rand(s * 7919));
          if (!g) { if (d.type !== 'bottleneck') bad.push(`${d.id}: seed ${s} gives nothing`); continue; }
          if (d.type === 'capacity' && !(g.ans > 0 && isFinite(g.ans))) bad.push(`${d.id}: seed ${s} answer ${g.ans}`);
          if (d.type === 'bottleneck' && !['lb', 'app', 'cache', 'db'].includes(g.ans)) bad.push(`${d.id}: seed ${s} answer ${g.ans}`);
        }
      } else if (d.type === 'arch' && d.options.filter(o => o[1]).length !== 1) bad.push(`${d.id}: needs exactly one best option`);
    }
    return { bad, counts, n: X.DRILLS.length };
  });

  /* answer one of each type through the page */
  const ok = async id => { const t = await page.textContent('#dr-fb'); if (!/Right/.test(t)) report.bad.push(`${id}: answering right showed "${t.slice(0, 80)}"`); };
  const start = async id => { await page.evaluate(i => window.LR_DRILLS.start(null, [i]), id); await page.waitForSelector('#dr-body'); };
  await start('p-slice'); await page.waitForSelector('.dr-opt');
  const truth = await page.evaluate(() => window.LR_DRILLS.truth(window.LR_DRILLS.DRILLS.find(d => d.id === 'p-slice')));
  for (const o of await page.$$('.dr-opt')) if ((await o.$eval('pre', p => p.textContent)) === truth) { await o.click(); break; }
  await page.waitForSelector('#dr-next'); await ok('predict');
  await start('b-binary-search'); await page.click('.dr-line[data-ln="3"]'); await page.waitForSelector('#dr-next'); await ok('bug');
  await start('a-vowels');
  await page.evaluate(() => { const C = window.LR_DRILLS.state.cur; C.order = C.order.map((_, k) => k); });
  await page.click('#dr-check'); await page.waitForSelector('#dr-next'); await ok('arrange');
  await start('c-reverse'); await page.fill('#dr-blank', '::-1'); await page.click('#dr-check'); await page.waitForSelector('#dr-next'); await ok('complete');
  await start('m-http');
  for (let k = 0; k < 4; k++) { await page.click(`[data-l="${k}"]`); await page.click(`[data-r="${k}"]`); }
  await page.waitForSelector('#dr-next'); await ok('match');
  await start('s-email'); await page.click('.dr-opt:has-text("queue")'); await page.waitForSelector('#dr-next'); await ok('arch');
  await start('e-servers');
  const ans = await page.evaluate(() => window.LR_DRILLS.state.cur.g.ans);
  await page.fill('#dr-num', String(ans)); await page.click('#dr-est button'); await page.waitForSelector('#dr-next'); await ok('capacity');
  await start('n-bottleneck');
  const b = await page.evaluate(() => window.LR_DRILLS.state.cur.g.ans);
  await page.click(`.dr-opt[data-k="${b}"]`); await page.waitForSelector('#dr-next'); await ok('bottleneck');

  /* a mode from its address */
  await page.evaluate(() => { location.hash = '#/drills/daily'; });
  await page.waitForSelector('.dr-dots');
  const dots = await page.$$eval('.dr-dots li', l => l.length);
  if (dots !== 3) report.bad.push(`daily: ${dots} drills, expected 3`);
  if (errors.length) report.bad.push(...errors.map(e => 'page error: ' + e));
  await browser.close();
  console.log(`Drills: ${report.n} checked (${Object.entries(report.counts).map(([k, v]) => v + ' ' + k).join(', ')}), one of each type answered in the page`);
  if (report.bad.length) { console.log(report.bad.join('\n')); process.exit(1); }
})();
