// Visibility sweep on a phone (audit finding LR2-VIS-003). For lessons in every stepped module, at 390x844 with
// the page at its opening scroll position, the active code line, the step's explanation, the picture and the Next
// control must be fully on screen together (fixed header and tab bar excluded) on >= 95% of steps.
// See lib/sweep.cjs for SWEEP=full, SWEEP_EVERY, SWEEP_ONLY and SWEEP_OUT.
const { chromium } = require('playwright');
const { serve, context } = require('./lib/site.cjs');
const { sweep, table } = require('./lib/sweep.cjs');
const { report } = require('./lib/cases.cjs');

(async () => {
  const site = await serve();
  const browser = await chromium.launch();
  const bad = [], cases = [];
  let checked = 0;
  const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
  const res = await sweep(browser, site.base, phone, context);
  console.log(table(res, '\n390x844 (page at its opening scroll position)'));
  for (const { summary: s } of res) {
    checked += 3;
    if (!s.states) cases.push({ key: `phone | ${s.module} | steps walked` }), bad.push(`${s.module} phone: no steps walked`);
    if (s.pctAll < 95) cases.push({ key: `phone | ${s.module} | essentials visible` }), bad.push(`${s.module} phone: essentials visible together on ${s.pctAll}% of steps (target 95%)`);
    if (s.errors) cases.push({ key: `phone | ${s.module} | no page errors` }), bad.push(`${s.module} phone: ${s.errors} page errors`);
  }
  await browser.close(); site.close();
  report(cases, checked);
  if (bad.length) { console.log(bad.join('\n')); console.log(`visibility sweep (phone): ${bad.length} problems`); process.exitCode = 1; return; }   // not exit(): it would cut the case list off in a pipe
  console.log('visibility sweep (phone): every module meets the target at 390x844');
})().catch(e => { console.error(e); process.exit(1); });
