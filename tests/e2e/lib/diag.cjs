// Failure evidence for browser suites (Phase 2B mandatory addition 12). Loaded with node --require when run_all.cjs
// runs a failed suite again for diagnosis (LR_DIAG_DIR set): every browser context the suite opens records a Playwright
// trace (screenshots and DOM snapshots, open with `npx playwright show-trace <file>`), and every page's console
// messages, page errors and failed requests go to <dir>/console.log. Traces are written when the context or browser
// closes, and also when run_all stops a suite that ran over its time (SIGTERM before SIGKILL).
// Nothing here changes what a suite checks.
const fs = require('fs');
const path = require('path');

const DIR = process.env.LR_DIAG_DIR;
if (DIR) {
  fs.mkdirSync(DIR, { recursive: true });
  const pw = require('playwright');
  const LOG = path.join(DIR, 'console.log');
  const note = line => { try { fs.appendFileSync(LOG, `${new Date().toISOString()} ${line}\n`); } catch (e) {} };
  const open = new Set();
  let n = 0;
  const stop = async c => {
    if (!open.has(c)) return;
    open.delete(c);
    try { await c.tracing.stop({ path: path.join(DIR, `trace-${c.__lrDiag}.zip`) }); } catch (e) { note(`trace ${c.__lrDiag} not saved: ${e.message}`); }
  };
  const watchPage = (p, id) => {
    p.on('console', m => note(`[ctx ${id}] console.${m.type()} ${m.text().slice(0, 500)}`));
    p.on('pageerror', e => note(`[ctx ${id}] PAGE ERROR ${String(e).slice(0, 800)}`));
    p.on('requestfailed', r => note(`[ctx ${id}] request failed ${r.url().slice(0, 200)} ${r.failure() && r.failure().errorText}`));
  };
  const wrapContext = async c => {
    c.__lrDiag = ++n;
    try { await c.tracing.start({ screenshots: true, snapshots: true, title: path.basename(process.argv[1] || '') }); open.add(c); } catch (e) { note(`trace ${n} not started: ${e.message}`); }
    c.pages().forEach(p => watchPage(p, c.__lrDiag));
    c.on('page', p => watchPage(p, c.__lrDiag));
    const close = c.close.bind(c);
    c.close = async (...a) => { await stop(c); return close(...a); };
    return c;
  };
  const wrapBrowser = b => {
    const newContext = b.newContext.bind(b), close = b.close.bind(b);
    b.newContext = async (...a) => wrapContext(await newContext(...a));
    b.newPage = async (...a) => { const c = await b.newContext(...a), p = await c.newPage(); const pc = p.close.bind(p); p.close = async (...x) => { await pc(...x); await c.close(); }; return p; };
    b.close = async (...a) => { for (const c of [...open]) await stop(c); return close(...a); };
    return b;
  };
  for (const k of ['chromium', 'firefox', 'webkit']) {
    const t = pw[k], launch = t.launch.bind(t);
    t.launch = async (...a) => wrapBrowser(await launch(...a));
  }
  process.on('SIGTERM', async () => { note('stopped by run_all (time limit): saving traces'); for (const c of [...open]) await stop(c); process.exit(124); });
}
