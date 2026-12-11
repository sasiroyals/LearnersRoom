// A long learning session in one tab (Phase 2B mandatory addition 6). A learner moves between every track for a long
// time without reloading: lessons in each track, Important 150, the Playground, Tony, the interview; runs their own
// Python again and again, queries SQL again and again (switching between the Playground database and a lesson's
// scratch database), starts and stops simulations, asks Tony, and leaves pages while they are still loading.
// At the end a profile switch happens in the middle of a Python run.
//
// Each cycle visits every route below once. After each cycle the tab goes to the home page, waits, forces garbage
// collection and samples: JS heap used, DOM nodes, event listeners, documents, frames, workers, live intervals and
// timeouts the page set, WebAssembly memories alive, requests still open, long tasks so far.
// Passes when, comparing the median of the last three samples with the median of the first three after warm-up:
//   JS heap grew by at most 10% + 8 MB, DOM nodes and event listeners by at most 10%, and frames, workers,
//   WebAssembly memories and live intervals did not grow; no request stayed open at a sample; no page error; every
//   Python run and SQL query in the loop returned its answer; after the profile switch the old run's output does not
//   appear and the new profile has none of the old one's work; the last Python runs and SQL queries take at most
//   2x + 300 ms of the first ones. Also, over all samples after warm-up, the least-squares
//   growth per cycle is at most 100 DOM nodes, 20 event listeners and 1 MB of JS heap.
// Options: LONG_MIN=60 (run for this many minutes; default: CYCLES), CYCLES=6 (default), ROWS=1 (print every sample).
const { chromium } = require('playwright');
const fs = require('fs');
const { serve, context } = require('./lib/site.cjs');

const LONG_MIN = +(process.env.LONG_MIN || 0), CYCLES = +(process.env.CYCLES || 6), WARM = 1;
const ROUTES = ['#/learn/py/py-print', '#/dsa/learn/binary-search', '#/dsa/150/pair-for-target', '#/system-design/url-shortener',
  '#/system-design/caching', '#/sql/learn/select', '#/nosql/why-nosql', '#/learnml/linear-regression', '#/llms/attention',
  '#/build/c/url-shortener', '#/tony', '#/interview/py', '#/practice/py/banner', '#/ai-system-design/ai-request-path', '#/java'];
const med = a => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };

