// The visibility sweep in the audit's shape (Phase 2 A4): for each track and each of 1440x900, 1280x800 and 390x844,
// the share of steps where the Next control, the step's explanation, the picture and (where there is code) the
// active line are all fully inside the visible area, with the page at its opening scroll position. Every lesson is
// walked (SWEEP=full); System Design is the first scenario of every concept and problem page, as in the audit.
//   node tools/sweep_report.cjs 1440x900 out/dir      (one size per process, so sizes can run side by side)
//   node tools/sweep_report.cjs table out/dir         (the table, with the audit's d0f4f8b baseline next to it)
// One "state" is one step of one lesson at one screen size (a guess-first question counts as its own state, as in
// the audit). The percentage is states with all essentials fully visible / states walked.
const fs = require('fs');
const path = require('path');
const [, , what, OUT] = process.argv;
const AUDIT = { course: [67.3, 39.0, 0], dsa: [57.7, 39.3, 4.2], sql: [81.4, 47.0, 27.1], nosql: [3.1, 0, 9.8], ml: [5.0, 0, 3.5], llm: [81.5, 0, 0], sd: [30.2, 29.4, 0] };
const SIZES = ['1440x900', '1280x800', '390x844'];
const NAMES = { course: 'Python and Java course', dsa: 'DSA', sql: 'SQL', nosql: 'NoSQL', ml: 'Machine Learning', llm: 'LLM', sd: 'System Design (first scenario of each page)' };

if (what === 'table') {
  const res = {};
  for (const s of SIZES) { const f = path.join(OUT, `sweep-${s}.json`); if (fs.existsSync(f)) res[s] = JSON.parse(fs.readFileSync(f, 'utf8')); }
  const lines = ['| Track | ' + SIZES.map(s => `${s} audit → now (states)`).join(' | ') + ' |', '|---|' + SIZES.map(() => '---|').join('')];
  for (const m of Object.keys(AUDIT)) {
    lines.push(`| ${NAMES[m]} | ` + SIZES.map((s, i) => {
      const r = res[s] && res[s].find(x => x.module === m);
      return r ? `${AUDIT[m][i]} → ${r.pctAll} (${r.allVisible}/${r.states})` + (r.pctShown != null ? `; as the page scrolls itself ${r.pctShown}` : '') : `${AUDIT[m][i]} → not run`;
    }).join(' | ') + ' |');
  }
  console.log(lines.join('\n'));
  process.exit(0);
}

const { chromium } = require('playwright');
const { serve, context } = require('../tests/e2e/lib/site.cjs');
const { sweep, table } = require('../tests/e2e/lib/sweep.cjs');
process.env.SWEEP = 'full';
(async () => {
  const [w, h] = what.split('x').map(Number);
  const vp = w < 600 ? { viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { viewport: { width: w, height: h } };
  const site = await serve(), browser = await chromium.launch();
  fs.mkdirSync(OUT, { recursive: true });
  process.env.SWEEP_OUT = path.join(OUT, 'rows');
  const res = await sweep(browser, site.base, vp, context);
  console.log(table(res, what));
  fs.writeFileSync(path.join(OUT, `sweep-${what}.json`), JSON.stringify(res.map(r => r.summary), null, 1));
  await browser.close(); site.close();
})().catch(e => { console.error(e); process.exit(1); });
