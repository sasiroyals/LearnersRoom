// Checks the DSA lesson desk in a real browser, for every lesson:
//   1. the live simulation sits in the centre (to the right of the guide column) and waits for Play (LR2-EDU-008),
//   2. every guide part (Story, Cost, Test yourself, Takeaways) renders on the left without restarting the simulation,
//   3. the natural-approach switch swaps what the centre shows, and the curriculum drawer opens and closes with Esc,
//   4. on a phone the simulation comes before the guide, and nothing throws along the way,
//   5. once playing, a lesson stops at most once, for its one guess (owner chose it, Phase 3), then runs to its
//      last step; Skip and "Turn off guesses" never block, and with guesses off nothing stops it,
//   6. predictions are asked only from "Test yourself", on the real run, and "See it happen" plays that step,
//   7. the code panel collapses and returns, focus mode hides both side panels, and the step card follows the run.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const browser = await chromium.launch();
  const bad = [], errors = [];
  const open = async (vp) => {
    const page = await browser.newPage({ viewport: vp });
    page.on('pageerror', e => errors.push(e.message));
    await page.route('https://fonts.googleapis.com/**', r => r.abort());
    await page.route('https://cdn.jsdelivr.net/**', r => r.abort());
    await require('./lib/site.cjs').openSite(page);
    return page;
  };
  const page = await open({ width: 1440, height: 900 });
  const ids = await page.evaluate(() => window.LR_DSA.lessons.map(L => L.id));
  for (const id of ids) {
    await page.evaluate(i => window.LR_DSA.open(i, 'problem'), id);
    await page.waitForTimeout(50);
    const g = await page.locator('#ds-guide').boundingBox(), c = await page.locator('#ds-main').boundingBox();
    if (!g || !c || !(g.x + g.width <= c.x + 1)) bad.push(`${id}: the guide is not to the left of the simulation`);
    const lab = await page.evaluate(i => !!window.LR_DSA.labs[window.LR_DSA.lessons.find(L => L.id === i).sims[0]], id);
    if (!lab) {
      if (!(await page.locator('#ds-main .ds-stage').count())) bad.push(`${id}: no simulation in the centre`);
      const playing = await page.evaluate(() => window.LR_DSA.state.player && window.LR_DSA.state.player.play);
      if (playing) bad.push(`${id}: the simulation started playing on open`);
    }
    await page.evaluate(() => { if (window.LR_DSA.state.player) window.LR_DSA.state.player.mark = 1; });
    for (const ch of ['cost', 'test', 'takeaways', 'story']) {
      await page.click(`.ds-gtabs [data-ch="${ch}"]`);
      if ((await page.locator('#ds-chbody .ds-read').count()) === 0) bad.push(`${id}: guide part ${ch} is empty`);
      if (await page.locator(`.ds-gtabs [data-ch="${ch}"][aria-selected="true"]`).count() !== 1) bad.push(`${id}: tab ${ch} not selected`);
    }
    if (!lab) {
      const same = await page.evaluate(() => window.LR_DSA.state.player.mark === 1 && window.LR_DSA.state.player.alive);
      if (!same) bad.push(`${id}: switching guide parts restarted the simulation`);
      const sw = page.locator('#ds-sw [data-si]');
      if (await sw.count() > 1) {
        await sw.last().click();
        const s = await page.evaluate(() => window.LR_DSA.state.player.A.id);
        const want = await sw.last().getAttribute('data-si');
        if (s !== want) bad.push(`${id}: the switch did not show ${want}`);
      }
    }
  }
  /* 5. playback with the one guess */
  if (await page.locator('text=/predict what happens/i').count()) bad.push('a "predict what happens" button is still on the page');
  let guessed = 0, skipped = 0;
  for (const [n0, id] of ids.entries()) {
    const lab = await page.evaluate(i => !!window.LR_DSA.labs[window.LR_DSA.lessons.find(L => L.id === i).sims[0]], id);
    if (lab) continue;
    await page.evaluate(i => window.LR_DSA.open(i, 'story'), id);
    const play = () => page.evaluate(() => new Promise(res => {
      const P = window.LR_DSA.state.player; P.speed = 64; let stalls = 0; P.start();
      const iv = setInterval(() => {
        const end = P.i === P.run.steps.length - 1;
        if (document.querySelector('#ds-main .ds-ask')) { clearInterval(iv); res('a question appeared in the stage'); }
        if (end) { clearInterval(iv); res(''); }
        else if (!P.play) { clearInterval(iv); res(document.querySelector('#ds-main .lr-guess') ? 'guess' : `playback stopped by itself at step ${P.i + 1}`); }
        else if (++stalls > 400) { clearInterval(iv); res('did not reach the end in time'); }
      }, 25);
    }));
    let r = await play();
    if (r === 'guess') {
      const G = await page.evaluate(() => { const P = window.LR_DSA.state.player, g = P.guess(); return { at: P.i, j: g.j, n: g.opts.length, ok: g.opts.filter(x => x.ok).length }; });
      if (G.at !== G.j || G.n < 2 || G.ok !== 1) bad.push(`${id}: the guess is malformed ${JSON.stringify(G)}`);
      if (n0 % 2) { await page.click('#ds-main .lr-guess [data-gx="skip"]'); skipped++; }
      else { await page.click('#ds-main .lr-guess [data-g="0"]'); if (!(await page.locator('#ds-main .lr-guess .ok').count())) bad.push(`${id}: the guess shows no right answer`); await page.click('#ds-main .lr-guess [data-gx="go"]'); guessed++; }
      if (await page.evaluate(() => window.LR_DSA.state.player.i) !== G.at + 1) bad.push(`${id}: answering the guess did not move on one step`);
      r = await play();
      if (r === 'guess') r = 'the guess came back after it was answered';
    } else if (!r) bad.push(`${id}: no guess in the lesson's normal path`);
    if (r) bad.push(`${id}: ${r}`);
    const now = await page.locator('#ds-now').textContent();
    const n = await page.evaluate(() => window.LR_DSA.state.player.run.steps.length);
    if (!now.includes(`${n} of ${n}`)) bad.push(`${id}: the step card did not follow the simulation to its last step`);
    if (!(await page.evaluate(() => window.LR_DSA.done(window.LR_DSA.state.id)))) bad.push(`${id}: watching to the end was not recorded`);
  }
  /* 5b. "Turn off guesses": nothing stops playback afterwards, in any lesson */
  {
    const first = ids.find(i => i === 'binary-search');
    await page.evaluate(i => window.LR_DSA.open(i, 'story'), first);
    await page.evaluate(() => { const P = window.LR_DSA.state.player; P.go(P.guess() ? 0 : 0, true); });
    const j = await page.evaluate(() => { const P = window.LR_DSA.state.player; P.go(0, true); for (let k = 0; k < P.run.steps.length && !document.querySelector('#ds-main .lr-guess'); k++) P.go(P.i + 1); return !!document.querySelector('#ds-main .lr-guess'); });
    if (!j) bad.push('binary-search: no guess when stepping with Next');
    else await page.click('#ds-main .lr-guess [data-gx="off"]');
    for (const id of ['linear-search', 'binary-search']) {
      await page.evaluate(i => window.LR_DSA.open(i, 'story'), id);
      const r = await page.evaluate(() => new Promise(res => { const P = window.LR_DSA.state.player; P.speed = 64; P.start(); let s = 0;
        const iv = setInterval(() => { if (P.i === P.run.steps.length - 1) { clearInterval(iv); res(''); } else if (!P.play) { clearInterval(iv); res('stopped at step ' + (P.i + 1) + ' with guesses off'); } else if (++s > 400) { clearInterval(iv); res('slow'); } }, 25); }));
      if (r) bad.push(`${id}: ${r}`);
    }
    await page.evaluate(() => localStorage.removeItem('lr.dsa.guess.off'));
  }
  /* 6. predictions on demand */
  let asked = 0;
  for (const id of ids) {
    await page.evaluate(i => window.LR_DSA.open(i, 'test'), id);
    const pk = page.locator('#ds-chbody [data-pk]');
    for (let k = 0; k < await pk.count(); k++) {
      await page.evaluate(() => { const P = window.LR_DSA.state.player; P.stop(); P.go(0, true); });
      await pk.nth(k).click();
      const ask = page.locator('#ds-pask .ds-ask');
      if (!(await ask.count())) { const msg = await page.locator('#ds-pask').textContent(); if (!/never reaches/.test(msg)) bad.push(`${id}: prediction ${k} did nothing`); continue; }
      const st = await page.evaluate(() => { const P = window.LR_DSA.state.player; return { i: P.i, play: P.play }; });
      if (st.play) bad.push(`${id}: the simulation kept playing under an open prediction`);
      const opts = page.locator('#ds-pask [data-o]'), m = await opts.count();
      await opts.first().click();
      if (!(await page.locator('#ds-pask .ds-ask-o .ok').count())) bad.push(`${id}: prediction ${k} shows no right answer`);
      await page.click('#ds-pask [data-a2="go"]');
      const i2 = await page.evaluate(() => window.LR_DSA.state.player.i);
      if (i2 !== st.i + 1) bad.push(`${id}: "See it happen" did not play the next step`);
      if (m < 2) bad.push(`${id}: prediction ${k} has fewer than two options`);
      asked++;
    }
  }
  console.log(`guesses: ${guessed} answered, ${skipped} skipped`);
  /* 7. code panel and focus mode */
  await page.evaluate(() => window.LR_DSA.open('binary-search', 'story'));
  await page.click('#ds-player .ds-stage-top [data-a="code"]');
  if (!(await page.locator('#ds-player .ds-ws.noside').count()) || await page.locator('#ds-player .ds-side').isVisible()) bad.push('the code panel did not collapse');
  await page.evaluate(() => window.LR_DSA.open('two-pointers', 'story'));
  if (!(await page.locator('#ds-player .ds-ws.noside').count())) bad.push('hiding the code panel was not remembered');
  await page.click('#ds-player .ds-stage-top [data-a="code"]');
  if (!(await page.locator('#ds-player .ds-side').isVisible())) bad.push('the code panel did not come back');
  await page.keyboard.press('f');
  if (!(await page.locator('.ds-lesson.focus').count()) || await page.locator('#ds-guide').isVisible() || await page.locator('#ds-player .ds-side').isVisible()) bad.push('focus mode did not hide the side panels');
  await page.click('#ds-unfocus');
  if (!(await page.locator('#ds-guide').isVisible())) bad.push('leaving focus mode did not bring the guide back');

  await page.click('#ds-navt');
  if (await page.locator('#ds-nav').isHidden()) bad.push('the curriculum drawer did not open');
  await page.keyboard.press('Escape');
  if (await page.locator('#ds-nav').isVisible()) bad.push('Esc did not close the curriculum drawer');
  if (await page.evaluate(() => location.hash) === '') bad.push('no route');
  await page.close();

  const phone = await open({ width: 390, height: 844 });
  await phone.evaluate(() => window.LR_DSA.open('array-max', 'problem'));
  const s = await phone.locator('#ds-main').boundingBox(), t = await phone.locator('.ds-gtabs').boundingBox();
  if (!(s.y < t.y)) bad.push('phone: the simulation should come before the guide');
  const wide = await phone.evaluate(() => document.documentElement.scrollWidth);
  if (wide > 390) bad.push(`phone: page scrolls sideways (${wide}px)`);
  await phone.close();

  await browser.close();
  errors.forEach(e => bad.push('page error: ' + e));
  if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
  console.log(`DSA lessons: ${ids.length} lessons keep the live simulation in the centre with the guide on the left, wait for Play, stop once for their guess, then play to the end, and ${asked} predictions open only on request`);
})();
