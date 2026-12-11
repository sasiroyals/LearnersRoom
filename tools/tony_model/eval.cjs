// Scores today's Tony search AND the on-device model prototype (encoder.js blend) on one labelled question file, with
// the protocol of tools/tony_eval.cjs (top-1/top-3 on refs cut to track/<t>:<item>; "not covered" = refused), and
// measures the model on a phone-like CPU (Chrome DevTools CPU throttling x4): download bytes, set-up time, time per
// question, JS heap added.
//   node tools/tony_model/eval.cjs <questions.json> <model base, e.g. /tmp/p2b/tm/m4> [out.json]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const { serve, context } = require('../../tests/e2e/lib/site.cjs');
const [, , FILE, BASE, OUT] = process.argv;
const E = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const unit = r => r.startsWith('track/') ? r.split(':').slice(0, 2).join(':') : r;
(async () => {
  const site = await serve();
  const browser = await chromium.launch();
  const ctx = await context(browser, { viewport: { width: 390, height: 844 } });
  await ctx.route('**/__tony_model/*', r => { const f = r.request().url().endsWith('.json') ? BASE + '.json' : BASE + '.bin'; r.fulfill({ body: fs.readFileSync(f), headers: { 'content-type': f.endsWith('.json') ? 'application/json' : 'application/octet-stream' } }); });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto(site.base + '/#/tony');
  await page.waitForFunction(() => window.LR_TONY_KB && window.LR_TONY);
  await page.addScriptTag({ content: fs.readFileSync(path.join(__dirname, 'encoder.js'), 'utf8') });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('HeapProfiler.collectGarbage');
  const heap0 = (await cdp.send('Runtime.getHeapUsage')).usedSize;
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const setup = await page.evaluate(async () => {
    const t0 = performance.now();
    const meta = await (await fetch('/__tony_model/m.json')).json(), buf = await (await fetch('/__tony_model/m.bin')).arrayBuffer();
    const t1 = performance.now();
    window.TM = TonyModelKit.TonyModel(buf, meta, window.LR_TONY_KB.tokens);
    const t2 = performance.now();
    window.TM.rank('warm up question', 40);
    return { bytes: buf.byteLength, metaBytes: JSON.stringify(meta).length, fetchMs: t1 - t0, initMs: t2 - t1, firstMs: performance.now() - t2 };
  });
  const res = await page.evaluate(([sup, out]) => {
    const K = window.LR_TONY_KB, T = window.LR_TONY, KIT = TonyModelKit;
    const unit = r => r.startsWith('track/') ? r.split(':').slice(0, 2).join(':') : r;
    const today = q => { const seen = new Set(), top = []; for (const h of K.search(q, { k: 80 })) { const u = unit(h.doc.ref); if (seen.has(u)) continue; seen.add(u); top.push([u]); if (top.length >= 40) break; } return top; };
    const ms = [];
    const one = q => { const t0 = performance.now(); const m = window.TM.rank(q, 40); ms.push(performance.now() - t0); const lib = T.library(q).kind;
      return { base: K.search(q, { k: 3 }).map(h => h.doc.ref), lib, proto: KIT.blend(today(q), m, 3), top: m[0] ? m[0][1] : 0 }; };
    return { sup: sup.map(x => ({ ...x, ...one(x.q) })), out: out.map(x => ({ ...x, ...one(x.q) })), ms };
  }, [E.supported, E.outside || []]);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await cdp.send('HeapProfiler.collectGarbage');
  const heap1 = (await cdp.send('Runtime.getHeapUsage')).usedSize;
  await browser.close(); site.close && site.close();
  const pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '-';
  const covered = x => x.lib !== 'none' || x.top >= 0.6;
  const rowsOf = which => res.sup.map(x => { const want = x.refs.map(unit), got = (which === 'base' ? x.base : x.proto).map(unit);
    return { q: x.q, subject: x.subject, style: x.style, refs: x.refs, got, top1: want.includes(got[0]), top3: got.some(g => want.includes(g)), refused: which === 'base' ? x.lib === 'none' : !covered(x) }; });
  const report = {};
  for (const which of ['base', 'proto']) {
    const R = rowsOf(which); report[which] = R;
    const line = (label, S) => console.log(`${which.padEnd(5)} ${label.padEnd(24)} top-1 ${String(S.filter(r => r.top1).length).padStart(3)}/${S.length} (${pct(S.filter(r => r.top1).length, S.length)})  top-3 ${pct(S.filter(r => r.top3).length, S.length)}  told "not covered" ${S.filter(r => r.refused).length}`);
    line('ALL supported', R);
    [...new Set(R.map(r => r.subject))].forEach(s => line('  ' + s, R.filter(r => r.subject === s)));
    [...new Set(R.map(r => r.style))].forEach(s => line('  style ' + s, R.filter(r => r.style === s)));
    const ref = res.out.filter(x => which === 'base' ? x.lib === 'none' : !covered(x)).length, supRef = R.filter(r => r.refused).length;
    console.log(`${which.padEnd(5)} outside told "not covered" ${ref}/${res.out.length} (${pct(ref, res.out.length)}); precision ${pct(ref, ref + supRef)}`);
    [...new Set(res.out.map(x => x.type))].forEach(t => { const S = res.out.filter(x => x.type === t); console.log(`        outside ${t.padEnd(16)} refused ${S.filter(x => which === 'base' ? x.lib === 'none' : !covered(x)).length}/${S.length}`); });
  }
  const ms = res.ms.slice().sort((a, b) => a - b), q = p => ms[Math.min(ms.length - 1, Math.floor(p * ms.length))].toFixed(1);
  const cost = { modelBytes: setup.bytes, metaBytes: setup.metaBytes, fetchMs: +setup.fetchMs.toFixed(0), initMs4x: +setup.initMs.toFixed(1), firstQueryMs4x: +setup.firstMs.toFixed(1), queryMs4x: { p50: +q(0.5), p95: +q(0.95), max: +q(1) }, heapAddedMB: +((heap1 - heap0) / 1048576).toFixed(1) };
  console.log('cost (phone-like CPU x4): ' + JSON.stringify(cost));
  if (errors.length) console.log('PAGE ERRORS: ' + errors.join(' | '));
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ file: FILE, model: BASE, when: new Date().toISOString(), cost, base: report.base, proto: report.proto, outside: res.out }, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