/* live intervals and timeouts the page set, long tasks, and WebAssembly memories (held weakly, as check_sql_memory) */
const PROBE = () => {
  const iv = new Set(), to = new Set(), sI = setInterval, cI = clearInterval, sT = setTimeout, cT = clearTimeout;
  window.setInterval = function(...a){ const id = sI.apply(this, a); iv.add(id); return id; };
  window.clearInterval = function(id){ iv.delete(id); return cI.call(this, id); };
  window.setTimeout = function(f, ...a){ let id; const g = typeof f === 'function' ? function(...x){ to.delete(id); return f.apply(this, x); } : f; id = sT.call(this, g, ...a); to.add(id); return id; };
  window.clearTimeout = function(id){ to.delete(id); return cT.call(this, id); };
  const mems = [], M = WebAssembly.Memory;
  WebAssembly.Memory = function(...a){ const m = new M(...a); mems.push(new WeakRef(m)); return m; }; WebAssembly.Memory.prototype = M.prototype;
  const keep = r => { try { Object.values((r.instance || r).exports || {}).forEach(v => { if (v instanceof M) mems.push(new WeakRef(v)); }); } catch (e) {} return r; };
  const inst = WebAssembly.instantiate, instS = WebAssembly.instantiateStreaming;
  WebAssembly.instantiate = (...a) => inst(...a).then(keep);
  if (instS) WebAssembly.instantiateStreaming = (...a) => instS(...a).then(keep);
  let lt = 0, ltMs = 0;
  try { new PerformanceObserver(l => l.getEntries().forEach(e => { lt++; ltMs += e.duration; })).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  window.__lrProbe = () => ({ intervals: iv.size, timeouts: to.size, wasm: mems.filter(r => r.deref()).length, longTasks: lt, longMs: Math.round(ltMs) });
};

(async () => {
  const site = await serve();
  const browser = await chromium.launch();
  const ctx = await context(browser, { viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(PROBE);
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  const bad = [], errors = [], open = new Set();
  page.on('pageerror', e => errors.push(String(e)));
  page.on('request', r => open.add(r)); page.on('requestfinished', r => open.delete(r)); page.on('requestfailed', r => open.delete(r));
  /* never waitForSelector here: the element handle it returns stays alive (a DevTools global handle) and keeps the
     whole old page alive with it, which looks exactly like a leak in the site */
  const go = h => page.evaluate(x => { location.hash = x; }, h);
  const settle = ms => page.waitForTimeout(ms);
  const sample = async () => {
    await go('#/'); await page.locator('#home, .home, main').first().waitFor({ timeout: 15000 }).catch(() => {}); await settle(1500);
    await cdp.send('HeapProfiler.collectGarbage'); await settle(300);
    const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
    const p = await page.evaluate(() => window.__lrProbe());
    return { heapMB: +(m.JSHeapUsedSize / 1048576).toFixed(1), nodes: m.Nodes, listeners: m.JSEventListeners, docs: m.Documents, frames: page.frames().length,
      workers: page.workers().length, open: [...open].filter(r => !/\.woff2?$/.test(r.url())).length, ...p };
  };

  await page.goto(site.base + '/#/');
  await page.waitForFunction(() => window.LR_BUNDLES !== undefined && typeof window.lrNeed === 'function');
  const S = [], t0 = Date.now(); let cycle = 0, switches = 0, runs = 0, queries = 0, asks = 0, left = 0, sims = 0; const pyMs = [], sqlMs = [];
  const more = () => LONG_MIN ? Date.now() - t0 < LONG_MIN * 60000 : cycle < CYCLES;
  while (more()) {
    for (const [i, h] of ROUTES.entries()) {
      /* every third route: leave it while it is still loading, then come back */
      if (i % 3 === 2) { await go(h); await settle(40); await go(ROUTES[(i + 5) % ROUTES.length]); await settle(40); left++; }
      await go(h); switches++;
      await settle(h === '#/tony' ? 1500 : 900);
      if (h.startsWith('#/learn/py/')) {
        const t = Date.now(); const out = await page.evaluate(() => window.runPy('total = 0\nfor i in range(2000):\n    total += i\nprint(total)\n')).catch(e => 'ERR ' + e.message); pyMs.push(Date.now() - t);
        runs++; if (!/1999000/.test(JSON.stringify(out))) bad.push(`cycle ${cycle + 1}: a Python run did not return its answer: ${JSON.stringify(out).slice(0, 120)}`);
      }
      if (h.startsWith('#/sql/')) {
        /* switch databases every time: the Playground's stored database, then a lesson's scratch database (each
           closes the other engine) */
        const t = Date.now();
        const r = await page.evaluate(async lab => { const q = 'SELECT 6 * 7 AS answer';
          if (lab) return JSON.stringify(await window.LR_SQL.lab('CREATE TABLE t (x int); INSERT INTO t VALUES (1);', db => window.LR_SQL.run(db, q)));
          const db = await window.LR_SQL.play(); return JSON.stringify(await window.LR_SQL.run(db, q)); }, queries % 2 === 1).catch(e => 'ERR ' + e.message);
        sqlMs.push(Date.now() - t);
        queries++; if (!/42/.test(r)) bad.push(`cycle ${cycle + 1}: a SQL query did not return its answer: ${String(r).slice(0, 120)}`);
      }
      /* start and stop the simulation on stepped lessons */
      if (/^#\/(dsa\/learn|system-design\/caching|learnml|llms|nosql)/.test(h)) {
        const play = page.locator('[data-s="play"]:visible').first();
        if (await play.count()) { await play.click().catch(() => {}); await settle(700); await play.click().catch(() => {}); sims++; }
      }
      if (h === '#/tony') {
        await page.locator('#cx-text').waitFor({ timeout: 20000 });
        const n = await page.locator('.cx-m.ai').count();
        await page.fill('#cx-text', ['what is a hash table', 'explain consistent hashing', 'what is overfitting'][cycle % 3]); await page.press('#cx-text', 'Enter');
        await page.waitForFunction(k => document.querySelectorAll('.cx-m.ai:not(.live)').length > k, n, { timeout: 20000 }).catch(() => bad.push(`cycle ${cycle + 1}: Tony did not answer`));
        asks++;
      }
    }
    cycle++;
    const s = await sample(); s.cycle = cycle; s.min = +((Date.now() - t0) / 60000).toFixed(1); S.push(s);
    if (process.env.ROWS) console.log(JSON.stringify(s));
    if (s.open) bad.push(`cycle ${cycle}: ${s.open} request(s) still open on the home page`);
  }

  /* the end of the session: a profile switch while a Python run is still going */
  await page.goto(site.base + '/#/signup'); await page.locator('#au-name').waitFor();
  await page.fill('#au-name', 'Long A'); await Promise.all([page.waitForNavigation(), page.click('#au-submit')]); await page.locator('#acct-btn').waitFor();
  await page.goto(site.base + '/#/learn/py/py-print'); await settle(1500);
  await page.evaluate(() => { window.__late = null; window.runPy('import time\ntime.sleep(3)\nprint("from the old profile")\n').then(v => { window.__late = v; }, e => { window.__late = 'stopped: ' + e.message; }); });
  await settle(300);
  await page.goto(site.base + '/#/signup'); await page.locator('#au-name').waitFor();
  await page.fill('#au-name', 'Long B'); await Promise.all([page.waitForNavigation(), page.click('#au-submit')]); await page.locator('#acct-btn').waitFor();
  await settle(4000);
  const after = await page.evaluate(() => ({ who: window.LR_LEARNER.who() && window.LR_LEARNER.who().name, late: window.__late, text: document.body.innerText.includes('from the old profile') }));
  if (after.who !== 'Long B') bad.push('the profile switch did not happen: ' + after.who);
  if (after.late || after.text) bad.push('the old profile\'s Python run reached the new profile: ' + JSON.stringify(after));

  const post = S.slice(WARM), first = post.slice(0, 3), last = post.slice(-3), m = (a, k) => med(a.map(x => x[k]));
  if (post.length < 4) bad.push(`only ${post.length} samples after warm-up; run more cycles`);
  else {
    const h0 = m(first, 'heapMB'), h1 = m(last, 'heapMB');
    if (h1 > h0 * 1.1 + 8) bad.push(`JS heap grew from ${h0} MB to ${h1} MB`);
    for (const k of ['nodes', 'listeners']) if (m(last, k) > m(first, k) * 1.1) bad.push(`${k} grew from ${m(first, k)} to ${m(last, k)}`);
    for (const k of ['frames', 'workers', 'wasm', 'intervals']) if (m(last, k) > m(first, k)) bad.push(`${k} grew from ${m(first, k)} to ${m(last, k)}`);
    /* a steady leak per cycle can hide under the 10% rule in a short run (a Playground challenge once left 820
       nodes and 128 listeners per visit): the least-squares growth per cycle must stay near zero too */
    const slope = k => { const n = post.length, xs = post.map((_, i) => i), ys = post.map(x => x[k]), mx = (n - 1) / 2, my = ys.reduce((a, b) => a + b, 0) / n;
      return xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0); };
    for (const [k, lim] of [['nodes', 100], ['listeners', 20], ['heapMB', 1]]) { const g = slope(k); if (g > lim) bad.push(`${k} grow by ${g.toFixed(1)} per cycle (limit ${lim})`); }
  }
  /* execution stays responsive: the last runs are not slower than the first ones (2x + 300 ms of slack for noise) */
  for (const [k, a] of [['Python run', pyMs], ['SQL query', sqlMs]]) if (a.length >= 6) { const f = med(a.slice(1, 4)), l = med(a.slice(-3)); if (l > f * 2 + 300) bad.push(`${k} slowed from ${f} ms to ${l} ms`); }
  if (CYCLES >= 3 && !sims) bad.push('no simulation was started and stopped');
  if (errors.length) bad.push('page errors: ' + errors.slice(0, 3).join(' | '));
  const L = S[S.length - 1] || {};
  console.log(`long session: ${((Date.now() - t0) / 60000).toFixed(1)} min, ${cycle} cycles, ${switches} page switches, ${left} left while loading, ${runs} Python runs, ${queries} SQL queries, ${asks} Tony questions, ${sims} simulation starts/stops (Python ${med(pyMs.slice(-3))} ms, SQL ${med(sqlMs.slice(-3))} ms at the end); ` +
    `heap ${S.length > WARM ? m(first, 'heapMB') + ' -> ' + m(last, 'heapMB') + ' MB' : '-'}, nodes ${L.nodes}, listeners ${L.listeners}, frames ${L.frames}, workers ${L.workers}, wasm ${L.wasm}, intervals ${L.intervals}, long tasks ${L.longTasks} (${L.longMs} ms)`);
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify({ samples: S, bad }, null, 1));
  await browser.close(); site.close();
  if (bad.length) { bad.forEach(b => console.log('FAIL ' + b)); process.exit(1); }
  console.log('long session: all checks pass');
})().catch(e => { console.error(e); process.exit(1); });
