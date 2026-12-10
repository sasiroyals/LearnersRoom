// The learning catalog (src/js/07a-catalog.js). Checks:
//   1. with no track registered in a hub area, its header tab is hidden and #/databases falls back to home,
//   2. once a track registers (a test-only fixture track here), the Databases tab appears, #/databases shows a hub
//      listing it with its stats, the home page lists it as a fifth track, and its row opens the track's page,
//   3. lrAreaBack() returns to the hub and the header tab stays lit on the hub,
//   4. the language tabs are hidden in the Databases area, and the phone tab bar fits without sideways scroll.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

let fails = 0;
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails++; };

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
  await require('./lib/site.cjs').routeSite(ctx, 'https://lr.test');
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto('https://lr.test/');
  await page.waitForSelector('#h-tracks .h-track');

  // 1
  const before = await page.evaluate(() => LR_CATALOG.tracks('databases').length);
  if (before === 0) {
    ok(await page.isHidden('.modes .tab[data-mode="databases"]'), 'Databases tab hidden while the area has no track');
    await page.evaluate(() => { location.hash = '#/databases'; });
    await page.waitForTimeout(200);
    ok(await page.isVisible('#home'), '#/databases with no track falls back to the home page');
  } else {
    console.log('skip 1: the site already registers ' + before + ' Databases track(s)');
  }

  // 2: a fixture track, registered only inside this test
  await page.evaluate(() => {
    LR_CATALOG.track({ id: 'test-fixture', area: 'databases', page: 'credits', title: 'Fixture track', blurb: 'Only exists inside check_catalog.', order: 99, stats: () => [[3, 'concepts']], progress: () => '' });
    LR_CATALOG.go('home');
  });
  ok(await page.isVisible('.modes .tab[data-mode="databases"]'), 'Databases tab appears once a track registers');
  const n = await page.evaluate(() => LR_CATALOG.all().length);
  // Home draws its track list a task after the first paint (renderHome's later queue), so wait for it.
  await page.waitForSelector('#home-tr-test-fixture', { timeout: 3000 }).catch(() => {});
  ok(await page.isVisible('#home-tr-test-fixture'), 'home track list includes the registered track');
  const head = await page.textContent('#h-tracks-h');
  ok(head.startsWith(['Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][n - 1]), `home heading counts tracks: "${head}"`);
  await page.click('.modes .tab[data-mode="databases"]');
  await page.waitForSelector('#hub [data-lr-track="test-fixture"]');
  ok(page.url().endsWith('#/databases'), 'the tab opens #/databases');
  ok(await page.isHidden('#home'), 'home is hidden on the hub');
  ok((await page.textContent('#hub h1')).trim() === 'Databases', 'hub title');
  ok((await page.textContent('#hub [data-lr-track="test-fixture"]')).includes('3 concepts'), 'hub row shows the track stats');
  ok(await page.getAttribute('.modes .tab[data-mode="databases"]', 'aria-selected') === 'true', 'header tab lit on the hub');
  ok(await page.isHidden('.top .tabs'), 'language tabs hidden in the Databases area');
  await page.click('#hub [data-lr-track="test-fixture"]');
  await page.waitForTimeout(200);
  ok(await page.isVisible('#credits') && await page.isHidden('#hub'), 'the row opens the track page');

  // 3
  await page.evaluate(() => { document.querySelector('#credits').insertAdjacentHTML('afterbegin', LR_CATALOG.back('databases')); });
  await page.click('#credits [data-lr-hub]');
  await page.waitForTimeout(200);
  ok(await page.isVisible('#hub') && page.url().endsWith('#/databases'), 'lrAreaBack returns to the hub');
  await page.goBack(); await page.waitForTimeout(200);
  await page.goBack(); await page.waitForTimeout(200);
  ok(await page.isVisible('#hub'), 'browser Back lands on the hub again');

  // 4
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => LR_CATALOG.go('databases'));
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(over <= 0, 'no sideways scroll on a phone');
  const clip = await page.$$eval('.modes .tab:not([hidden]) span', els => els.filter(e => e.scrollWidth > e.parentElement.clientWidth + 1).map(e => e.textContent));
  ok(clip.length === 0, 'every phone tab label fits its cell' + (clip.length ? ': ' + clip.join(', ') : ''));

  ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  console.log(fails ? `${fails} check(s) failed` : 'all catalog checks passed');
  process.exit(fails ? 1 : 0);
})();
