// axe-core on the 46 key screens of the audit, in three conditions: desktop light (1440x900), desktop dark and
// phone light (390x844) (audit findings LR-A11Y-002, LR-A11Y-003, LR2-A11Y-001; LR-A11Y-001 for the nav).
// Passes when no screen has a critical or serious violation in any condition. AXE_OUT=file.json saves the results;
// AXE_ONLY=home,tony limits the screens.
const { chromium } = require('playwright');
const fs = require('fs');
const { serve, context } = require('./lib/site.cjs');
const { report } = require('./lib/cases.cjs');

const AXE = require.resolve('axe-core/axe.min.js');
const SCREENS = {
  'home': '#/', 'course-map': '#/learn/py', 'lesson-py': '#/learn/py/py-print', 'lesson-java': '#/learn/java/java-hello',
  'practice-list': '#/practice/py', 'practice-problem': '#/practice/py/banner', 'dsa-home': '#/dsa',
  'dsa-lesson': '#/dsa/learn/binary-search', 'dsa-bigo': '#/dsa/learn/big-o', 'i150-list': '#/dsa/150',
  'i150-problem': '#/dsa/150/best-trade', 'i150-solve': '#/dsa/150/best-trade/solve', 'dsa-play': '#/dsa/play',
  'databases-hub': '#/databases', 'sql-home': '#/sql', 'sql-lesson': '#/sql/learn/where', 'sql-play': '#/sql/play/shop',
  'sql-problem': '#/sql/practice/e01-pune-customers', 'nosql-home': '#/nosql', 'nosql-lesson': '#/nosql/quorum',
  'nosql-play': '#/nosql/play', 'ai-hub': '#/ai', 'ml-home': '#/learnml', 'ml-lesson': '#/learnml/bayes', 'ml-play': '#/learnml/play',
  'llm-home': '#/llms', 'llm-lesson': '#/llms/bpe', 'llm-play': '#/llms/play', 'sd-concepts': '#/system-design/concepts',
  'sd-concept': '#/system-design/request-lifecycle', 'sd-problem': '#/system-design/url-shortener',
  'sd-evolution': '#/system-design/evolution', 'aisd-home': '#/ai-system-design', 'build': '#/build',
  'challenges': '#/build/challenges', 'challenge': '#/build/c/url-shortener', 'interview': '#/interview/py',
  'interview-mock': '#/interview/py/mock', 'drills': '#/drills', 'plan': '#/plan', 'tony': '#/tony',
  'tony-settings': '#/tony/settings', 'login': '#/login', 'signup': '#/signup', 'credits': '#/credits', 'not-found': '#/does-not-exist',
};
const CONDITIONS = [
  { name: 'desktop light', opts: { viewport: { width: 1440, height: 900 } }, theme: 'light' },
  { name: 'desktop dark', opts: { viewport: { width: 1440, height: 900 } }, theme: 'dark' },
  { name: 'phone light', opts: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, theme: 'light' },
];

(async () => {
  const site = await serve();
  const browser = await chromium.launch();
  const only = process.env.AXE_ONLY ? process.env.AXE_ONLY.split(',') : null;
  const all = {}, bad = [], cases = [];
  let checked = 0;
  for (const C of CONDITIONS) {
    const ctx = await context(browser, C.opts);
    await ctx.addInitScript(t => { try { localStorage.setItem('lr.theme', t); } catch (e) {} }, C.theme);
    const page = await ctx.newPage();
    const res = all[C.name] = {};
    for (const [name, hash] of Object.entries(SCREENS)) {
      if (only && !only.includes(name)) continue;
      await page.goto('about:blank');
      await page.goto(site.base + '/' + hash);
      await page.evaluate(t => { document.documentElement.dataset.theme = t; }, C.theme);
      await page.waitForTimeout(1200);
      await page.addScriptTag({ path: AXE });
      const v = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations
        .map(x => ({ id: x.id, impact: x.impact, n: x.nodes.length, ex: x.nodes.slice(0, 2).map(n => n.target.join(' ')) })));
      res[name] = v;
    }
    await ctx.close();
    const rules = {};
    for (const v of Object.values(res).flat()) if (v.impact === 'critical' || v.impact === 'serious') rules[`${v.id} (${v.impact})`] = (rules[`${v.id} (${v.impact})`] || 0) + v.n;
    const screens = Object.entries(res).filter(([, v]) => v.some(x => x.impact === 'critical' || x.impact === 'serious')).map(([k]) => k);
    console.log(`\n${C.name}: ${screens.length} of ${Object.keys(res).length} screens have critical or serious violations`);
    Object.entries(rules).sort((a, b) => b[1] - a[1]).forEach(([r, n]) => console.log(`  ${r}: ${n} nodes`));
    if (screens.length) bad.push(`${C.name}: critical or serious violations on ${screens.join(', ')}`);
    // one case per condition, screen and rule (the key leaves out node counts, which move with content)
    for (const [name, v] of Object.entries(res)) {
      checked++;
      for (const x of v) if (x.impact === 'critical' || x.impact === 'serious') cases.push({ key: `${C.name} | ${name} | ${x.id}` });
    }
  }
  if (process.env.AXE_OUT) fs.writeFileSync(process.env.AXE_OUT, JSON.stringify(all, null, 1));
  await browser.close(); site.close();
  report(cases, checked);
  if (bad.length) { console.log(bad.join('\n')); console.log(`axe: ${bad.length} conditions with problems`); process.exitCode = 1; return; }   // not exit(): it would cut the case list off in a pipe
  console.log('axe: no critical or serious violations on the key screens in desktop light, desktop dark and phone light');
})().catch(e => { console.error(e); process.exit(1); });
