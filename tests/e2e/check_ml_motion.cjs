// Machine Learning pictures glide between steps without invalid SVG (audit finding LR2-FUNC-005).
//   1. The glide itself: a frame whose timestamp is a little earlier than the glide's start (browsers do this) must
//      not push a size below zero. A bar growing from height 0 used to get a negative height for one frame, which
//      the browser reports as "A negative value is not valid".
//   2. Every ML lesson, every step, with motion on (the glide is skipped under reduced motion): no console errors
//      and no page errors. Failed font downloads are ignored: the test blocks web fonts on purpose.
const { chromium } = require('playwright');
const { serve } = require('./lib/site.cjs');

(async () => {
  const site = await serve();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });   // motion on
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const page = await ctx.newPage();
  const errors = []; let where = '';
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(`${where}: ${m.text().slice(0, 160)}`); });
  page.on('pageerror', e => errors.push(`${where}: ${e.message}`));
  await page.goto(site.base + '/#/learnml');
  await page.waitForFunction(() => window.LR_ML && window.LR_ML.tween);
  const bad = [];

  // 1. an early first frame
  const glide = await page.evaluate(() => new Promise(done => {
    const el = document.createElement('div'); document.body.appendChild(el);
    const shapes = (h, w, r) => `<svg viewBox="0 0 100 100"><rect data-k="bar" x="0" y="0" width="${w}" height="${h}"/><circle data-k="dot" cx="50" cy="50" r="${r}"/></svg>`;
    el.innerHTML = shapes(0, 0, 0);
    const raf = window.requestAnimationFrame, seen = [];
    let first = true;
    window.requestAnimationFrame = cb => raf(t => { const now = first ? performance.now() - 50 : t; first = false; cb(now);
      seen.push(['height', 'width'].map(a => +el.querySelector('rect').getAttribute(a)).concat(+el.querySelector('circle').getAttribute('r'))); });
    window.LR_ML.tween(el, shapes(100, 80, 10), 300);
    setTimeout(() => { window.requestAnimationFrame = raf; el.remove(); done(seen); }, 600);
  }));
  const neg = glide.filter(v => v.some(x => x < 0));
  if (!glide.length) bad.push('the glide never ran a frame');
  if (neg.length) bad.push(`an early frame drew a negative size: height, width, r = ${neg[0].join(', ')}`);

  // 2. every lesson, every step
  const ids = await page.evaluate(() => window.LR_ML.data.lessons.map(L => L.id));
  let steps = 0;
  for (const id of ids) {
    where = id;
    await page.evaluate(h => { location.hash = h; }, '#/learnml/' + id);
    await page.waitForSelector('#learnml .lr-steps [data-s="next"]', { timeout: 15000 }).catch(() => bad.push(`${id}: no step controls`));
    for (let k = 0; k < 80; k++) {
      const before = await page.$eval('#learnml .lr-steps', e => e.dataset.k).catch(() => null);
      // a locator, not an element handle: right after the hash changes the previous lesson's step bar can still be on
      // the page and is then replaced, which left a handle pointing at a removed button (CI, 16 Dec 2026)
      const next = page.locator('#learnml .lr-steps [data-s="next"]:not([disabled])').first();
      if (!(await next.count())) break;
      await next.click({ timeout: 5000 }); steps++; await page.waitForTimeout(250);
      if (await page.$eval('#learnml .lr-steps', e => e.dataset.k).catch(() => null) === before) break;
    }
  }
  await page.waitForTimeout(800);
  if (errors.length) bad.push(`${errors.length} console or page errors, for example:\n  ` + [...new Set(errors)].slice(0, 6).join('\n  '));

  await browser.close(); site.close();
  if (bad.length) { console.log(bad.join('\n')); console.log(`ML motion: ${bad.length} problems`); process.exit(1); }
  console.log(`ML motion: no size goes below zero mid-glide; ${ids.length} lessons, ${steps} steps with motion on, 0 console errors`);
})().catch(e => { console.error(e); process.exit(1); });
