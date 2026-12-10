// SQL pages keep one PostgreSQL engine and do not grow across database switches (audit finding LR2-FUNC-006).
// A "switch" = one of: Playground on another dataset (#/sql/play/<ds>, query its first table), or a Practice problem
// judged with its reference answer (the shared lab database is wiped and set up for that problem).
// After each switch: forced GC, then JS heap used, total WebAssembly memory, number of WebAssembly.Memory objects
// (one per PGlite instance), DOM nodes. The memories are counted through weak references to every WebAssembly.Memory
// the page creates or gets from an instance (an init script): the earlier count, CDP Runtime.queryObjects, walks the
// whole heap and crashed the tab on GitHub's runner every time (PR 122, PR 123), while it passed locally. Options: LOWMEM=1 (Chromium low-end device mode, 512 MB JS heap cap), TABS=n,
// ROWS=1 prints every measurement. Passes when no tab crashed or failed a switch, no more than one engine was alive
// (each holds about 190 MB of WebAssembly memory; the Playground and the lab used to keep one each), WebAssembly memory
// did not change after warm-up, and the median JS heap of the last five switches is within 2 MB of the first five.
const { chromium } = require('playwright');
const { serve } = require('./lib/site.cjs');
const N = +(process.env.SWITCHES || 20), WARM = 4, TABS = +(process.env.TABS || 1);
(async () => {
  const site = await serve();
  const args = process.env.LOWMEM ? ['--enable-low-end-device-mode', '--js-flags=--max-old-space-size=512'] : [];
  const browser = await chromium.launch({ args });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  // every WebAssembly.Memory the page makes (new WebAssembly.Memory) or receives from an instance's exports, held weakly,
  // so after a forced GC the live ones are exactly the engines still reachable
  await ctx.addInitScript(() => {
    const refs = window.__lrMems = [], seen = new WeakSet(), W = WebAssembly;
    const note = m => { if (m instanceof W.Memory && !seen.has(m)) { seen.add(m); refs.push(new WeakRef(m)); } };
    const scan = i => { try { Object.values(i.exports).forEach(note); } catch (e) {} };
    W.Memory = new Proxy(W.Memory, { construct(t, a, n) { const m = Reflect.construct(t, a, n); note(m); return m; } });
    W.Instance = new Proxy(W.Instance, { construct(t, a, n) { const i = Reflect.construct(t, a, n); scan(i); return i; } });
    const inst = W.instantiate, stream = W.instantiateStreaming;
    W.instantiate = function (...a) { return inst.apply(this, a).then(r => { scan(r.instance || r); return r; }); };
    if (stream) W.instantiateStreaming = function (...a) { return stream.apply(this, a).then(r => { scan(r.instance); return r; }); };
  });
  const tabs = [];
  for (let t = 0; t < TABS; t++) {
    const page = await ctx.newPage(); const crashed = { v: false }; page.on('crash', () => { crashed.v = true; if (process.env.CI || process.env.SQLMEM_TRACE) console.log(`  tab ${t + 1} crashed at ${new Date().toISOString()}`); });
    const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto(site.base + '/#/sql/play/shop');
    await page.waitForFunction(() => window.LR_SQL && window.LR_SQL_PRACTICE && window.LR_SQL_DATA);
    const cdp = await ctx.newCDPSession(page); await cdp.send('Performance.enable'); await cdp.send('HeapProfiler.enable');
    tabs.push({ page, cdp, crashed, errs });
  }
  const plan = await tabs[0].page.evaluate(() => ({ ds: window.LR_SQL_DATA.datasets.map(d => [d.id, d.tables[0]]), pr: window.LR_SQL_PRACTICE.ids() }));
  const seq = []; for (let i = 0; i < N + WARM; i++) seq.push(i % 2 ? ['practice', plan.pr[(i * 7) % plan.pr.length]] : ['play', ...plan.ds[(i / 2) % plan.ds.length]]);
  const measure = async ({ page, cdp }) => {
    // CI (GitHub's runner) stopped inside this function on 2026-12-09 and 2026-12-10 while it passes locally: with CI set,
    // each step says when it starts, so the log shows which one never returns
    const t = Date.now(), say = w => { if (process.env.CI || process.env.SQLMEM_TRACE) console.log(`  measure: ${w} at ${((Date.now() - t) / 1000).toFixed(1)} s`); };
    await page.waitForTimeout(+(process.env.SETTLE || 3000));   // closing the Playground's engine saves to IndexedDB first
    say('collect garbage'); await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage');
    say('metrics'); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
    say('count WebAssembly memories');
    const [mems, wasm] = await page.evaluate(() => { const live = window.__lrMems.map(r => r.deref()).filter(Boolean); return [live.length, live.reduce((a, m) => a + m.buffer.byteLength, 0)]; });
    say('done');
    const eng = await page.evaluate(() => window.LR_SQL.engines ? window.LR_SQL.engines().join('+') : '');
    return { eng, heap: +(m.JSHeapUsedSize / 1048576).toFixed(1), wasm: +(wasm / 1048576).toFixed(1), mems, nodes: m.Nodes, docs: m.Documents };
  };
  // a step that never settles fails the suite with its name instead of holding the runner until the 30-minute stop
  // (on GitHub's runner on 2026-12-09 the suite printed nothing for 30 minutes)
  const STEP = +(process.env.STEP_MS || 90000);
  const limit = (p, what) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(`${what} took over ${STEP / 1000} s`)), STEP))]);
  const t0 = Date.now();
  const rows = [];
  for (let i = 0; i < seq.length; i++) {
    const [kind, a, b] = seq[i];
    await Promise.all(tabs.map(async T => {
      if (T.crashed.v) return;
      try {
        if (kind === 'play') {
          await T.page.evaluate(h => { location.hash = h; }, '#/sql/play/' + a);
          await limit(T.page.evaluate(async ([ds, tb]) => { const db = await window.LR_SQL.play(); await db.exec(`SET search_path TO ${ds}, public`); return (await window.LR_SQL.run(db, `SELECT * FROM ${tb} LIMIT 50`)).length; }, [a, b]), `switch ${i + 1}: Playground on ${a}`);
        } else {
          await T.page.evaluate(h => { location.hash = h; }, '#/sql/practice');
          const r = await limit(T.page.evaluate(async id => (await window.LR_SQL_PRACTICE.judge(id, window.LR_SQL_PRACTICE.solutionOf(id))).ok, a), `switch ${i + 1}: practice problem ${a}`);
          if (!r) T.errs.push('reference answer not accepted on ' + a);
        }
      } catch (e) { T.errs.push(String(e).slice(0, 160)); }
    }));
    const ms = await Promise.all(tabs.map(T => T.crashed.v ? null : limit(measure(T), `measuring after switch ${i + 1}`).catch(e => { T.errs.push(String(e).slice(0, 160)); return null; })));
    rows.push({ i: i - WARM + 1, kind, what: a, tabs: ms });
    console.log(`switch ${String(i + 1).padStart(2)}/${seq.length} ${kind.padEnd(8)} ${String(a).padEnd(22)} ${((Date.now() - t0) / 1000).toFixed(0)} s` + (ms[0] ? `  heap ${ms[0].heap} MB, wasm ${ms[0].wasm} MB, engines ${ms[0].mems}` : '  (no measurement)'));
    if (tabs.every(T => T.errs.some(e => / took over /.test(e)))) break;
  }
  const after = rows.filter(r => r.i >= 1);
  const col = (k, t = 0) => after.map(r => r.tabs[t] && r.tabs[t][k]);
  const med = a => { const s = a.filter(x => x != null).slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const summary = tabs.map((T, t) => ({ tab: t + 1, crashed: T.crashed.v, errors: T.errs.slice(0, 3),
    heapFirst5: med(col('heap', t).slice(0, 5)), heapLast5: med(col('heap', t).slice(-5)), heapMax: Math.max(...col('heap', t).filter(x => x != null)),
    wasmFirst: col('wasm', t)[0], wasmLast: col('wasm', t).slice(-1)[0], memsMax: Math.max(...col('mems', t).filter(x => x != null)), nodesFirst5: med(col('nodes', t).slice(0, 5)), nodesLast5: med(col('nodes', t).slice(-5)) }));
  if (process.env.ROWS) console.log(JSON.stringify({ lowmem: !!process.env.LOWMEM, tabs: TABS, switches: N, warm: WARM, summary, rows: process.env.ROWS ? rows : undefined }, null, 1));
  await browser.close(); site.close();
  const bad = [];
  summary.forEach(s => {
    if (s.crashed) bad.push(`tab ${s.tab} crashed`);
    if (s.errors.length) bad.push(`tab ${s.tab}: ${s.errors.join(' | ')}`);
    if (s.memsMax > 1) bad.push(`tab ${s.tab}: ${s.memsMax} database engines alive at once (${s.wasmLast} MB of WebAssembly memory)`);
    if (s.wasmLast !== s.wasmFirst) bad.push(`tab ${s.tab}: WebAssembly memory went from ${s.wasmFirst} MB to ${s.wasmLast} MB`);
    if (s.heapLast5 - s.heapFirst5 > 2) bad.push(`tab ${s.tab}: JS heap grew from ${s.heapFirst5} MB to ${s.heapLast5} MB`);
  });
  if (bad.length) { console.log(bad.join('\n')); console.log(`SQL memory: ${bad.length} problems`); process.exit(1); }
  const s = summary[0];
  console.log(`SQL memory: ${N} switches after warm-up in ${TABS} tab(s): one engine (${s.wasmLast} MB WebAssembly), JS heap ${s.heapFirst5} -> ${s.heapLast5} MB, no crash`);
})().catch(e => { console.error(e); process.exit(1); });
