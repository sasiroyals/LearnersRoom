// The visibility sweep (tests/e2e/lib/sweep.cjs) at the six viewports of the Phase 2B brief, for the Phase 3 backlog:
// for each viewport and module, the share of steps whose essentials (Next, explanation, picture, active line) are on
// screen together at the page's opening scroll position. Measures only; the pass/fail suites stay
// check_sweep_desktop.cjs (1440x900, 1280x800) and check_sweep_phone.cjs (390x844) with their exact case lists.
//   node tools/sweep_viewports.cjs [out.json]      (SWEEP=full, SWEEP_EVERY, SWEEP_ONLY as in lib/sweep.cjs)
const { chromium } = require('playwright');
const fs = require('fs');
const { serve, context } = require('../tests/e2e/lib/site.cjs');
const { sweep, table } = require('../tests/e2e/lib/sweep.cjs');

const VIEWPORTS = [[1920, 1080], [1440, 900], [1280, 800], [768, 1024], [390, 844], [320, 568]];
(async () => {
  const site = await serve();
  const browser = await chromium.launch();
  const all = {};
  for (const [w, h] of VIEWPORTS) {
    const phone = w < 700;
    const res = await sweep(browser, site.base, { viewport: { width: w, height: h }, deviceScaleFactor: 1, ...(phone ? { isMobile: true, hasTouch: true } : {}) }, context);
    console.log(table(res, `\n${w}x${h} (page at its opening scroll position)`));
    all[`${w}x${h}`] = res.map(r => r.summary);
  }
  await browser.close(); site.close();
  if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(all, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
