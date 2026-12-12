// Scores Tony's search on a labelled question file, in a real browser, the way a learner meets it.
//   node tools/tony_eval.cjs <file.json> [out.json]
// File: {supported: [{q, subject, style, refs: ["kind/id", ...]}], outside: [{q, type}]} (the frozen independent set in
// final-audit/phase2b/eval-frozen/ has this shape). Protocol, fixed before the frozen set was opened (Phase 2B step 7):
//   - top-1 / top-3: Tony's search (LR_TONY_KB.search, k 3, one passage per ref); a hit when a returned ref is one of
//     the question's refs. A catalog track item's passages ("track/<track>:<item>:<section>") count as one item, so a
//     ref and a result match when they agree up to "track/<track>:<item>".
//   - unsupported: Tony's library check (LR_TONY.library(q).kind === 'none' is "not covered"). Precision = of the
//     questions Tony called "not covered", how many were outside; recall = of the outside questions, how many it called
//     "not covered". Supported questions told "not covered" are counted too.
// Prints per subject and style, and writes every result to out.json.
const { chromium } = require('playwright');
const fs = require('fs');
const { serve, context } = require('../tests/e2e/lib/site.cjs');

const [, , FILE, OUT] = process.argv;
if (!FILE) { console.error('usage: node tools/tony_eval.cjs <file.json> [out.json]'); process.exit(2); }
const E = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const unit = r => r.startsWith('track/') ? r.split(':').slice(0, 2).join(':') : r;

(async () => {
  const site = await serve();
  const browser = await chromium.launch();
  const page = await (await context(browser, { viewport: { width: 1280, height: 800 } })).newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto(site.base + '/#/tony');
  await page.waitForFunction(() => window.LR_TONY_KB && window.LR_TONY);
  const res = await page.evaluate(([sup, out]) => {
    const K = window.LR_TONY_KB, T = window.LR_TONY;
    return { sup: sup.map(x => ({ ...x, got: K.search(x.q, { k: 3 }).map(h => h.doc.ref), lib: T.library(x.q).kind })),
      out: out.map(x => ({ ...x, lib: T.library(x.q).kind })) };
  }, [E.supported, E.outside || []]);
  await browser.close(); site.close && site.close();
  const rows = res.sup.map(x => { const want = x.refs.map(unit), got = x.got.map(unit); return { ...x, top1: want.includes(got[0]), top3: got.some(g => want.includes(g)), refused: x.lib === 'none' }; });
  const pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '-';
  const line = (label, R) => console.log(`${label.padEnd(26)} top-1 ${String(R.filter(r => r.top1).length).padStart(3)}/${R.length} (${pct(R.filter(r => r.top1).length, R.length)})  top-3 ${pct(R.filter(r => r.top3).length, R.length)}  told "not covered" ${R.filter(r => r.refused).length}`);
  line('ALL supported', rows);
  [...new Set(rows.map(r => r.subject))].forEach(s => line('  ' + s, rows.filter(r => r.subject === s)));
  [...new Set(rows.map(r => r.style))].forEach(s => line('  style ' + s, rows.filter(r => r.style === s)));
  const outN = res.out.length, outRefused = res.out.filter(x => x.lib === 'none').length, supRefused = rows.filter(r => r.refused).length;
  console.log(`unsupported: recall ${outRefused}/${outN} (${pct(outRefused, outN)}) of outside questions told "not covered"; precision ${outRefused}/${outRefused + supRefused} (${pct(outRefused, outRefused + supRefused)}) of "not covered" replies were outside`);
  [...new Set(res.out.map(x => x.type))].forEach(t => { const R = res.out.filter(x => x.type === t); console.log(`  outside ${t.padEnd(22)} refused ${R.filter(x => x.lib === 'none').length}/${R.length}`); });
  // Phase 3 adds a third reply between an answer and "not covered": "unsure" (no quote, the closest items to open).
  // Reported on its own; the protocol above is unchanged ("not covered" = kind 'none').
  const kinds = R => ['library', 'unsure', 'none'].map(k => `${k} ${R.filter(x => x.lib === k).length}`).join(', ');
  console.log(`replies: supported ${kinds(rows)}; outside ${kinds(res.out)}; supported with the right item first but told "not covered" ${rows.filter(r => r.top1 && r.refused).length}`);
  if (errors.length) console.log('PAGE ERRORS: ' + errors.join(' | '));
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ file: FILE, when: new Date().toISOString(), supported: rows, outside: res.out }, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
