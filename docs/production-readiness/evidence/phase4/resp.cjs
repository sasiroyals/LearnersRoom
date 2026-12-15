// Desktop responsiveness: node resp.cjs <base> <out> ; RESP_VP=1440x900 RESP_RUNS=3
// Per experience: Event Timing duration (click -> next paint, INP's measure) for 10 presses of Next, then 6 s of Play:
// frame intervals (rAF) and long animation frames (>50 ms). Unthrottled desktop Chromium.
const { chromium } = require('playwright'); const fs = require('fs');
const [, , BASE, OUT] = process.argv; const [W, H] = (process.env.RESP_VP || '1440x900').split('x').map(Number);
const RUNS = +process.env.RESP_RUNS || 3;
const EXP = (process.env.RESP_EXP ? JSON.parse(fs.readFileSync(process.env.RESP_EXP)) : [
  ['course', '#/learn/py/py-print'], ['java', '#/learn/java/java-hello'],
  ['dsa', '#/dsa/learn/binary-search'], ['dsa2', '#/dsa/learn/merge-sort'], ['sd', '#/system-design/url-shortener'], ['sd2', '#/system-design/caching'],
  ['aisd', '#/ai-system-design/ai-request-path'], ['sql', '#/sql/learn/what-is-a-database'], ['nosql', '#/nosql/why-nosql'],
  ['ml', '#/learnml/linear-algebra'], ['llm', '#/llms/what-is-nlp'], ['i150', '#/dsa/150/pair-for-target']]);
const pct = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null; };
(async () => {
  const br = await chromium.launch(); const R = {};
  for (const [name, hash] of EXP) {
    const r = R[name] = { next: [], nextMax: [], fps: [], laf: [], lafMax: [], errors: [] , note: null };
    for (let run = 0; run < RUNS; run++) {
      const ctx = await br.newContext({ viewport: { width: W, height: H } }); await ctx.route(/fonts\.(googleapis|gstatic)\.com/, x => x.abort());
      const p = await ctx.newPage(); if (process.env.RESP_CPU) { const c = await ctx.newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: +process.env.RESP_CPU }); } p.on('pageerror', e => r.errors.push(String(e).slice(0, 200)));
      await p.addInitScript(() => { window.__ev = []; window.__laf = [];
        new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.name === 'click' || e.name === 'pointerup' || e.name === 'pointerdown') window.__ev.push([e.name, e.duration, e.interactionId]); }).observe({ type: 'event', durationThreshold: 16, buffered: true });
        try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__laf.push([e.startTime, e.duration, e.blockingDuration]); }).observe({ type: 'long-animation-frame', buffered: true }); } catch (e) {} });
      await p.goto(BASE + '/' + hash);
      const bar = p.locator('.lr-steps:visible').first();
      try { await bar.waitFor({ timeout: 30000 }); } catch (e) { r.note = 'no step bar'; await ctx.close(); continue; }
      await p.waitForTimeout(2500);
      const nx = bar.locator('[data-s="next"]');
      for (let i = 0; i < 10; i++) {
        if (!(await nx.isEnabled().catch(() => false))) break;
        // the guess gate (DSA "what happens next?") may open: dismiss by its own skip if present
        const g = p.locator('.lr-guess:visible button').first(); if (await g.count()) { await g.click().catch(() => {}); await p.waitForTimeout(300); }
        await p.evaluate(() => { window.__ev = []; });
        await nx.click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(400);
        const ev = await p.evaluate(() => window.__ev); const by = {}; for (const [n, d, id] of ev) by[id] = Math.max(by[id] || 0, d);
        const d = Math.max(0, ...Object.values(by)); r.next.push(d); // 0 = under the 16 ms threshold
      }
      // Play for 6 s from the start
      const rs = bar.locator('[data-s="restart"]'); if (await rs.isEnabled().catch(() => false)) await rs.click().catch(() => {});
      const pl = bar.locator('[data-s="play"]');
      if (await pl.count()) {
        await p.evaluate(() => { window.__laf = []; window.__fr = []; let last = performance.now(); const f = t => { window.__fr.push(t - last); last = t; if (window.__fr.length < 2000) requestAnimationFrame(f); }; requestAnimationFrame(f); });
        await pl.click().catch(() => {}); await p.waitForTimeout(6000);
        const { fr, laf } = await p.evaluate(() => ({ fr: window.__fr.splice(0), laf: window.__laf.splice(0) }));
        const secs = fr.reduce((a, b) => a + b, 0) / 1000; r.fps.push(Math.round(fr.length / secs)); r.laf.push(laf.filter(x => x[1] > 50).length); r.lafMax.push(Math.round(Math.max(0, ...laf.map(x => x[1]))));
        r.slow = (r.slow || 0) + fr.filter(x => x > 34).length;
      }
      await ctx.close();
    }
    const s = { nextP50: Math.round(pct(r.next, .5)), nextP90: Math.round(pct(r.next, .9)), nextMax: Math.round(Math.max(0, ...r.next)), over100: r.next.filter(x => x > 100).length, n: r.next.length, fps: r.fps, longFrames: r.laf, longestFrame: r.lafMax, framesOver34ms: r.slow, errors: r.errors.length, note: r.note };
    r.summary = s; console.log(name.padEnd(8), JSON.stringify(s)); fs.writeFileSync(OUT, JSON.stringify(R, null, 1));
  }
  await br.close();
})();
