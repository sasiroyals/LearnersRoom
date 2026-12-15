const { chromium } = require('playwright');
(async () => { const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  await p.addInitScript(() => { window.__lt = []; new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push(Math.round(e.duration)); }).observe({ type: 'longtask' }); });
  await p.goto(process.argv[2] + '/#/sql/learn/select'); await p.waitForFunction(() => window.LR_SQL, null, { timeout: 30000 }); await p.waitForTimeout(4000);
  for (let i = 0; i < 6; i++) {
    await p.evaluate(() => window.__lt = []);
    const t = await p.evaluate(async lab => { const t0 = performance.now(); const q = 'SELECT 6 * 7 AS answer';
      if (lab) await window.LR_SQL.lab('CREATE TABLE t (x int);', db => window.LR_SQL.run(db, q)); else { const db = await window.LR_SQL.play(); await window.LR_SQL.run(db, q); } return Math.round(performance.now() - t0); }, i % 2 === 1);
    await p.waitForTimeout(300);
    const same = await p.evaluate(async lab => { const t0 = performance.now(); if (lab) await window.LR_SQL.lab('CREATE TABLE t (x int);', db => window.LR_SQL.run(db, 'SELECT 1')); else { const db = await window.LR_SQL.play(); await window.LR_SQL.run(db, 'SELECT 1'); } return Math.round(performance.now() - t0); }, i % 2 === 1);
    console.log(i % 2 ? 'lab ' : 'play', 'switch', t, 'ms; same engine again', same, 'ms; long tasks', JSON.stringify(await p.evaluate(() => window.__lt)));
  }
  await br.close(); })();
