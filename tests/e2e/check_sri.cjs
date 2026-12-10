// The Python runners we serve from assets/vendor (self-hosted since Phase 2 B4) run only if they are exactly the files
// we expect (audit finding LR-SEC-003), and nothing is fetched from jsDelivr any more.
// Since Phase 2B the page checks every runner file's SHA-384 (src/js/04r-runframe.js PY_SRI, and build.py's value for
// the frame's engine) before handing it to the sandboxed runner frame. Serves a tampered copy of each and checks that
// the site refuses it, nothing of it runs, and the learner is told:
//   1. Skulpt (skulpt.min.js, skulpt-stdlib.js) and the frame's engine (assets/run/engine.*.js): Practice says the
//      Python runner could not load, and the frame never starts Python;
//   2. each of Pyodide's five files (the Important 150 judge): the judge refuses to start and says why.
// The untampered files are used by every other suite (check_problems, check_i150, check_sandbox, ...), so this one only
// needs the tampered cases.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const S = require('./lib/site.cjs');

const ROOT = S.ROOT;

async function tampered(browser, pattern, name, extra) {
  const ctx = await browser.newContext();
  await S.routeSite(ctx, 'https://lr.test');
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  let served = 0;
  await ctx.route(pattern, r => {
    const p = decodeURIComponent(new URL(r.request().url()).pathname), f = path.join(ROOT, p);
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    let body = fs.readFileSync(f);
    if (path.basename(f) === name) { body = Buffer.concat([body, Buffer.from(extra || '\n/* changed */')]); served++; }
    r.fulfill({ body, contentType: S.TYPES[path.extname(f)] || 'application/octet-stream' });
  });
  const page = await ctx.newPage();
  const asked = [];
  page.on('request', q => { if (/jsdelivr/.test(q.url())) asked.push(q.url()); });
  return { ctx, page, asked, served: () => served };
}

(async () => {
  const browser = await chromium.launch();
  const bad = [];
  const engine = fs.readdirSync(path.join(ROOT, 'assets', 'run')).find(f => /^engine\.[0-9a-f]+\.js$/.test(f));

  // 1. Skulpt's two files and the frame's engine, each with one extra byte
  for (const [dir, name] of [['skulpt-1.2.0', 'skulpt.min.js'], ['skulpt-1.2.0', 'skulpt-stdlib.js'], ['run', engine]]) {
    const pattern = dir === 'run' ? 'https://lr.test/assets/run/*' : `https://lr.test/assets/vendor/${dir}/*`;
    const T = await tampered(browser, pattern, name);
    await T.page.goto('https://lr.test/');
    await S.loadAll(T.page);
    await T.page.evaluate(() => { window.__p = {get pr(){ return pr; }, openProblem, PROBLEMS, run: () => prRunTests('submit')}; });
    const out = await T.page.evaluate(async () => {
      const P = window.__p, pb = Object.values(P.PROBLEMS)[0][0];
      P.openProblem(pb.id);
      try { await P.run(); } catch (e) { return { threw: String(e && e.message || e), ready: pyIsReady(), sk: typeof window.Sk }; }
      return { text: document.body.innerText, ready: pyIsReady(), sk: typeof window.Sk };
    });
    if (out.ready || out.sk !== 'undefined') bad.push(`a changed ${name} was run`);
    const said = (out.threw || '') + (out.text || '');
    if (!/Could not load the Python runner/.test(said)) bad.push(`a refused ${name} does not tell the learner the runner could not load`);
    if (!/does not match its integrity hash/.test(said)) bad.push(`a refused ${name} was not refused for its hash (was it blocked for another reason?)`);
    if (T.served() < 1) bad.push(`the changed ${name} was never served (the check did not test anything)`);
    if (T.asked.length) bad.push('the site still asked jsDelivr for ' + T.asked[0]);
    await T.ctx.close();
  }

  // 2. each of Pyodide's files with one extra byte
  for (const name of ['pyodide.js', 'pyodide.asm.js', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) {
    const T = await tampered(browser, 'https://lr.test/assets/vendor/pyodide-0.29.5/**', name);
    await T.page.goto('https://lr.test/#/dsa/150'); await T.page.waitForSelector('.ix-rows');
    const r = await T.page.evaluate(async () => { const p = window.LR_I150.problems[0]; try { return await window.LR_I150.judge(p, p.py, p.tests); } catch (e) { return { load: String(e && e.message || e) }; } });
    if (!r.load || !/does not match its integrity hash: refused/.test(r.load)) bad.push(`a changed ${name} was not refused with a clear message: ` + JSON.stringify(r).slice(0, 200));
    if ((r.results || []).length) bad.push(`the judge ran tests with a changed ${name}`);
    if (await T.page.evaluate(() => !!window.LR_I150 && !!lrMod('i150').ivJ.w)) bad.push(`the judge started with a changed ${name}`);
    if (T.served() < 1) bad.push(`the changed ${name} was never served`);
    await T.ctx.close();
  }

  await browser.close();
  if (bad.length) { console.log(bad.join('\n')); console.log(`integrity: ${bad.length} problems`); process.exit(1); }
  console.log('integrity: a changed Skulpt file, runner engine or Pyodide file is refused, nothing of it runs, and the learner is told');
})().catch(e => { console.error(e); process.exit(1); });
