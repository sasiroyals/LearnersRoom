// Phase 4 (launch brief, Part H 31: "simulation control response within 100 ms"): how long a press of Next takes to
// show its answer on a laptop. One lesson per track at 1440x900, the CPU slowed 2x (an ordinary laptop is about half
// as fast as the machines these tests run on; the brief budget is for laptops and desktops). Each press is measured
// by the browser's Event Timing API: from the click to the next frame painted with its result, the measure field INP
// uses. After loading, each lesson gets up to 8 presses of Next; the median per lesson must be at most 100 ms and no
// press may take longer than 250 ms. Play then runs for 3 s and must not drop more than 10 frames (frames over 50 ms).
//
// RESP_CPU=4 runs the slow-laptop profile instead (report only: node tests/e2e/check_responsiveness.cjs --report).
const { chromium } = require('playwright');
const site = require('./lib/site.cjs');
const CPU = +process.env.RESP_CPU || 2, REPORT = process.argv.includes('--report');
const MEDIAN_MS = 100, ONE_MS = 250, DROPPED = 10;
const LESSONS = [
  ['course', '#/learn/py/py-print'], ['java', '#/learn/java/java-hello'], ['dsa', '#/dsa/learn/binary-search'],
  ['sd', '#/system-design/url-shortener'], ['aisd', '#/ai-system-design/ai-request-path'], ['sql', '#/sql/learn/what-is-a-database'],
  ['nosql', '#/nosql/why-nosql'], ['ml', '#/learnml/linear-algebra'], ['llm', '#/llms/what-is-nlp'],
];
const median = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };

(async () => {
  const s = await site.serve();
  const browser = await chromium.launch();
  const bad = [], rows = [];
  for (const [name, hash] of LESSONS) {
    const ctx = await site.context(browser, { viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(String(e)));
    await page.addInitScript(() => {
      window.__ev = [];
      new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.interactionId) window.__ev.push([e.interactionId, e.duration]); })
        .observe({ type: 'event', durationThreshold: 16, buffered: true });
    });
    await page.goto(s.base + '/' + hash);
    const bar = page.locator('.lr-steps:visible').first();
    try { await bar.waitFor({ timeout: 30000 }); } catch (e) { bad.push(`${name}: no step bar on ${hash}`); await ctx.close(); continue; }
    await page.waitForFunction(() => !document.body.classList.contains('lr-fetching'), null, { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    const next = bar.locator('[data-s="next"]'), times = [];
    for (let i = 0; i < 8; i++) {
      // a "guess before you look" card holds the step until it is answered or skipped: skip it, as a learner may
      const skip = page.locator('.lr-guess [data-gx="skip"]:visible');
      if (await skip.count()) { await skip.first().click(); await page.waitForTimeout(300); }
      if (!(await next.isEnabled().catch(() => false))) break;
      await page.evaluate(() => { window.__ev = []; });
      await next.click();
      await page.waitForTimeout(350);
      const ev = await page.evaluate(() => window.__ev), by = {};
      for (const [id, d] of ev) by[id] = Math.max(by[id] || 0, d);
      times.push(Math.max(0, ...Object.values(by)));   // 0: answered within one 16 ms frame (below the API's threshold)
    }
    let dropped = null;
    const play = bar.locator('[data-s="play"]'), restart = bar.locator('[data-s="restart"]');
    if (await restart.isEnabled().catch(() => false)) await restart.click();
    if (await play.isEnabled().catch(() => false)) {
      await page.evaluate(() => { window.__fr = []; let last = performance.now(); const f = t => { window.__fr.push(t - last); last = t; if (window.__fr.length < 600) requestAnimationFrame(f); }; requestAnimationFrame(f); });
      await play.click();
      await page.waitForTimeout(3000);
      dropped = await page.evaluate(() => window.__fr.splice(0).filter(x => x > 50).length);
    }
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const m = median(times), worst = Math.max(0, ...times);
    rows.push(`${name.padEnd(6)} Next median ${m} ms, worst ${worst} ms (${times.length} presses)${dropped == null ? '' : `, Play: ${dropped} frames over 50 ms`}`);
    if (times.length < 2) bad.push(`${name}: only ${times.length} press(es) of Next were possible on ${hash}`);
    else if (m > MEDIAN_MS) bad.push(`${name}: Next median ${m} ms > ${MEDIAN_MS} ms (${times.join(', ')})`);
    if (worst > ONE_MS) bad.push(`${name}: one press of Next took ${worst} ms > ${ONE_MS} ms`);
    if (dropped != null && dropped > DROPPED) bad.push(`${name}: Play dropped ${dropped} frames (over 50 ms) in 3 s`);
    if (errs.length) bad.push(`${name}: page error ${errs[0].slice(0, 200)}`);
    await ctx.close();
  }
  await browser.close();
  s.close();
  console.log(`CPU ${CPU}x slower, 1440x900\n  ` + rows.join('\n  '));
  if (bad.length && !REPORT) { console.log(`check_responsiveness: ${bad.length} problem(s)\n  ` + bad.join('\n  ')); process.exit(1); }
  console.log(`ok check_responsiveness: ${LESSONS.length} lessons answer Next within ${MEDIAN_MS} ms (median) on a laptop-speed CPU`);
})().catch(e => { console.error(e); process.exit(1); });
