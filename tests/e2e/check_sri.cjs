// The Python runners we serve from assets/vendor (self-hosted since Phase 2 B4) run only if they are exactly the files
// we expect (audit finding LR-SEC-003), and nothing is fetched from jsDelivr any more.
// Serves a tampered copy of each and checks that the site refuses it and says so:
//   1. Skulpt (the Python stepper and practice runner): the browser's Subresource Integrity check blocks it;
//   2. pyodide.js (the Important 150 judge, in a worker): the worker checks the SHA-384 itself and refuses it.
// The untampered files are used by every other suite (check_problems, check_i150, ...), so this one only
// needs the tampered case.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = require('./lib/site.cjs').ROOT;
const SK = path.join(ROOT, 'assets/vendor/skulpt-1.2.0'), PYO = path.join(ROOT, 'assets/vendor/pyodide-0.29.5');

(async () => {
  const browser = await chromium.launch();
  const bad = [];

  // 1. Skulpt with one extra byte
  {
    const ctx = await browser.newContext();
    await require('./lib/site.cjs').routeSite(ctx, 'https://lr.test');
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await ctx.route('https://lr.test/assets/vendor/skulpt-1.2.0/*', r => {
      const body = fs.readFileSync(path.join(SK, r.request().url().split('/').pop()), 'utf8') + '\n/* changed */';
      r.fulfill({ body, contentType: 'application/javascript' });
    });
    const page = await ctx.newPage();
    page.on('request', q => { if (/jsdelivr/.test(q.url())) bad.push('the site still asked jsDelivr for ' + q.url()); });
    const console_ = []; page.on('console', m => console_.push(m.text()));
    await page.goto('https://lr.test/');
    await require('./lib/site.cjs').loadAll(page);
    await page.evaluate(() => { window.__p = {get pr(){ return pr; }, openProblem, PROBLEMS, run: () => prRunTests('submit')}; });
    const out = await page.evaluate(async () => {
      const P = window.__p, pb = Object.values(P.PROBLEMS)[0][0];
      P.openProblem(pb.id);
      try { await P.run(); } catch (e) { return { threw: String(e && e.message || e), sk: typeof window.Sk }; }
      return { text: document.body.innerText, sk: typeof window.Sk };
    });
    if (out.sk !== 'undefined') bad.push('a changed Skulpt file was run');
    const said = (out.threw || '') + (out.text || '');
    if (!/Could not load the Python runner/.test(said)) bad.push('a refused Skulpt file does not tell the learner the runner could not load');
    if (!console_.some(t => /integrity/i.test(t))) bad.push('the browser did not report an integrity failure for Skulpt (was the file blocked for another reason?)');
    await ctx.close();
  }

  // 2. pyodide.js with one extra byte
  {
    const ctx = await browser.newContext();
    await require('./lib/site.cjs').routeSite(ctx, 'https://lr.test');
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    let served = 0;
    await ctx.route('https://lr.test/assets/vendor/pyodide-0.29.5/**', r => {
      const name = new URL(r.request().url()).pathname.split('/').pop(), f = path.join(PYO, name);
      if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
      let body = fs.readFileSync(f);
      if (name === 'pyodide.js') body = Buffer.concat([body, Buffer.from('\n/* changed */')]);
      served++;
      r.fulfill({ body, contentType: 'text/javascript' });
    });
    const page = await ctx.newPage();
    page.on('request', q => { if (/jsdelivr/.test(q.url())) bad.push('the site still asked jsDelivr for ' + q.url()); });
    await page.goto('https://lr.test/#/dsa/150'); await page.waitForSelector('.ix-rows');
    const r = await page.evaluate(async () => { const p = window.LR_I150.problems[0]; try { return await window.LR_I150.judge(p, p.py, p.tests); } catch (e) { return { load: String(e && e.message || e) }; } });
    if (!r.load || !/not the expected file/.test(r.load)) bad.push('a changed pyodide.js was not refused with a clear message: ' + JSON.stringify(r).slice(0, 200));
    if (served !== 1) bad.push(`after refusing pyodide.js, ${served - 1} more Pyodide files were downloaded`);
    await ctx.close();
  }

  await browser.close();
  if (bad.length) { console.log(bad.join('\n')); console.log(`integrity: ${bad.length} problems`); process.exit(1); }
  console.log('integrity: a changed Skulpt or pyodide.js is refused, nothing of it runs, and the learner is told');
})().catch(e => { console.error(e); process.exit(1); });
