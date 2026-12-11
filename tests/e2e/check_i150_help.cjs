// Checks the on-request comparison on the Important 150 in a real browser, with the real Python tracer (Pyodide):
//   1. every problem's brute force (shown as a closed section in Understand Optimal) gives the right answer on every
//      test when counted in the page (harness.measure),
//   2. no mode shows a side-by-side comparison by default,
//   3. a correct but slower answer is counted against ours, and the comparison opens only when the learner asks:
//      both programs run on the same input, and the sentence and the table use the measured line counts,
//   4. the brute force is a closed section with its code, not a simulation; light and dark render; the phone stacks.
// Pyodide comes from the CDN, or from PYODIDE_DIR (an unpacked `npm pack pyodide@0.29.5`) when the CDN is blocked.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const PYO = process.env.PYODIDE_DIR;
const SHOTS = process.env.SHOTS; // a folder: save light and dark screenshots there
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.zip': 'application/zip' };
const ONLY = process.argv.slice(2);

(async () => {
  const browser = await chromium.launch();
  const bad = [], errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await require('./lib/site.cjs').routeSite(ctx, 'https://lr.test');
  await ctx.route('https://fonts.googleapis.com/**', r => r.abort());
  await ctx.route('https://fonts.gstatic.com/**', r => r.abort());
  if (PYO) await ctx.route('https://cdn.jsdelivr.net/npm/pyodide@0.29.5/**', r => {
    const f = path.join(PYO, new URL(r.request().url()).pathname.split('/').pop());
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream', headers: { 'access-control-allow-origin': '*' } });
  });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('https://lr.test/#/dsa/150');
  await page.waitForSelector('.ix-rows');
  await page.evaluate(() => lrNeed('i150-p'));   // every problem's help (Phase 2B: one bundle per problem, i150-p brings them all)

  // 1. every walkthrough's brute force, counted in the browser
  const res = await page.evaluate(async only => {
    const out = { missing: [], wrong: [], slower: 0, n: 0 };
    for (const p of window.LR_I150.problems) {
      if (only.length && !only.includes(p.id) && !only.includes(p.topic)) continue;
      out.n++;
      if (!p.help) { out.missing.push(p.id); continue; }
      const a = await window.LR_I150.help.measure(p, p.help.brute), b = await window.LR_I150.help.measure(p, p.py);
      const slow = p.help.slow || [];
      if (a.load || a.limit || !a.rows || a.rows.some((r, i) => slow.includes(i) ? r.err !== 'did not finish' : (r.err || r.ok !== true))) { out.wrong.push(`${p.id}: ${a.load || (a.limit ? 'time limit' : JSON.stringify((a.rows || []).find((r, i) => !slow.includes(i) && (r.err || r.ok !== true))))}`); continue; }
      const big = (rows) => rows.reduce((m, r) => r.n > m.n ? r : m, rows[0]);
      if (big(a.rows).lines >= big(b.rows).lines) out.slower++;
    }
    return out;
  }, ONLY);
  res.missing.forEach(id => bad.push(`${id}: no Help me understand walkthrough`));
  res.wrong.forEach(x => bad.push('brute force fails in the browser: ' + x));

  // 2-5. one problem, end to end: no comparison until the learner asks for it
  const id = ONLY.find(x => x.includes('-')) || 'best-trade';
  await page.evaluate(id => { localStorage.clear(); window.LR_I150.open(id, 'solve'); }, id);
  await page.waitForSelector('#ix-code');
  for (const m of ['problem', 'solve', 'mine', 'optimal']) {
    await page.click('#ix-mt-' + m);
    await page.waitForTimeout(300);
    if (await page.locator('.ih-two, #ih-host').count()) bad.push(`${m}: the side-by-side comparison must not show by default`);
  }
  const p = await page.evaluate(id => window.LR_I150.problems.find(p => p.id === id), id);
  // a correct answer that does more work than ours: the brute force, written by the learner
  await page.click('#ix-mt-solve');
  await page.fill('#ix-code', p.help.brute);
  await page.click('#ix-sub');
  await page.waitForSelector('.ix-rh:not(:has(.ix-spin))', { timeout: 60000 });
  await page.waitForSelector('#ix-waste .ix-eff', { timeout: 60000 });
  if (await page.locator('#ix-cmp').count()) {
    await page.click('#ix-cmp');
  } else {   // the work was close enough that no comparison was suggested; it can still be asked for from Visualize My Code
    await page.click('#ix-mt-mine');
    await page.waitForFunction(() => window.LR_I150.watch.state.P, null, { timeout: 60000 });
    await page.evaluate(() => window.LR_I150.watch.state.P.act('last'));
    await page.click('.iw-end [data-cmp]');
  }
  await page.waitForSelector('#ih-a .ds-stage', { timeout: 120000 });
  await page.waitForSelector('#ih-b .ds-stage');
  await page.waitForSelector('#ih-grow table', { timeout: 60000 });
  if (!(await page.evaluate(id => JSON.parse(localStorage.getItem('lr.i150.' + id) || '{}').saw, id))) bad.push('opening the comparison should be noted in progress');
  const vs = await page.locator('#ih-vs').innerText();
  const counts = await page.evaluate(async p => {
    const [a, w] = p.tests[0].split(' -> ').map(s => JSON.parse(s));
    const ra = await window.LR_I150.watch.trace(p, p.help.brute, a, w), rb = await window.LR_I150.watch.trace(p, p.py, a, w);
    return [ra.counts.lines, rb.counts.lines];
  }, p);
  const said = (vs.match(/[\d,]+/g) || []).map(x => +x.replace(/,/g, ''));
  if (!(said.includes(counts[0]) && said.includes(counts[1]))) bad.push(`the comparison should quote the measured lines ${counts}: "${vs}"`);
  const trs = await page.locator('#ih-grow tbody tr').count();
  if (trs !== p.tests.length) bad.push(`the counted table has ${trs} rows for ${p.tests.length} tests`);
  if (await page.locator('#ih-grow .bad').count()) bad.push('the counted table marks a wrong answer');
  if (!(await page.evaluate(() => window.LR_I150.problems.length) === 150)) bad.push('not 150 problems');
  const both = await page.evaluate(() => [...document.querySelectorAll('#ih-host .ih-colh b')].map(b => b.textContent));
  if (both.join('|') !== 'Your code|Our solution') bad.push('the two columns should be your code and our solution: ' + both);
  const ab = await page.locator('#ih-a').boundingBox(), bb = await page.locator('#ih-b').boundingBox();
  if (!(ab.x + ab.width <= bb.x + 1)) bad.push('on a wide screen the two runs should sit side by side');
  await page.waitForTimeout(1500);
  const moved = await page.evaluate(() => [...document.querySelectorAll('#ih-host .lr-steps')].map(e => +e.dataset.k));
  if (!moved.every(x => x > 1)) bad.push('both runs should play by themselves: ' + moved);
  if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, 'compare-light.png') }); }
  await page.click('#ix-cmpback');
  await page.waitForFunction(() => document.querySelector('#iw-host') && !document.querySelector('#ih-host'), null, { timeout: 30000 });

  // the brute force in Understand Optimal: a closed section with its code, never a second simulation
  await page.click('#ix-mt-optimal');
  await page.click('[data-o="cost"]');
  await page.waitForSelector('.ix-brute');
  if (await page.locator('.ix-brute[open]').count()) bad.push('the brute force section should start closed');
  await page.click('.ix-brute summary');
  if (!(await page.locator('.ix-brute .ix-sol').count())) bad.push('the brute force section should show its code');
  if (await page.locator('.ix-opt .ds-stage').count() > 0 && await page.locator('.ix-brute .ds-stage').count()) bad.push('the brute force must not be a simulation');

  // dark
  await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
  await page.waitForTimeout(300);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'optimal-dark.png') });
  await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });

  // phone: the comparison stacks
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => { window.LR_I150.state.compare = true; });
  await page.click('#ix-mt-mine');
  await page.waitForSelector('#ih-b .ds-stage', { timeout: 60000 });
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (wide > 1) bad.push(`the phone layout scrolls sideways by ${wide}px`);
  const ab2 = await page.locator('#ih-a').boundingBox(), bb2 = await page.locator('#ih-b').boundingBox();
  if (!(bb2.y >= ab2.y + ab2.height - 1)) bad.push('on a phone the two runs should stack');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'compare-phone.png'), fullPage: false });

  errors.forEach(e => bad.push('page error: ' + e));
  await browser.close();
  if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
  console.log(`compare: ${res.n} brute-force answers right on every test they can finish in the browser (${res.slower} do more work than ours on the largest test); no comparison by default, the comparison on request with measured counts, the closed brute-force section and the phone layout: ok`);
})().catch(e => { console.error(e); process.exit(1); });
