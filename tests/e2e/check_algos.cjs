// Checks every algorithm visualizer in a real browser:
//   1. its Python, run in Skulpt as students run it, prints exactly what the visualizer says it prints,
//      for the example input and for random inputs,
//   2. every step points at a real line and draws without an error,
//   3. the page opens, plays and steps from its address.
// Set SKULPT_DIR to a folder holding skulpt.min.js and skulpt-stdlib.js to run offline.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8')
    .replace('window.LR_ALGO = {', 'window.LR_ALGO = {runPy, ');
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  if (process.env.SKULPT_DIR) {
    await page.route(/cdn\.jsdelivr\.net\/npm\/skulpt@1\.2\.0\/dist\/(.*)/, r =>
      r.fulfill({ path: path.join(process.env.SKULPT_DIR, r.request().url().split('/').pop()), contentType: 'application/javascript' }));
  }
  await page.route('https://fonts.googleapis.com/**', r => r.abort());
  await page.setContent(html);
  const report = await page.evaluate(async () => {
    const X = window.LR_ALGO, bad = [];
    let runs = 0, steps = 0;
    for (const A of X.ALGOS) {
      const ins = [{}];
      for (let k = 0; k < 6; k++) ins.push(A.rand());
      for (const raw of ins) {
        const P = X.parse(A, raw);
        if (P.err) { bad.push(`${A.id}: input ${JSON.stringify(raw)} rejected: ${P.err}`); continue; }
        const R = X.trace(A, P.I);
        const py = await X.runPy(X.program(A, P.I));
        runs++;
        if (py.error) { bad.push(`${A.id}: Python failed on ${JSON.stringify(raw)}: ${py.error}`); continue; }
        if (py.out.trim() !== R.out) bad.push(`${A.id}: ${JSON.stringify(raw)} Python printed ${JSON.stringify(py.out.trim())}, visualizer says ${JSON.stringify(R.out)}`);
        R.steps.forEach((s, i) => {
          steps++;
          if (!(s.line >= 1 && s.line <= A.lines.length)) bad.push(`${A.id}: step ${i} has no line`);
          try { const h = A.view(s.view); if (!h || h.includes('undefined') || h.includes('NaN')) bad.push(`${A.id}: step ${i} draws ${h.includes('NaN') ? 'NaN' : 'undefined'}`); }
          catch (e) { bad.push(`${A.id}: step ${i} view throws ${e.message}`); }
        });
      }
    }
    return { bad, runs, steps, n: X.ALGOS.length };
  });
  /* the page itself: open by address, play, step, and change the input */
  for (const id of ['binary-search', 'graph-bfs']) {
    await page.evaluate(h => { location.hash = h; }, '#/algorithms/' + id);
    await page.waitForSelector('#al-canvas .al-cells, #al-canvas svg');
    await page.click('#al-fw'); await page.click('#al-fw');
    const c = await page.textContent('#al-count');
    if (!c.startsWith('3 /')) report.bad.push(`${id}: stepping forward shows ${c}`);
    await page.click('#al-play'); await page.waitForTimeout(1200); await page.click('#al-play');
    const c2 = await page.textContent('#al-count');
    if (c2 === c) report.bad.push(`${id}: play did not advance`);
  }
  await page.fill('#al-form input[name="start"]', 'Z'); await page.click('#al-form button[type="submit"]');
  if (await page.isHidden('#al-err')) report.bad.push('graph-bfs: a start that is not in the graph was accepted');
  if (errors.length) report.bad.push(...errors.map(e => 'page error: ' + e));
  await browser.close();
  console.log(`Algorithms: ${report.n} visualizers, ${report.runs} Python runs matched, ${report.steps} steps drawn`);
  if (report.bad.length) { console.log(report.bad.slice(0, 40).join('\n')); process.exit(1); }
})();
