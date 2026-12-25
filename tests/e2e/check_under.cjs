// "Under the page" on Home (src/js/18a-under.js): the glass opens, every number and route comes from the live model,
// a mouse, a keyboard and a finger can all work it, it stops when nobody is looking, and with reduced motion it is still.
const { chromium } = require('playwright');
const site = require('./lib/site.cjs');

const bad = [];
let checked = 0;
const ok = (cond, what) => { checked++; if (!cond) { bad.push(what); console.log('  FAIL ' + what); } };

(async () => {
  const s = await site.serve();
  const browser = await chromium.launch();
  const open = async (w, h, theme, motion, touch) => {
    const ctx = await site.context(browser, { viewport: { width: w, height: h }, reducedMotion: motion, isMobile: !!touch, hasTouch: !!touch });
    await ctx.addInitScript(t => { try { localStorage.setItem('lr.theme', t); } catch (e) {} }, theme);
    const page = await ctx.newPage(), errs = [];
    page.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 300)));
    await page.goto(s.base + '/#/');
    await page.waitForFunction(() => window.up && up.el);
    return { ctx, page, errs };
  };
  const text = (p, q) => p.locator(q).textContent();
  const inked = p => p.evaluate(() => { const c = up.cv.getContext('2d').getImageData(0, 0, up.cv.width, up.cv.height).data; let n = 0; for (let i = 3; i < c.length; i += 40) if (c[i]) n++; return n / (c.length / 40); });

  for (const [w, h, theme, motion, touch] of [[1440, 900, 'dark', 'no-preference'], [1280, 720, 'light', 'reduce'], [900, 1100, 'dark', 'reduce'], [390, 844, 'light', 'no-preference', 1], [320, 568, 'dark', 'reduce', 1]]) {
    const where = `${w}x${h} ${theme} ${motion}`, { ctx, page, errs } = await open(w, h, theme, motion, touch);

    // the hero does not pay for it: nothing is painted until the section is near
    if (h < 1000 && !touch) ok(await page.evaluate(() => up.ready === false || document.querySelector('#h-up').getBoundingClientRect().top < innerHeight + 500), `${where}: painted too early`);
    await page.locator('#h-up').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => up.ready);
    ok(await inked(page) > .1, `${where}: the closed stack is drawn`);
    if (!touch || motion === 'reduce') ok(!(await page.locator('.up-lb >> nth=1').isVisible()) , `${where}: the layers' names are hidden while it is closed`);

    // nothing the words say may move the button: a mouse resting on it would fall off and on again
    const tops = await page.evaluate(() => { const was = [up.open, up.redis, up.hover], g = document.querySelector('#up-go'), out = new Set();
      for (const [o, r] of [[true, true], [true, false]]) for (const k of [-1, 1, 2, 3, 4]) { up.open = o; up.redis = r; up.hover = k; upSync(); out.add(Math.round(g.getBoundingClientRect().top - up.el.getBoundingClientRect().top)); }
      [up.open, up.redis, up.hover] = was; upSync(); return [...out]; });
    ok(tops.length === 1, `${where}: the button moves with the words: ${tops}`);

    // a mouse opens it by pointing: no click. Leaving folds it up again. With a finger it opens by itself.
    const st = () => page.evaluate(() => ({ open: up.open, keep: up.keep, redis: up.redis }));
    if (!touch) {
      const c = await page.locator('#up-c').boundingBox();
      await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2 - 20, { steps: 4 });
      ok((await st()).open, `${where}: pointing at the page opens it`);
      await page.mouse.move(2, 20); await page.waitForTimeout(1000);
      ok(!(await st()).open, `${where}: leaving folds it up`);
      await page.hover('#up-go'); ok((await st()).open && (await st()).redis, `${where}: pointing at the button opens it, Redis still on`);
      await page.hover('#up-h'); await page.hover('#up-go'); ok(!(await st()).redis, `${where}: resting on "Turn Redis off" shows it`);
      await page.hover('#up-h'); ok((await st()).redis, `${where}: and moving off gives it back`);
      await page.mouse.move(2, 20); await page.waitForTimeout(1000);
      // from the keyboard the same button opens it and it stays
      await page.focus('#up-go'); await page.keyboard.press('Enter');
    } else if (motion === 'reduce') await page.tap('#up-go');
    else { await page.locator('.up-cv').scrollIntoViewIfNeeded(); await page.locator('.up-cv').evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForFunction(() => up.open, null, { timeout: 5000 }).catch(() => ok(false, `${where}: opens by itself when in view`)); }
    ok((await st()).keep, `${where}: it stays open`);

    // open: the numbers on the page are the model's
    await page.waitForFunction(() => up.s.open[0] > .98, null, { timeout: 20000 });
    const M = await page.evaluate(() => { const of = (m, id) => Math.round(m.node[id].offered / UP_SPEC.rps * 100), a = upModel(true), b = upModel(false);
      return { app: of(a, 'app'), db: of(a, 'db'), dbOff: of(b, 'db'), errOff: Math.round(b.errPct) }; });
    ok(await text(page, '#up-num-n') === String(M.db), `${where}: ${await text(page, '#up-num-n')} reach the database, the model says ${M.db}`);
    ok((await text(page, '.up-lb >> nth=1')).includes(String(100 - M.app)), `${where}: the CDN's share`);
    ok(await text(page, '#up-go-t') === 'Turn Redis off', `${where}: the button offers the next step`);

    // every hundred lights split exactly as the model says, with Redis on and off
    const R = await page.evaluate(() => [true, false].map(on => { const F = up.F[on ? 'on' : 'off'], n = { 1: 0, 3: 0, 4: 0, fail: 0 }; for (let o = 0; o < 100; o++) { const r = upRoute(o, F, on); n[r.stop]++; if (r.fail) n.fail++; } return n; }));
    ok(R[0][1] === 100 - M.app && R[0][4] === M.db && R[0][3] === M.app - M.db && R[0].fail === 0, `${where}: routes with Redis ${JSON.stringify(R[0])}`);
    ok(R[1][1] === 100 - M.app && R[1][4] === M.dbOff && R[1][3] === 0 && R[1].fail === M.errOff, `${where}: routes without Redis ${JSON.stringify(R[1])}`);

    // look at one layer: by pointer, by finger, by keyboard
    if (!touch) {
      const b = await page.evaluate(() => { const r = up.cv.getBoundingClientRect(), Y = upSheets(true); return { x: r.left + r.width / 2, y: r.top + r.height / 2 + (Y[2] - 26) * up.S }; });
      await page.mouse.move(b.x, b.y);
      ok(await page.evaluate(() => upFocus()) === 2, `${where}: pointing at the app servers looks at them`);
      await page.mouse.move(2, h - 2);
      ok(await page.evaluate(() => upFocus()) === -1, `${where}: moving away lets go`);
      await page.locator('.up-lb >> nth=4').focus(); await page.keyboard.press('Enter');
    } else await page.locator('.up-lb >> nth=4').tap();
    ok(await page.evaluate(() => upFocus()) === 4 && await page.locator('.up-lb >> nth=4').getAttribute('aria-pressed') === 'true', `${where}: choosing Postgres looks at Postgres`);
    ok((await text(page, '#up-p')).startsWith('Hardly anything'), `${where}: the words follow`);

    // take Redis away
    await page.click('#up-go');
    await page.waitForFunction(n => document.querySelector('#up-num-n').textContent === String(n), M.dbOff, { timeout: 20000 });
    ok((await text(page, '#up-num-t')).includes(`${M.errOff} get an error`), `${where}: the errors are the model's`);
    await page.waitForFunction(() => up.s.hot[0] > .9, null, { timeout: 40000 });
    ok(true, 'Postgres heats up');
    await page.click('#up-go');
    await page.waitForFunction(n => document.querySelector('#up-num-n').textContent === String(n), M.db, { timeout: 20000 });
    ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, `${where}: no sideways scroll`);
    const small = await page.evaluate(() => [...document.querySelectorAll('#h-up button')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 43.5).map(b => b.id || b.textContent.trim()));
    ok(!small.length, `${where}: controls under 44px: ${small}`);

    // the theme changes under it; closing gives the start back
    await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme === 'dark' ? 'light' : 'dark');
    await page.waitForTimeout(200); ok(await inked(page) > .1, `${where}: drawn again after a theme change`);
    await page.click('#up-close');
    ok(await text(page, '#up-go-t') === 'Look underneath' && await page.evaluate(() => document.activeElement.id === 'up-go'), `${where}: closing returns to the start, focus kept`);

    // stillness
    if (motion === 'reduce') ok(await page.evaluate(() => up.raf) === 0, `${where}: reduced motion runs no loop`);
    else {
      ok(await page.evaluate(() => up.raf) !== 0, `${where}: runs while visible`);
      await page.evaluate(() => { const h = document.querySelector('#home'); h.scrollTop = 0; scrollTo(0, 0); }); await page.waitForTimeout(500);
      if (await page.evaluate(() => up.cv.getBoundingClientRect().top > innerHeight)) ok(await page.evaluate(() => up.raf) === 0, `${where}: stops off screen`);
      await page.evaluate(() => { location.hash = '#/dsa'; }); await page.waitForTimeout(1200);
      ok(await page.evaluate(() => up.raf) === 0, `${where}: stops on another page`);
      await page.evaluate(() => { location.hash = '#/'; }); await page.waitForFunction(() => mode === 'home');
    }
    ok(!errs.length, `${where}: page errors ${errs.join(' | ')}`);
    await ctx.close(); console.log('  ' + where);
  }
  await browser.close(); s.close();
  console.log(bad.length ? `\n${bad.length} of ${checked} checks failed` : `\nUnder the page: ${checked} checks passed`);
  process.exit(bad.length ? 1 : 0);
})();
