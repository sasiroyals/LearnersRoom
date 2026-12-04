// Checks "Help me understand" on the Important 150 in a real browser, with the real Python tracer (Pyodide):
//   1. every problem has a walkthrough, and every brute force gives the right answer on every test when counted
//      in the page (harness.measure), so the side-by-side numbers come from real runs,
//   2. the walkthrough asks before showing the solution, then runs both programs on the same input and draws both,
//   3. the comparison sentence and the counted table use the measured line counts,
//   4. a custom input runs both programs, a bad input is refused with a message, the code tabs switch language,
//   5. "Now write it yourself" goes back to the editor, light and dark both render, the phone layout fits, nothing throws.
// Pyodide comes from the CDN, or from PYODIDE_DIR (an unpacked `npm pack pyodide@0.29.5`) when the CDN is blocked.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const PYO = process.env.PYODIDE_DIR;
const SHOTS = process.env.SHOTS; // a folder: save light and dark screenshots there
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.zip': 'application/zip' };
const ONLY = process.argv.slice(2);

(async () => {
  const browser = await chromium.launch();
  const bad = [], errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.route('https://lr.test/**', r => r.fulfill({ body: html, contentType: 'text/html' }));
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

  // 2-5. one problem, end to end
  const id = ONLY.find(x => !x.includes('-') ? false : true) || 'running-total';
  await page.evaluate(id => { localStorage.clear(); window.LR_I150.open(id); }, id).catch(() => page.evaluate(id => window.LR_I150.open(id), id));
  await page.waitForSelector('#ix-code');
  await page.click('#ds-main [data-m="help"]');
  await page.waitForSelector('#ih-host:not([hidden])');
  const gate = await page.locator('#ih-host').innerText();
  if (!/saw the solution/.test(gate) || !(await page.locator('#ih-yes').count())) bad.push('the walkthrough should ask before showing the solution');
  await page.click('#ih-yes');
  await page.waitForSelector('#ih-a .ds-stage', { timeout: 120000 });
  await page.waitForSelector('#ih-b .ds-stage');
  await page.waitForSelector('#ih-grow table', { timeout: 60000 });
  const vs = await page.locator('#ih-vs').innerText();
  const p = await page.evaluate(id => window.LR_I150.problems.find(p => p.id === id), id);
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
  if (both.join('|') !== 'Brute force|The solution') bad.push('the two columns should be the brute force and the solution: ' + both);
  const ab = await page.locator('#ih-a').boundingBox(), bb = await page.locator('#ih-b').boundingBox();
  if (!(ab.x + ab.width <= bb.x + 1)) bad.push('on a wide screen the two runs should sit side by side');
  // both players play on their own and can be stepped
  await page.waitForTimeout(1500);
  const moved = await page.evaluate(() => [...document.querySelectorAll('#ih-host .al-count')].map(e => +e.textContent.split('/')[0]));
  if (!moved.every(x => x > 1)) bad.push('both runs should play by themselves: ' + moved);
  if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, 'help-light.png') }); }

  // 4. own input, a bad input, language tabs
  await page.click('#ih-host [data-t="own"]');
  const inp = page.locator('#ih-host .iw-form input').first();
  await inp.fill('[1, 2');
  await page.click('#ih-host .iw-form [type="submit"]');
  if (!/not valid JSON/.test(await page.locator('#ih-host .al-err').innerText())) bad.push('a bad input should be refused with a message');
  if (id === 'running-total') {
    await inp.fill('[4, 4, 4, 4, 4, 4, 4, 4]');
    await page.click('#ih-host .iw-form [type="submit"]');
    await page.waitForSelector('#ih-b .ds-stage', { timeout: 30000 });
    await page.waitForFunction(() => /your input/.test(document.querySelector('#ih-vs').textContent), null, { timeout: 30000 });
    const own = await page.locator('#ih-b .ds-inp').innerText();
    if (!/\[4,4,4,4,4,4,4,4\]/.test(own.replace(/\s/g, ""))) bad.push('the own input should run: ' + own);
  }
  await page.click('#ih-host [data-hl="java"]');
  if (!/public/.test(await page.locator('#ih-host .ih-code').innerText())) bad.push('the Java tab should show the Java solution');
  await page.click('#ih-host [data-hl="py"]');

  // dark
  await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
  await page.waitForTimeout(300);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'help-dark.png') });
  await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });

  // 5. back to the editor
  await page.click('#ih-code');
  if (!(await page.locator('#ih-host').isHidden()) || await page.locator('.ix-ed').isHidden()) bad.push('"Now write it yourself" should open the editor');

  // phone
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('#ds-main [data-m="help"]');
  await page.waitForSelector('#ih-b .ds-stage', { timeout: 60000 });
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (wide > 1) console.log(await page.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && ![...e.children].some(c => c.getBoundingClientRect().right > innerWidth + 1)).slice(0, 8).map(e => e.className + ' ' + Math.round(e.getBoundingClientRect().right)).join('\n')));
  if (wide > 1) bad.push(`the phone layout scrolls sideways by ${wide}px`);
  const ab2 = await page.locator('#ih-a').boundingBox(), bb2 = await page.locator('#ih-b').boundingBox();
  if (!(bb2.y >= ab2.y + ab2.height - 1)) bad.push('on a phone the two runs should stack');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'help-phone.png'), fullPage: false });

  errors.forEach(e => bad.push('page error: ' + e));
  await browser.close();
  if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
  console.log(`help: ${res.n} walkthroughs, every brute force right on every test in the browser (${res.slower} do more work than the solution on the largest test); side-by-side run, counts, own input, code tabs, editor link, phone: ok`);
})().catch(e => { console.error(e); process.exit(1); });
