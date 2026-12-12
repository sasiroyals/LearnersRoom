// SQL lessons open on a run recorded from the real engine, and the engine starts only when the learner edits (owner's
// choice, 2026-12-10; Phase 2 B12: the SQL lesson page fetched and started the 4.8 MB engine at open and scored 33).
// 1. Opening a lesson fetches no engine file (assets/vendor/pglite-*), shows the recorded run and says so on the badge.
// 2. Opening "Your SQL" fetches the engine; typing starts it; Run builds the run live and the badge says so.
// 3. A lesson whose saved SQL is the learner's own runs live at open.
// 4. On a phone, with motion on (the steps play by themselves), the stage does not push the caption and controls
//    around, on a slow phone too: layout shift with no input under 0.1 over the first 10 s (B12 measured 0.26 when the stage arrived late
//    and again at each step).
// 5. Every recorded run is what the engine builds today: each lesson run live (window.LR_SQL_LIVE) equals its recorded
//    run with numbers masked (transaction ids and timings come from the run that made them). RUNS=0 skips this part.
const { chromium } = require('playwright');
const { serve, context } = require('./lib/site.cjs');
const { liveRun, openLive } = require('../../tools/record_sql_runs.cjs');
const ENGINE = /\/assets\/vendor\/pglite-/;
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
(async () => {
  const site = await serve(), browser = await chromium.launch();
  try {
    const ctx = await context(browser, { viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage(), errs = [], engine = [];
    page.on('pageerror', e => errs.push(e.message));
    page.on('request', r => { if (ENGINE.test(r.url())) engine.push(r.url()); });
    const id = 'where';
    await page.goto(site.base + '/#/sql/learn/' + id);
    await page.waitForFunction(id => typeof sqx !== 'undefined' && sqx.player && sqx.player.C.id === id && sqx.player.run && !sqx.player.busy, id, { timeout: 60000 });
    await page.waitForTimeout(1500);
    const s1 = await page.evaluate(() => ({ rec: sqx.player.recorded, badge: document.querySelector('#sq-player .sq-badge').textContent, steps: sqx.player.run.steps.length,
      canvas: document.querySelector('#sq-player .sq-canvas').textContent.trim().length }));
    console.log('lesson open:', JSON.stringify(s1), 'engine files:', engine.length);
    ok(engine.length === 0, `opening a lesson fetches no engine file (${engine.map(u => u.split('/').pop()).join(' ') || 'none'})`);
    ok(s1.rec === true && /Recorded on real PostgreSQL/.test(s1.badge), 'the lesson shows its recorded run and the badge says so');
    ok(s1.steps > 1 && s1.canvas > 20, 'the recorded run has steps and draws the stage');

    await page.click('#sq-player [data-a="edit"]');
    await page.waitForFunction(() => performance.getEntriesByType('resource').some(e => /pglite-.*\/index\.js/.test(e.name)), null, { timeout: 30000 });
    ok(true, 'opening "Your SQL" fetches the engine');
    const ta = page.locator('#sq-player .sq-form textarea');
    await ta.fill((await ta.inputValue()).replace(/;\s*$/, '') + '\nLIMIT 2;');
    await page.click('#sq-player .sq-form button[type="submit"]');
    await page.waitForFunction(() => !sqx.player.recorded && !sqx.player.busy && sqx.player.run && /LIMIT 2/.test(sqx.player.sql), null, { timeout: 120000 });
    const s2 = await page.evaluate(() => ({ badge: document.querySelector('#sq-player .sq-badge').textContent, err: document.querySelector('#sq-player .ds-err').hidden ? '' : document.querySelector('#sq-player .ds-err').textContent }));
    ok(/^Real PostgreSQL$/.test(s2.badge.trim()) && !s2.err, `Run builds the run live on the engine (badge "${s2.badge.trim()}"${s2.err ? ', error ' + s2.err : ''})`);

    const page2 = await ctx.newPage(), engine2 = [];   // the saved SQL above is the learner's own now
    page2.on('request', r => { if (ENGINE.test(r.url())) engine2.push(r.url()); });
    await page2.goto(site.base + '/#/sql/learn/' + id);
    // while the engine starts, the step bar is there with no steps yet: its slider still has values (axe aria-required-attr)
    await page2.waitForSelector('#sq-player .lr-seg');
    const sl = await page2.evaluate(() => { const e = document.querySelector('#sq-player .lr-seg'); return { now: e.getAttribute('aria-valuenow'), max: e.getAttribute('aria-valuemax'), run: !!(sqx.player && sqx.player.run) }; });
    ok(sl.now !== null && sl.max !== null, `the step slider has values before the steps are built (now ${sl.now}, max ${sl.max}${sl.run ? ', steps already built' : ''})`);
    await page2.waitForFunction(id => typeof sqx !== 'undefined' && sqx.player && sqx.player.C.id === id && sqx.player.run && !sqx.player.busy, id, { timeout: 120000 });
    ok(await page2.evaluate(() => !sqx.player.recorded && /LIMIT 2/.test(sqx.player.sql)) && engine2.length > 0, "a lesson with the learner's own SQL runs live at open");
    ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
    await ctx.close();

    {
      const cx = await browser.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
      await cx.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
      await cx.addInitScript(() => { window.__cls = []; new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) window.__cls.push([Math.round(performance.now()), e.value, e.sources.map(x => x.node && (x.node.className || x.node.nodeName)).join(' ')]); })).observe({ type: 'layout-shift', buffered: true }); });
      // a slow phone: the recorded run's bundle arrives 800 ms after the lesson's code, and the CPU runs 4x slower
      await cx.route(/\/b\/sql-r\d/, async r => { await new Promise(ok => setTimeout(ok, 800)); return r.fallback(); });
      const pg = await cx.newPage();
      const cdp = await cx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await pg.goto(site.base + '/#/sql/learn/aggregates');
      await pg.waitForFunction(() => typeof sqx !== 'undefined' && sqx.player && sqx.player.run, null, { timeout: 60000 });
      await pg.evaluate(() => { if (!sqx.player.play) sqx.player.start(); });   // the lesson waits for Play (LR2-EDU-008)
      await pg.waitForTimeout(10000);
      const sh = await pg.evaluate(() => ({ sum: window.__cls.reduce((a, e) => a + e[1], 0), list: window.__cls.slice(0, 6), step: sqx.player.i }));
      ok(sh.step > 0 && sh.sum < 0.1, `phone, steps playing: layout shift ${sh.sum.toFixed(3)} by step ${sh.step + 1}` + (sh.sum >= 0.1 ? ' ' + JSON.stringify(sh.list) : ''));
      await cx.close();
    }

    if (process.env.RUNS !== '0') {
      const fs = require('fs'), path = require('path');
      const { ctx: c2, page: p, errs: e2 } = await openLive(browser, site.base);
      const ids = await p.evaluate(() => SQL_ORDER), mask = s => JSON.stringify(s).replace(/\d+(\.\d+)?/g, '#');
      const bad = [], missing = [];
      for (const lid of ids) {
        const f = path.join(__dirname, '../../content/sql/runs', lid + '.json');
        if (!fs.existsSync(f)) { missing.push(lid); continue; }
        const rec = JSON.parse(fs.readFileSync(f, 'utf8')).run, live = await liveRun(p, lid);
        if (mask(rec) !== mask(live)) bad.push(lid);
      }
      ok(!missing.length, `every lesson has a recorded run (${ids.length - missing.length} of ${ids.length}${missing.length ? '; missing ' + missing.join(' ') : ''})`);
      ok(!bad.length, `every recorded run is what the engine builds today${bad.length ? '; differ: ' + bad.join(' ') + ' (run node tools/record_sql_runs.cjs)' : ''}`);
      ok(!e2.length, 'no page errors while running every lesson live');
      await c2.close();
    }
  } finally { await browser.close(); site.close(); }
  console.log(fails ? `${fails} check(s) failed` : 'all SQL recorded-run checks passed');
  process.exit(fails ? 1 : 0);
})();
