// The timed problem ("Interview mode", Drills under Interview) shows its clock and locks hints for the first half.
// Before Phase 2 two files declared ivLeft(): 22-drills.js (seconds left on the clock) and 29-i150.js (draws a problem's
// left column). In one shared scope the second replaced the first, so the clock read "NaN:NaN" and hints never locked.
// tools/check_modules.cjs now refuses a name declared twice; this checks the learner-facing result.
const { chromium } = require('playwright');
const { serve, context } = require('./lib/site.cjs');
(async () => {
  const bad = [];
  const { base, close } = await serve();
  const browser = await chromium.launch();
  const page = await (await context(browser, { viewport: { width: 1440, height: 900 } })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.goto(base + '/#/drills'); await page.waitForSelector('#dr-interview');
  await page.click('#dr-interview'); await page.waitForSelector('#iv-bar .iv-t', { timeout: 10000 }).catch(() => bad.push('no interview clock on the problem'));
  await page.waitForTimeout(1200);
  const s = await page.evaluate(() => ({
    clock: (document.querySelector('#iv-bar .iv-t') || {}).textContent,
    hints: (document.querySelector('#pr-desc [data-dtab="hints"]') || {}).disabled,
    sol: (document.querySelector('#pr-desc [data-dtab="sol"]') || {}).disabled,
    at: location.hash,
  }));
  if (!/^(30:00|29:5\d)$/.test(s.clock || '')) bad.push(`the clock reads "${s.clock}", wanted 30:00 or 29:5x`);
  if (s.hints !== true || s.sol !== true) bad.push(`hints/solution tabs are not locked in the first half (hints disabled=${s.hints}, solution disabled=${s.sol})`);
  if (!/^#\/practice\/py\//.test(s.at)) bad.push(`the timed problem opened ${s.at}`);
  if (errs.length) bad.push('page errors: ' + errs.slice(0, 3).join(' | '));
  await browser.close(); close();
  if (bad.length) { console.log(bad.length + ' problem(s):\n  ' + bad.join('\n  ')); process.exit(1); }
  console.log(`check_interview_mode: OK (clock ${s.clock}, hints and solution locked)`);
})();
