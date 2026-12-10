// Loading, retry and empty states on the split site (Phase 2 B13), at the six screen sizes in both themes.
//   1. while a track downloads, the page says so (the thin progress bar, cursor) and nothing jumps
//   2. a track that does not download: the "Try again" panel is fully on screen, readable, focused, and works
//   3. empty states a new learner meets (My Plan, Practice, Tony): a heading and a next step, never a blank page
//   4. reduced motion: Home's hero and the loading bar do not animate
// LR_STATES_SHOTS=<dir> saves a screenshot of each state for the report.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const site = require('./lib/site.cjs');

const SIZES = [[1920, 1080], [1440, 900], [1280, 800], [768, 1024], [390, 844], [320, 568]];
const SHOTS = process.env.LR_STATES_SHOTS || null;
const bad = [];
let checked = 0;

async function open(browser, s, w, h, theme, setup, motion) {
  const ctx = await site.context(browser, { viewport: { width: w, height: h }, reducedMotion: motion || 'no-preference', isMobile: w < 700, hasTouch: w < 700 });
  await ctx.addInitScript(t => { try { localStorage.setItem('lr.theme', t); } catch (e) {} }, theme);
  if (setup) await setup(ctx);
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  return { ctx, page, errs };
}
const shot = async (page, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); } };
const overflow = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

(async () => {
  const s = await site.serve();
  const browser = await chromium.launch();
  for (const [w, h] of SIZES) for (const theme of ['light', 'dark']) {
    const where = `${w}x${h} ${theme}`;

    // 1 + 2: a slow, then failing track (SQL), then Try again once the network is back
    {
      let mode = 'hold', release;
      const gate = new Promise(r => { release = r; });
      const { ctx, page, errs } = await open(browser, s, w, h, theme, c => c.route(/\/b\/sql\./, async r => { if (mode === 'hold') { await gate; return r.abort(); } return r.continue(); }));
      await page.goto(s.base + '/#/');
      await page.waitForTimeout(400);
      await page.evaluate(() => { location.hash = '#/sql'; });
      await page.waitForTimeout(300);
      const loading = await page.evaluate(() => ({ on: document.body.classList.contains('lr-fetching'), bar: getComputedStyle(document.body, '::before').height }));
      if (!loading.on || loading.bar !== '3px') bad.push(`${where}: no loading sign while the track downloads (${JSON.stringify(loading)})`);
      await shot(page, `loading-${w}x${h}-${theme}`);
      release();
      const panel = await page.waitForSelector('#lr-retry', { timeout: 10000 }).catch(() => null);
      if (!panel) bad.push(`${where}: no "Try again" panel when the track does not download`);
      else {
        const r = await page.evaluate(() => { const p = document.getElementById('lr-retry'), b = p.getBoundingClientRect(), st = getComputedStyle(p), btn = p.querySelector('button');
          return { l: b.left, t: b.top, r: b.right, btm: b.bottom, vw: innerWidth, vh: innerHeight, fs: parseFloat(getComputedStyle(p.querySelector('span')).fontSize), focus: document.activeElement === btn, bg: st.backgroundColor, role: p.getAttribute('role') }; });
        if (r.l < 0 || r.t < 0 || r.r > r.vw + 0.5 || r.btm > r.vh + 0.5) bad.push(`${where}: "Try again" panel is not fully on screen ${JSON.stringify(r)}`);
        if (r.fs < 12) bad.push(`${where}: "Try again" text is ${r.fs}px`);
        if (!r.focus) bad.push(`${where}: "Try again" does not have focus`);
        if (r.role !== 'alert') bad.push(`${where}: the panel is not announced (role ${r.role})`);
        if (await overflow(page) > 1) bad.push(`${where}: the page scrolls sideways with the panel open`);
        await shot(page, `retry-${w}x${h}-${theme}`);
        mode = 'pass';
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => lrLoaded.has('sql') && !document.getElementById('lr-retry') && !document.body.classList.contains('lr-fetching'), null, { timeout: 15000 })
          .catch(() => bad.push(`${where}: Try again (keyboard) did not load the track`));
        if (await page.evaluate(() => mode) !== 'sql') bad.push(`${where}: after Try again the SQL page is not shown`);
      }
      errs.filter(e => !/sql/.test(e)).forEach(e => bad.push(`${where}: ${e}`));
      checked += 2;
      await ctx.close();
    }

    // 3: what a brand-new learner sees on pages that depend on their own progress
    {
      const { ctx, page, errs } = await open(browser, s, w, h, theme);
      for (const hash of ['#/plan', '#/practice', '#/tony']) {
        await page.goto(s.base + '/' + hash);
        await page.waitForFunction(() => !document.body.classList.contains('lr-fetching'), null, { timeout: 20000 }).catch(() => {});
        await page.waitForTimeout(500);
        const st = await page.evaluate(() => { const sec = [...document.querySelectorAll('main section, #app > section, section')].find(x => x.offsetParent && x.getBoundingClientRect().height > 50);
          const txt = sec ? sec.innerText.trim() : '', act = sec ? [...sec.querySelectorAll('button, a[href], input, textarea')].filter(b => b.offsetParent && !b.disabled).length : 0;
          return { words: txt.split(/\s+/).filter(Boolean).length, act, h: !!(sec && sec.querySelector('h1, h2')) }; });
        if (st.words < 8 || !st.act || !st.h) bad.push(`${where} ${hash}: empty state has ${st.words} words, ${st.act} controls, heading ${st.h}`);
        if (await overflow(page) > 1) bad.push(`${where} ${hash}: the page scrolls sideways`);
        await shot(page, `empty-${hash.slice(2)}-${w}x${h}-${theme}`);
        checked++;
      }
      errs.forEach(e => bad.push(`${where} empty states: ${e}`));
      await ctx.close();
    }
  }

  // 4: reduced motion
  {
    const { ctx, page, errs } = await open(browser, s, 1280, 800, 'light', c => c.addInitScript(() => { window.__raf = 0; const R = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => { window.__raf++; return R(f); }; }), 'reduce');
    await page.goto(s.base + '/');
    await page.waitForTimeout(2500);
    await page.evaluate(() => { window.__raf = 0; });
    await page.waitForTimeout(2000);
    const st = await page.evaluate(() => ({ raf: window.__raf, anim: document.getAnimations().filter(a => a.playState === 'running' && a.effect.getTiming().iterations === Infinity).length }));
    if (st.raf > 5 || st.anim) bad.push(`reduced motion: Home still animates (${st.raf} frames in 2 s, ${st.anim} endless animations)`);
    await page.evaluate(() => document.body.classList.add('lr-fetching'));
    const bar = await page.evaluate(() => getComputedStyle(document.body, '::before').animationName);
    if (bar !== 'none') bad.push(`reduced motion: the loading bar animates (${bar})`);
    errs.forEach(e => bad.push('reduced motion: ' + e));
    checked += 2;
    await ctx.close();
  }

  await browser.close(); s.close();
  if (bad.length) { console.log(bad.join('\n')); console.log(`check_states: ${bad.length} problem(s)`); process.exit(1); }
  console.log(`ok check_states: loading sign, "Try again" (on screen, focused, announced, works from the keyboard) and new-learner empty states at 6 sizes in both themes; reduced motion stills Home and the loading bar (${checked} checks)`);
})().catch(e => { console.error(e); process.exit(1); });
