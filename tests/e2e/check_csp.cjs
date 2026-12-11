// Phase 2 B4 (LR-SEC-003): the live site's report-only content policy (infra/aws/learnersroom-hosting.yaml) reports
// nothing while every section opens and every engine runs: Skulpt (Python in lessons and practice) and Pyodide (the
// Important 150 judge), both in the sandboxed runner frame since Phase 2B (so the page's policy has no 'unsafe-eval'),
// PGlite (SQL), and the ML and LLM pages. Any violation fails the suite.
// LR_CSP=1 makes every suite send the policy (run_all.cjs --csp); this one runs it on purpose.
process.env.LR_CSP = '1';
process.env.LR_CSP_LOG = process.env.LR_CSP_LOG || `/tmp/lr-csp-${process.pid}.log`;
const fs = require('fs');
const { chromium } = require('playwright');
const site = require('./lib/site.cjs');

const ROUTES = ['#/', '#/learn/py', '#/learn/py/py-alias', '#/learn/java', '#/practice', '#/practice/py', '#/practice/sql',
  '#/system-design/concepts', '#/system-design/url-shortener', '#/system-design/evolution', '#/ai-system-design',
  '#/dsa', '#/dsa/learn/binary-search', '#/dsa/150', '#/dsa/play', '#/interview', '#/drills', '#/plan', '#/tony',
  '#/build', '#/sql', '#/nosql', '#/databases', '#/learnml', '#/llms', '#/credits', '#/login'];

(async () => {
  try { fs.unlinkSync(site.CSP_LOG); } catch (e) {}
  const s = await site.serve();
  const browser = await chromium.launch();
  const ctx = await site.context(browser, { viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  await page.goto(s.base + '/');
  const settle = () => page.waitForFunction(() => !document.body.classList.contains('lr-fetching'), null, { timeout: 30000 }).catch(() => {});
  for (const r of ROUTES) {
    await page.evaluate(h => { location.hash = h; }, r);
    await settle();
    await page.waitForTimeout(700);
  }
  const ran = {};
  const run = async (name, fn) => {
    try { ran[name] = await page.evaluate(fn); } catch (e) { ran[name] = 'FAILED ' + String(e).slice(0, 200); }
    await page.waitForTimeout(500);
  };
  // Skulpt: a practice problem's tests (Skulpt compiles the learner's Python to JavaScript)
  await run('skulpt', async () => {
    await lrNeed('course');
    const id = Object.values(PROBLEMS)[0][0].id;
    openProblem(id);
    await new Promise(r => setTimeout(r, 300));
    await prRunTests('submit');
    return 'ran ' + id;
  });
  // Pyodide: the Important 150 judge runs the reference answer in its worker
  await run('pyodide', async () => {
    await lrNeed('i150');
    const p = I150[0];
    await lrNeed(p._b);   // the problem's own bundle brings its answer and tests (Phase 2B)
    const r = await ivJudge(p, p.py, p.tests.slice(0, 2));
    return JSON.stringify(r).slice(0, 60);
  });
  // PGlite: one query in the SQL lab
  await run('pglite', async () => {
    await lrNeed('sql');
    return String(await window.LR_SQL.lab('', async db => (await db.query('select 41 + 1 as x')).rows[0].x));
  });
  await page.waitForTimeout(1000);
  // the listener works: an inline script the policy does not allow is reported (and only that one is expected)
  const before = fs.existsSync(site.CSP_LOG) ? fs.readFileSync(site.CSP_LOG, 'utf8') : '';
  await page.evaluate(() => { const x = document.createElement('script'); x.textContent = 'window.__probe = 1'; document.body.appendChild(x); });
  await page.waitForTimeout(500);
  const after = fs.existsSync(site.CSP_LOG) ? fs.readFileSync(site.CSP_LOG, 'utf8') : '';
  const probe = after.slice(before.length);
  fs.writeFileSync(site.CSP_LOG, before);
  await browser.close();
  s.close();

  const bad = [];
  if (!/script-src-elem/.test(probe)) bad.push('the violation listener missed a planted inline script: ' + probe);
  for (const [k, v] of Object.entries(ran)) if (/^FAILED/.test(String(v))) bad.push(`engine ${k}: ${v}`);
  if (String(ran.pglite) !== '42') bad.push(`PGlite answered ${ran.pglite}`);
  const lines = fs.existsSync(site.CSP_LOG) ? fs.readFileSync(site.CSP_LOG, 'utf8').trim().split('\n').filter(Boolean) : [];
  for (const l of lines) bad.push('violation ' + l);
  for (const e of errors) bad.push('page error ' + e);
  console.log(`${ROUTES.length} sections opened; engines: ${JSON.stringify(ran)}`);
  if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
  console.log('report-only policy: 0 violations');
})().catch(e => { console.error(e); process.exit(1); });
