// Scores the interview answer judge on a labelled answer file, in a real browser.
//   node tools/interview_eval.cjs <file.json> [out.json]
// Items: {bank, qid, style, answer, expect, forbid, wrong_claim, content_free}; expect / forbid name key points of the
// question (by index, or by the point's text). Protocol, fixed before the frozen set was opened (Phase 2B step 8):
//   - recall: of the expected key points over all items, the share the judge earned (LR_COACH.judge(qid, answer, q)).
//   - false credit: of the forbidden key points, the share earned; content-free answers: any point earned is a failure;
//     wrong-claim answers: reported with points earned and whether the judge flagged a known mistake (trap) or a
//     contradiction. "Could not judge" points are reported and never count as earned.
// Prints totals and per style and bank; writes every result to out.json.
const { chromium } = require('playwright');
const fs = require('fs');
const { serve, context } = require('../tests/e2e/lib/site.cjs');
const [, , FILE, OUT] = process.argv;
if (!FILE) { console.error('usage: node tools/interview_eval.cjs <file.json> [out.json]'); process.exit(2); }
const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const items = Array.isArray(raw) ? raw : raw.items || raw.answers || Object.values(raw).find(Array.isArray);

(async () => {
  const site = await serve(); const browser = await chromium.launch();
  const page = await (await context(browser, {})).newPage();
  await page.goto(site.base + '/#/interview'); await page.waitForFunction(() => window.LR_IQ); await page.evaluate(() => lrNeed('mock'));
  const res = await page.evaluate(items => {
    const all = window.LR_IQ.data.flatMap(x => x.q), by = Object.fromEntries(all.map(q => [q.id, q]));
    const idx = (q, v) => typeof v === 'number' ? v : q.points.findIndex(p => p.trim().toLowerCase() === String(v).trim().toLowerCase());
    const list = v => v == null || v === false ? [] : Array.isArray(v) ? v : [v];
    return items.map(it => { const q = by[it.qid]; if (!q) return { ...it, missing: true };
      const J = window.LR_COACH.judge(it.qid, it.answer, q.q), earned = J.cov.map((c, i) => c ? i : -1).filter(i => i >= 0);
      const exp = list(it.expect).map(v => idx(q, v)), forb = list(it.forbid).map(v => idx(q, v));
      return { bank: it.bank, qid: it.qid, style: it.style, content_free: !!it.content_free, wrong_claim: it.wrong_claim || null,
        expect: exp, forbid: forb, earned, unsure: J.unsure || [], trap: J.trap, list: J.list, contra: J.contra.length, points: q.points.length, badIndex: [...exp, ...forb].filter(i => i < 0).length }; });
  }, items);
  await browser.close(); site.close();
  const ok = res.filter(r => !r.missing), pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '-';
  const rec = R => { const e = R.reduce((a, r) => a + r.expect.length, 0), g = R.reduce((a, r) => a + r.expect.filter(i => r.earned.includes(i)).length, 0), u = R.reduce((a, r) => a + r.expect.filter(i => r.unsure.includes(i)).length, 0); return [g, e, u]; };
  const fc = R => { const f = R.reduce((a, r) => a + r.forbid.length, 0), g = R.reduce((a, r) => a + r.forbid.filter(i => r.earned.includes(i)).length, 0); return [g, f]; };
  const line = (label, R) => { const [g, e, u] = rec(R), [fg, f] = fc(R); console.log(`${label.padEnd(30)} recall ${g}/${e} (${pct(g, e)}), could not judge ${u}; false credit ${fg}/${f} (${pct(fg, f)})`); };
  console.log(`items ${res.length}, unknown questions ${res.filter(r => r.missing).length}, labels that name no point ${ok.reduce((a, r) => a + r.badIndex, 0)}`);
  line('ALL', ok);
  [...new Set(ok.map(r => r.style))].forEach(s => line('  style ' + s, ok.filter(r => r.style === s)));
  [...new Set(ok.map(r => r.bank))].forEach(s => line('  bank ' + s, ok.filter(r => r.bank === s)));
  const cf = ok.filter(r => r.content_free), cfBad = cf.filter(r => r.earned.length);
  console.log(`content-free answers: ${cf.length}, earning any point: ${cfBad.length}`);
  const wc = ok.filter(r => r.wrong_claim);
  console.log(`wrong-claim answers: ${wc.length}; flagged as a known mistake ${wc.filter(r => r.trap).length}, with a contradiction ${wc.filter(r => r.contra).length}, earning points ${wc.filter(r => r.earned.length).length}`);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ file: FILE, when: new Date().toISOString(), results: res }, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
