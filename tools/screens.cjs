// Before/after screenshots (Phase 2B mandatory addition 8): representative screens and complex simulation steps at the
// six viewports of the brief, in light and dark, from one served build.
//   node tools/screens.cjs <base-url> <out-dir> [screen,screen...]
// Writes <out-dir>/<screen>-<WxH>-<theme>.png and <out-dir>/screens.json with, per shot: page errors, sideways scroll
// (document wider than the viewport), layout shift while the screen opened (CLS), whether the first painted frame
// already had the learner's theme (no theme flash), and whether the Next control, the step text and the picture are
// on screen for stepped screens. Compare two runs with tools/screens_compare.py.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const VIEWPORTS = [[1920, 1080], [1440, 900], [1280, 800], [768, 1024], [390, 844], [320, 568]];
const THEMES = ['light', 'dark'];
/* [name, route, Next presses after opening] */
const SCREENS = [
  ['home', '#/', 0], ['lesson-py', '#/learn/py/py-print', 3], ['lesson-java', '#/learn/java/java-hello', 2],
  ['practice', '#/practice/py/banner', 0], ['dsa-lesson', '#/dsa/learn/binary-search', 4], ['i150', '#/dsa/150/pair-for-target', 0],
  ['sd-concept', '#/system-design/caching', 3], ['sd-problem', '#/system-design/url-shortener', 2],
  ['sql-lesson', '#/sql/learn/where', 2], ['nosql-lesson', '#/nosql/quorum', 2], ['ml-lesson', '#/learnml/linear-regression', 3],
  ['llm-lesson', '#/llms/attention', 3], ['aisd', '#/ai-system-design/ai-request-path', 2], ['challenge', '#/build/c/url-shortener', 0],
  ['tony', '#/tony', 0], ['mock-interview', '#/interview/py/mock', 0],
];

/* what the first frame looked like, and layout shifts, from before any page script runs */
const PROBE = theme => {
  try { localStorage.setItem('lr.theme', theme); } catch (e) {}
  window.__shots = { cls: 0, first: null };
  try { new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) window.__shots.cls += e.value; })).observe({ type: 'layout-shift', buffered: true }); } catch (e) {}
  requestAnimationFrame(() => { const r = document.documentElement; window.__shots.first = { theme: r.dataset.theme || r.className, bg: getComputedStyle(document.body || r).backgroundColor }; });
};

(async () => {
  const [base, out, only] = process.argv.slice(2);
  if (!base || !out) { console.error('usage: node tools/screens.cjs <base-url> <out-dir> [screens]'); process.exit(2); }
  fs.mkdirSync(out, { recursive: true });
  const pick = only ? SCREENS.filter(s => only.split(',').includes(s[0])) : SCREENS;
  const browser = await chromium.launch();
  const rows = [];
  for (const [w, h] of VIEWPORTS) for (const theme of THEMES) {
    const phone = w < 700;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone, colorScheme: theme });
    await ctx.addInitScript(PROBE, theme);
    for (const [name, route, steps] of pick) {
      const page = await ctx.newPage(), errors = [];
      page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
      await page.goto(base + '/' + route, { waitUntil: 'load' });
      await page.waitForTimeout(2500);
      let pressed = 0;
      for (let i = 0; i < steps; i++) {
        const next = page.locator('[data-s="next"]:visible, #co-fw:visible').first();
        if (!(await next.count()) || await next.isDisabled()) break;
        await next.click(); pressed++; await page.waitForTimeout(450);
      }
      await page.waitForTimeout(600);
      const m = await page.evaluate(() => {
        const r = document.documentElement, vis = el => { if (!el) return null; const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.top >= 0 && b.left >= 0 && b.bottom <= innerHeight + 1 && b.right <= innerWidth + 1; };
        const pickVis = sel => [...document.querySelectorAll(sel)].find(e => e.getBoundingClientRect().width > 0) || null;
        return {
          sideways: Math.max(r.scrollWidth, document.body.scrollWidth) > innerWidth + 1,
          cls: +window.__shots.cls.toFixed(3), first: window.__shots.first,
          final: { theme: r.dataset.theme || r.className, bg: getComputedStyle(document.body).backgroundColor },
          next: vis(pickVis('#co-fw, [data-s="next"]')), text: vis(pickVis('#co-cap, #sd-cap, .ds-say')),
          picture: vis(pickVis('#co-stage, #sd-canvas .sd-svg, .ds-canvas')),
        };
      }).catch(e => ({ error: String(e) }));
      const file = `${name}-${w}x${h}-${theme}.png`;
      await page.screenshot({ path: path.join(out, file) });
      rows.push({ screen: name, route, viewport: `${w}x${h}`, theme, steps: pressed, file, errors, ...m, themeFlash: m.first ? m.first.bg !== m.final.bg : null });
      await page.close();
    }
    await ctx.close();
    console.log(`${w}x${h} ${theme}: ${pick.length} screens`);
  }
  await browser.close();
  fs.writeFileSync(path.join(out, 'screens.json'), JSON.stringify(rows, null, 1));
  const bad = rows.filter(r => r.errors.length || r.sideways || r.themeFlash);
  console.log(`${rows.length} shots; page errors on ${rows.filter(r => r.errors.length).length}, sideways scroll on ${rows.filter(r => r.sideways).length}, theme flash on ${rows.filter(r => r.themeFlash).length}`);
  bad.slice(0, 20).forEach(r => console.log(`  ${r.file}: ${r.errors.length ? 'errors ' + r.errors[0] : ''}${r.sideways ? ' sideways' : ''}${r.themeFlash ? ' theme flash' : ''}`));
})().catch(e => { console.error(e); process.exit(1); });
