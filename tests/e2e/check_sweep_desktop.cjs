// Visibility sweep on laptop and desktop screens (audit findings LR2-VIS-001, LR2-VIS-002, LR2-VIS-004).
// For lessons in every stepped module (Python and Java course, DSA, SQL, NoSQL, ML, LLM), at 1440x900 and 1280x800,
// with the page at its opening scroll position, every step must show the Next control, the step's explanation,
// the picture and the active code line fully on screen, and the Next control must not move between steps.
// Targets (from the audit): all essentials visible on >= 98% of steps at 1440x900 and >= 95% at 1280x800 in every
// module; zero Next movement. See lib/sweep.cjs for SWEEP=full, SWEEP_EVERY, SWEEP_ONLY and SWEEP_OUT.
const { chromium } = require('playwright');
const { serve, context } = require('./lib/site.cjs');
const { sweep, table } = require('./lib/sweep.cjs');
const { report } = require('./lib/cases.cjs');

(async () => {
  const site = await serve();
  const browser = await chromium.launch();
  const bad = [], cases = [];
  let checked = 0;
  // Phase 3 plan pass marks: DSA, NoSQL and ML 99% at both sizes (LR2-VIS-001); the course 98% / 95% (LR2-VIS-002);
  // the audit's 98% / 95% for the rest
  const PLAN = { dsa: 99, nosql: 99, ml: 99 };
  for (const [w, h, base] of [[1440, 900, 98], [1280, 800, 95]]) {
    const res = await sweep(browser, site.base, { viewport: { width: w, height: h } }, context);
    console.log(table(res, `\n${w}x${h} (page at its opening scroll position)`));
    for (const { summary: s } of res) {
      const floor = PLAN[s.module] || base;
      checked += 4;
      if (!s.states) cases.push({ key: `${w}x${h} | ${s.module} | steps walked` }), bad.push(`${s.module} ${w}x${h}: no steps walked`);
      if (s.pctAll < floor) cases.push({ key: `${w}x${h} | ${s.module} | essentials visible` }), bad.push(`${s.module} ${w}x${h}: essentials visible together on ${s.pctAll}% of steps (target ${floor}%)`);
      if (s.nextMoves) cases.push({ key: `${w}x${h} | ${s.module} | Next stays put` }), bad.push(`${s.module} ${w}x${h}: Next moved on ${s.nextMoves} step changes in ${s.lessonsNextMoves} lessons`);
      if (s.errors) cases.push({ key: `${w}x${h} | ${s.module} | no page errors` }), bad.push(`${s.module} ${w}x${h}: ${s.errors} page errors`);
    }
  }
  await browser.close(); site.close();
  report(cases, checked);
  if (bad.length) { console.log(bad.join('\n')); console.log(`visibility sweep (desktop): ${bad.length} problems`); process.exitCode = 1; return; }   // not exit(): it would cut the case list off in a pipe
  console.log('visibility sweep (desktop): every module meets the target at 1440x900 and 1280x800');
})().catch(e => { console.error(e); process.exit(1); });
