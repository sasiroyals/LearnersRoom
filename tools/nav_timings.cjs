// B12 navigation numbers on the split build, served compressed by tools/serve_dist.py:
//   cold deep link: transfer (encoded bytes, all requests) and time to the page's main element,
//   first switch from an idle Home into each track: incremental transfer and time, desktop (no throttle) and
//   phone (Lighthouse's slow 4G: 150 ms RTT, 1.6 Mbit/s down, 4x CPU), warm switch (second visit, same tab).
// median of 5 with range.  node tools/nav_timings.cjs <base> <out.json>   (Phase 2 B12 script; Phase 2B adds Java, the
// Architecture Playground, AI System Design and the mock interview)
const { chromium } = require('playwright');
const [, , BASE = 'http://127.0.0.1:8714', OUT = '/tmp/report/nav.json'] = process.argv;
const ROUTES = [['course', '#/learn/py/py-print', '#co-fw'], ['dsa', '#/dsa/learn/binary-search', '#dsa .lr-steps'], ['i150', '#/dsa/150/pair-for-target', '#dsa'],
  ['sd', '#/system-design/url-shortener', '#sd-canvas .sd-svg'], ['sql', '#/sql/learn/what-is-a-database', '#sql'], ['nosql', '#/nosql/why-nosql', '#nosql'],
  ['ml', '#/learnml/linear-algebra', '#learnml'], ['llm', '#/llms/what-is-nlp', '#llms'], ['interview', '#/interview', '#interview'], ['tony', '#/tony', '#cx-text'], ['practice', '#/practice', '#practice'],
  ['java', '#/learn/java/java-hello', '#co-fw'], ['build', '#/build/c/url-shortener', '#build svg'], ['aisd', '#/ai-system-design/ai-request-path', '#sd-canvas .sd-svg'], ['mock', '#/interview/py/mock', '#cx-start']];
const med = a => { const s = a.filter(x => x != null).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
const rng = a => { const s = a.filter(x => x != null); return s.length ? [Math.min(...s), Math.max(...s)] : null; };
async function session(browser, phone) {
  const ctx = await browser.newContext(phone ? { viewport: { width: 412, height: 823 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1.75 } : { viewport: { width: 1350, height: 940 } });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable');
  if (phone) { await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8 * 0.9, uploadThroughput: 750e3 / 8 * 0.9 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
  let bytes = 0, lastChange = Date.now();
  const open = new Set();
  cdp.on('Network.requestWillBeSent', e => { if (!/^https?:/.test(e.request.url)) return; open.add(e.requestId); lastChange = Date.now(); });
  cdp.on('Network.loadingFinished', e => { bytes += e.encodedDataLength; open.delete(e.requestId); lastChange = Date.now(); });
  cdp.on('Network.loadingFailed', e => { open.delete(e.requestId); lastChange = Date.now(); });
  // a 404 whose body the page never reads (config/accounts.json while accounts are off) never "finishes" in CDP
  cdp.on('Network.responseReceived', e => { if (e.response.status >= 400) { open.delete(e.requestId); lastChange = Date.now(); } });
  // quiet: no request in flight for 1 s (capped at 20 s); Home's live system never lets 'networkidle' settle on its own terms
  const quiet = async () => { const t0 = Date.now(); while (Date.now() - t0 < 20000) { if (open.size === 0 && Date.now() - lastChange > 1000) return; await new Promise(r => setTimeout(r, 100)); } };
  return { ctx, p, quiet, take: () => { const b = bytes; bytes = 0; return b; } };
}
const shown = (p, sel, t0) => p.evaluate(async ([s, lim]) => { const t0 = performance.now(); return await new Promise(ok => { const f = () => { const e = document.querySelector(s); if (e && e.getClientRects().length) return ok(true); if (performance.now() - t0 > lim) return ok(false); requestAnimationFrame(f); }; f(); }); }, [sel, 60000]);
(async () => {
  const browser = await chromium.launch(), R = {};
  for (const phone of [false, true].filter(p => !process.env.NAV_PHONE || String(p) === process.env.NAV_PHONE)) {
    const tag = phone ? 'phone' : 'desktop';
    for (const [name, hash, sel] of [['home', '', '.modes'], ...ROUTES].filter(r => !process.env.NAV_ONLY || process.env.NAV_ONLY.split(',').includes(r[0]))) {
      const r = R[`${tag}:${name}`] = { coldKB: [], coldMs: [], switchKB: [], switchMs: [], warmMs: [] };
      for (let run = 0; run < 5; run++) {
        // cold deep link
        let s = await session(browser, phone);
        let t = Date.now(); await s.p.goto(BASE + '/' + hash, { waitUntil: 'commit' });
        await shown(s.p, sel); r.coldMs.push(Date.now() - t);
        await s.quiet(); r.coldKB.push(Math.round(s.take() / 1024));
        await s.ctx.close();
        if (!hash) continue;
        // first switch from an idle Home, then away and back (warm)
        s = await session(browser, phone);
        await s.p.goto(BASE + '/'); await s.quiet(); await s.p.waitForTimeout(1500); s.take();
        t = Date.now(); await s.p.evaluate(h => { location.hash = h; }, hash); const ok = await shown(s.p, sel); r.switchMs.push(ok ? Date.now() - t : null);
        await s.quiet(); r.switchKB.push(Math.round(s.take() / 1024));
        await s.p.evaluate(() => { location.hash = '#/'; }); await s.p.waitForTimeout(800);
        t = Date.now(); await s.p.evaluate(h => { location.hash = h; }, hash); await shown(s.p, sel); r.warmMs.push(Date.now() - t);
        await s.ctx.close();
      }
      console.log(tag, name, JSON.stringify(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, med(v)]))));
    }
  }
  const sum = {}; for (const [k, v] of Object.entries(R)) sum[k] = Object.fromEntries(Object.entries(v).filter(([, a]) => a.length).map(([m, a]) => [m, { median: med(a), range: rng(a) }]));
  require('fs').writeFileSync(OUT, JSON.stringify({ raw: R, summary: sum }, null, 1));
  await browser.close();
})();
