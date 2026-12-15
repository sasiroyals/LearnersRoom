const { chromium } = require('playwright');
(async () => { const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 1440, height: 900 } }); await ctx.route(/fonts\.(googleapis|gstatic)\.com/, x => x.abort());
  const p = await ctx.newPage(); const B = process.argv[2];
  await p.addInitScript(() => { window.__lt = []; new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push(Math.round(e.duration)); }).observe({ type: 'longtask' });
    try { window.__laf = []; new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.duration > 120) window.__laf.push({ d: Math.round(e.duration), s: (e.scripts || []).sort((a, b) => b.duration - a.duration).slice(0, 2).map(x => `${Math.round(x.duration)} ${x.invokerType} ${x.invoker} ${(x.sourceURL || '').split('/').pop().slice(0, 30)} ${x.sourceFunctionName}`) }); }).observe({ type: 'long-animation-frame' }); } catch (e) {} });
  await p.goto(B + '/#/'); await p.waitForFunction(() => typeof window.lrNeed === 'function'); await p.waitForTimeout(2000);
  const step = async (name, fn) => { await p.evaluate(() => { window.__lt = []; window.__laf = []; }); await fn(); await p.waitForTimeout(600); const r = await p.evaluate(() => ({ lt: window.__lt, laf: window.__laf })); console.log(name.padEnd(28), JSON.stringify(r.lt), r.laf.length ? JSON.stringify(r.laf) : ''); };
  const go = h => p.evaluate(x => { location.hash = x; }, h);
  for (let c = 0; c < 3; c++) {
    await step('course page', async () => { await go('#/learn/py/py-print'); await p.waitForTimeout(900); });
    await step('python run', async () => { await p.evaluate(() => window.runPy('total = 0\nfor i in range(2000):\n    total += i\nprint(total)\n')); });
    await step('sql page', async () => { await go('#/sql/learn/select'); await p.waitForTimeout(900); });
    await step(c % 2 ? 'sql lab' : 'sql play', async () => { await p.evaluate(async lab => { const q = 'SELECT 6 * 7'; if (lab) return window.LR_SQL.lab('CREATE TABLE t (x int);', db => window.LR_SQL.run(db, q)); const db = await window.LR_SQL.play(); return window.LR_SQL.run(db, q); }, c % 2 === 1); });
    await step('tony page', async () => { await go('#/tony'); await p.waitForTimeout(1500); });
    await step('tony ask', async () => { const n = await p.locator('.cx-m.ai').count(); await p.fill('#cx-text', ['what is a hash table', 'explain consistent hashing', 'what is overfitting'][c]); await p.press('#cx-text', 'Enter'); await p.waitForFunction(k => document.querySelectorAll('.cx-m.ai:not(.live)').length > k, n, { timeout: 20000 }); });
    for (const h of ['#/dsa/150/pair-for-target', '#/build/c/url-shortener', '#/interview/py', '#/practice/py/banner', '#/java', '#/']) await step(h, async () => { await go(h); await p.waitForTimeout(900); });
  }
  await br.close(); })();
