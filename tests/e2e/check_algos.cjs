// Checks every DSA simulation in a real browser (tests/e2e/check_dsa.cjs also checks them against real Python and Java):
//   1. its Python, run in Skulpt as students run it, prints exactly what the visualizer says it prints,
//      for the example input and for random inputs,
//   2. every step points at a real line and draws without an error,
//   3. the playground player opens, plays and steps from its address.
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
      r.fulfill({ path: path.join(process.env.SKULPT_DIR, r.request().url().split('/').pop()), contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } }));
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
  /* the player itself: open by address in the playground, step, play, and reject a bad input */
  for (const id of ['binary-search', 'graph-bfs']) {
    await page.evaluate(h => { location.hash = h; }, '#/dsa/play/' + id);
    await page.waitForSelector('#dsp-player .ds-canvas .al-cells, #dsp-player .ds-canvas svg');
    await page.click('#dsp-player .lr-steps [data-s="next"]'); await page.click('#dsp-player .lr-steps [data-s="next"]');
    const c = await page.evaluate(() => ((e => e ? e.dataset.k + ' / ' + e.dataset.n : '')(document.querySelector('#dsp-player .lr-steps'))));
    if (!c.trim().startsWith('3 /')) report.bad.push(`${id}: stepping forward shows ${c}`);
    /* a step holds for up to 2.6 s while its tokens fly (dsDwell), so wait a little longer than that */
    await page.click('#dsp-player .lr-steps [data-s="play"]'); await page.waitForTimeout(2800); await page.click('#dsp-player .lr-steps [data-s="play"]');
    const c2 = await page.evaluate(() => ((e => e ? e.dataset.k + ' / ' + e.dataset.n : '')(document.querySelector('#dsp-player .lr-steps'))));
    if (c2 === c) report.bad.push(`${id}: play did not advance`);
  }
  await page.click('#dsp-player [data-a="edit"]');
  await page.fill('#dsp-player .al-form input[name="start"]', 'Z'); await page.click('#dsp-player .al-form button[type="submit"]');
  if (await page.isHidden('#dsp-player .al-err')) report.bad.push('graph-bfs: a start that is not in the graph was accepted');
  /* the sorting race: every lane must end sorted, its work must equal the counters of a fresh trace, and the
     finishing order must follow the work */
  for (const kind of ['random', 'reversed', 'sorted']) {
    await page.evaluate(h => { location.hash = h; }, '#/dsa/play/sorts');
    await page.waitForSelector('.sr-lane');
    await page.click(`.sr [data-kind="${kind}"]`); await page.click('.sr [data-sp="4"]'); await page.click('#sr-go');
    await page.waitForFunction(() => window.LR_SORTRACE.state.lanes.every(L => L.place), null, { timeout: 120000 });
    const r = await page.evaluate(() => { const R = window.LR_SORTRACE, sr = R.state;
      return sr.lanes.map(L => { const fresh = window.LR_ALGO.trace(L.A, { nums: [...sr.nums] }), last = fresh.steps[fresh.steps.length - 1];
        return { id: L.id, total: L.total, fresh: R.work(last.c), place: L.place, out: L.run.out, want: '[' + [...sr.nums].sort((a, b) => a - b).join(', ') + ']' }; }); });
    for (const x of r) {
      if (x.out !== x.want) report.bad.push(`sorting race ${kind}: ${x.id} printed ${x.out}, not ${x.want}`);
      if (x.total !== x.fresh) report.bad.push(`sorting race ${kind}: ${x.id} shows ${x.total} work but its trace counts ${x.fresh}`);
    }
    for (const x of r) for (const y of r) if (x.total < y.total && x.place > y.place) report.bad.push(`sorting race ${kind}: ${x.id} did less work than ${y.id} but finished later`);
  }
  if (errors.length) report.bad.push(...errors.map(e => 'page error: ' + e));
  await browser.close();
  console.log(`Algorithms: ${report.n} visualizers, ${report.runs} Python runs matched, ${report.steps} steps drawn`);
  if (report.bad.length) { console.log(report.bad.slice(0, 40).join('\n')); process.exit(1); }
})();
