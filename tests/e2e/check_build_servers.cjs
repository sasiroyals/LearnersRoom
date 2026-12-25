// The playground's servers (src/js/24f-build-servers.js): adding one, killing one, bringing one back, from the panel's
// tiles and buttons and from the small bar above the clicked part, and what each does to the live numbers; the score
// card; the AI playground's own design; and that the page stays tidy at every size.
const { chromium } = require('playwright');
const site = require('./lib/site.cjs');
const bad = []; let n = 0;
const ok = (c, what) => { n++; if (!c) { bad.push(what); console.log('  FAIL ' + what); } };

(async () => {
  const s = await site.serve(), browser = await chromium.launch();
  const ctx = await site.context(browser, { viewport: { width: 1288, height: 800 } }), page = await ctx.newPage();
  page.on('pageerror', e => bad.push('page error ' + String(e).slice(0, 300)));
  const X = (f, a) => page.evaluate(f, a), part = id => X(i => { const B = LR_BUILD.state.B.nodes.find(x => x.id === i); return { n: B.n || 1, down: B.down || 0 }; }, id);
  const pick = async id => { if (await X(() => LR_BUILD.state.sel) !== id) await page.click(`#bd-rig .rig-n[data-id="${id}"] .rig-g`); };
  const util = id => X(i => LR_BUILD.solve().node[i].util, id);
  await page.goto(s.base + '/#/build'); await page.waitForSelector('#bd-rig .rig-n');
  await page.click('#build [data-preset="cached"]');
  ok(await page.getAttribute('#build [data-preset="cached"]', 'aria-pressed') === 'true', 'the chosen start is marked');

  // 1. the panel: tiles, kill, bring back, add
  await pick('app'); ok(await page.locator('#bd-srv [data-srv]').count() === 6, 'six app servers, six tiles');
  const before = await util('app');
  await page.click('#bd-kill'); await page.click('#bd-srv [data-srv="1"]');
  ok((await part('app')).down === 2 && await page.locator('#bd-srv .x').count() === 2 && await page.getAttribute('#bd-srv [data-srv="1"]', 'aria-pressed') === 'false', 'Kill one and a click on tile 2 leave two dead, tile 2 among them');
  ok(Math.abs(await util('app') / before - 1.5) < .02, 'four servers of six carry one and a half times the load');
  ok(/4 of 6 running/.test(await page.textContent('#bd-state')) && /2 down/.test(await page.textContent('#bd-rig .rig-n[data-id="app"] .rig-pct')), 'the panel and the floor both say two are down');
  await page.click('#bd-srv [data-srv="1"]'); ok((await part('app')).down === 1, 'a click on a dead tile brings that server back');
  await page.click('#bd-heal'); ok((await part('app')).down === 0 && await page.isHidden('#bd-heal'), 'Bring back clears the rest and the button goes');
  await page.click('#bd-add1'); await page.click('#bd-tile-add'); await page.click('#bd-one-more'); ok((await part('app')).n === 9, 'three ways to add a server');
  await page.click('#bd-less'); ok((await part('app')).n === 8 && await page.textContent('#bd-v-n') === '8', 'one fewer');
  for (let i = 0; i < 4; i++) await page.click('#bd-undo'); ok((await part('app')).n === 6, 'undo takes added servers back');

  // 2. the bar above the part does the same
  await pick('app'); await page.click('[data-bar="add"]'); await page.click('[data-bar="kill"]'); ok(JSON.stringify(await part('app')) === '{"n":7,"down":1}', 'the bar adds and kills');
  await page.click('[data-bar="heal"]'); ok((await part('app')).down === 0, 'the bar brings back');
  for (let i = 0; i < 7; i++) await page.click('[data-bar="kill"]');
  ok(await page.isDisabled('[data-bar="kill"]') && await page.isDisabled('#bd-kill') && /is down/.test(await page.textContent('.bd-say.bad')), 'with every server dead nothing is left to kill, and the score card says so');
  await page.click('#bd-heal'); await page.click('#bd-close'); ok(await page.isHidden('#bd-bar') && /How to build/.test(await page.textContent('#bd-side')), 'closing the panel puts the bar away');
  await pick('users'); ok(await page.isHidden('#bd-bar') && !await page.locator('#bd-srv').count(), 'the users have no servers'); await page.click('#bd-close');

  // 3. the score card follows the model; a scenario shows its progress and can be stopped
  const sc = await X(() => { const M = LR_BUILD.solve(); return [Math.round(100 - M.errPct) + '%', document.querySelector('.bd-sc b').textContent]; }); ok(sc[0] === sc[1], 'requests answered: ' + sc);
  await X(() => { LR_BUILD.state.speed = 16; }); await page.click('[data-scen="flash"]'); await page.waitForSelector('.bd-say.bad b', { timeout: 9000 });
  ok(/bottleneck/.test(await page.textContent('.bd-say')) && await page.isVisible('#bd-scenbar'), 'a flash sale names the bottleneck');
  await page.click('#bd-stop'); ok(await page.locator('#bd-stop').count() === 0 && await X(() => LR_BUILD.state.B.rps) === 8000, 'Stop ends it at the traffic it began with');

  // 4. the AI playground keeps a design of its own
  await page.goto(s.base + '/#/build/ai'); await page.waitForSelector('#bd-rig .rig-n[data-id="gpu"]');
  await pick('gpu'); await page.click('#bd-add1'); ok(await page.textContent('#bd-add1') === 'Add a GPU server' && (await part('gpu')).n === 4, 'GPU servers can be added');
  await page.reload(); await page.waitForSelector('#bd-rig .rig-n[data-id="gpu"]'); ok((await part('gpu')).n === 4, 'the AI design is kept');
  await page.goto(s.base + '/#/build'); await page.waitForSelector('#bd-rig .rig-n[data-id="cdn"]'); ok(true, '');

  // 5. tidy at every size: nothing sticks out of its card, no name on the floor touches another, the bar stays on the board
  for (const [w, h] of [[1288, 800], [1440, 900], [1920, 1080], [1100, 760], [820, 1100], [390, 844]]) for (const go of ['build', 'build/ai']) {
    await page.setViewportSize({ width: w, height: h }); await page.goto(s.base + '/#/' + go); await page.waitForSelector(`#bd-rig .rig-n[data-id="${go === 'build' ? 'cdn' : 'gpu'}"]`); await page.waitForTimeout(350);
    await pick(go === 'build' ? 'app' : 'gpu'); await page.waitForTimeout(80);
    const r = await X(() => { const out = [], R = e => e.getBoundingClientRect(), hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
      if (document.documentElement.scrollWidth > innerWidth) out.push('page wider than the window');
      const rig = R(document.querySelector('#bd-rig')), L = [...document.querySelectorAll('#bd-rig .rig-lbl')].map(e => [e.textContent, R(e)]);
      L.forEach(([t, a], i) => { if (a.left < rig.left - 1 || a.right > rig.right + 1 || a.bottom > rig.bottom + 1) out.push(t + ' off the board'); L.slice(i + 1).forEach(([u, b]) => { if (hit(a, b)) out.push(t + ' on ' + u); }); });
      const bar = R(document.querySelector('#bd-bar')); if (bar.left < rig.left - 1 || bar.right > rig.right + 1) out.push('bar off the board');
      document.querySelectorAll('.bd-top button,.bd-right button,.bd-part,#area-bar .ab-p').forEach(b => { if (b.offsetParent && b.scrollWidth > b.clientWidth + 1) out.push('cut: ' + b.textContent.trim()); });
      return out; });
    ok(!r.length, `#/${go} at ${w}x${h}: ${r.join(', ')}`);
  }
  await browser.close(); s.close();
  console.log(bad.length ? `check_build_servers: ${bad.length} of ${n} failed\n  ${bad.join('\n  ')}` : `check_build_servers: OK (${n} checks)`); process.exit(bad.length ? 1 : 0);
})();
