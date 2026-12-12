// The NoSQL module (#/nosql, src/js/4*-nosql-*.js). Checks:
//   1. the Databases hub lists the NoSQL track, and #/nosql lists every lesson; no empty section tabs are shown,
//   2. every lesson opens with its simulation waiting for Play, and plays when asked (the step advances without a click), the model
//      label above the stage names the engine that computes it, and the guide's five parts all render,
//   3. every input of every simulation (each option of each choice) recomputes without an error,
//   4. every "Try it" button sets the simulation's inputs and replays it from the first step,
//   5. playing to the last step marks the lesson watched and the index shows it; quiz answers are kept,
//   6. keyboard: Space pauses, → steps, F hides the guide; the site search finds a lesson by name,
//   7. phone and tablet: nothing overflows the page sideways; dark theme renders the stage.
// Set SHOTS=dir to save screenshots.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const SHOTS = process.env.SHOTS;
let fails = 0;
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails++; };

async function site(browser, opts) {
  const ctx = await browser.newContext(opts);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
  await require('./lib/site.cjs').routeSite(ctx, 'https://lr.test');
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  return { ctx, page, errors };
}

(async () => {
  const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  const { ctx, page, errors } = await site(browser, { viewport: { width: 1440, height: 900 }, deviceScaleFactor: SHOTS ? 2 : 1 });
  await page.goto('https://lr.test/#/databases');
  await page.waitForTimeout(300);

  // 1
  ok(await page.isVisible('#hub') && (await page.textContent('#hub')).includes('NoSQL and Distributed Databases'), 'the Databases hub lists the NoSQL track');
  await page.evaluate(() => { location.hash = '#/nosql'; });
  await page.waitForSelector('#nosql .ds-mods');
  await page.evaluate(() => lrNeed('nq-l'));   // every lesson's text (Phase 2B: one bundle per lesson, nq-l brings them all) (test hook below)
  const data = await page.evaluate(() => ({ tracks: LR_NOSQL.data.tracks, lessons: LR_NOSQL.data.lessons.map(L => ({ id: L.id, title: L.title, sim: L.sim, tries: L.tries, quiz: L.quiz.length })), sims: Object.fromEntries(Object.entries(LR_NOSQL.sims).map(([k, S]) => [k, { engine: S.engine, controls: S.controls.map(c => ({ k: c.k, type: c.type, opts: c.opts ? c.opts.map(o => o[0]) : null, def: c.def })) }])) }));
  const rows = await page.$$eval('#nosql [data-les]:not(.ds-cont)', b => b.map(x => x.dataset.les));
  ok(data.lessons.length >= 14 && data.lessons.every(L => rows.includes(L.id)), `the index lists all ${data.lessons.length} lessons`);
  const tabs = await page.$$eval('#nosql .ds-tabs [data-tab]', b => b.map(x => x.dataset.tab));
  ok(tabs.length === 0 || tabs.length > 1, `section tabs only when more than one section exists (${tabs.join(', ') || 'Learn only'})`);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'index.png') });

  // 2 and 4: every lesson
  for (const L of data.lessons) {
    await page.evaluate(id => LR_NOSQL.open(id), L.id);
    await page.waitForSelector('#nq-player .nq-canvas');
    const i0 = await page.evaluate(() => LR_NOSQL.player().i);
    await page.waitForTimeout(700);
    ok(await page.evaluate(i => !LR_NOSQL.player().play && LR_NOSQL.player().i === i, i0), `${L.id}: waits for Play on open (LR2-EDU-008)`);
    await page.evaluate(() => LR_NOSQL.player().start());
    await page.waitForTimeout(4000);   // a step dwells up to 3.6 s (nqDwell)
    const i1 = await page.evaluate(() => LR_NOSQL.player().i);
    const badge = await page.textContent('#nq-player .nq-model');
    const err = await page.$('#nq-player .nq-err');
    ok(i1 > i0 && !err, `${L.id}: the simulation plays when asked (step ${i0 + 1} → ${i1 + 1})`);
    const want = await page.evaluate(sim => { const E = { doc: 'Document engine', redis: 'Redis model', ddb: 'DynamoDB model', dist: 'Cluster model', vector: 'Vector maths', graph: 'Graph model', ts: 'Time-series model', calc: 'Capacity model' }; return E[LR_NOSQL.sims[sim].engine]; }, L.sim);
    ok(!!want && badge.startsWith(want), `${L.id}: the stage says what computes it ("${want}")`);
    for (const ch of ['story', 'try', 'real', 'trade', 'test']) {
      await page.click(`#nq-gt-${ch}`);
      const n = await page.$eval('#nq-chbody', el => el.textContent.trim().length);
      if (n < 60) ok(false, `${L.id}: guide part ${ch} is empty`);
    }
    await page.click('#nq-gt-try');
    for (let t = 0; t < L.tries.length; t++) {
      await page.evaluate(() => LR_NOSQL.player().stop());
      await page.evaluate(() => LR_NOSQL.player().go(1, true));
      await page.click(`[data-try="${t}"]`);
      await page.waitForTimeout(120);
      const st = await page.evaluate(() => { const P = LR_NOSQL.player(); return { p: P.p, i: P.i, err: P.err, html: document.querySelector('#nq-player .nq-canvas').innerHTML }; });
      const set = L.tries[t].set;
      const applied = Object.entries(set).every(([k, v]) => String(st.p[k]) === String(v));
      ok(applied && st.i === 0 && !st.err && !st.html.includes('nq-err'), `${L.id}: try ${t + 1} sets ${JSON.stringify(set)} and replays from step 1`);
    }
    if (SHOTS) { await page.click('#nq-gt-story'); await page.evaluate(() => { const P = LR_NOSQL.player(); P.stop(); P.go(Math.floor(P.run.steps.length * .6), true); }); await page.waitForTimeout(200); await page.screenshot({ path: path.join(SHOTS, L.id + '.png') }); }
  }

  // 3: every option of every choice, on the page's own player
  let combos = 0, bad = [];
  for (const [id, S] of Object.entries(data.sims)) {
    const res = await page.evaluate(([id, S]) => {
      const out = [];
      for (const c of S.controls) {
        const vals = c.type === 'seg' || c.type === 'select' ? c.opts : c.type === 'range' ? null : [c.def];
        if (!vals) continue;
        for (const v of vals) {
          const p = {}; S.controls.forEach(x => p[x.k] = x.def); p[c.k] = typeof c.def === 'number' ? +v : v;
          try { const r = LR_NOSQL.sims[id].run(p); if (!r.steps.length) throw Error('no steps'); r.steps.forEach(s => { if (!s.note) throw Error('a step has no caption'); const h = LR_NOSQL.sims[id].draw(s.view, p); if (!h || /nq-err/.test(h)) throw Error('draw failed'); }); out.push(null); }
          catch (e) { out.push(`${c.k}=${v}: ${e.message}`); }
        }
      }
      return out;
    }, [id, S]);
    combos += res.length; bad.push(...res.filter(Boolean).map(x => id + ' ' + x));
  }
  ok(!bad.length, `every option of every input recomputes (${combos} runs)${bad.length ? ': ' + bad.slice(0, 3).join('; ') : ''}`);

  // 5
  const first = data.lessons[0].id;
  await page.evaluate(id => { localStorage.removeItem('lr.nosql.' + id); LR_NOSQL.open(id); }, first);
  await page.waitForSelector('#nq-player .nq-canvas');
  await page.evaluate(() => { const P = LR_NOSQL.player(); P.stop(); P.go(P.run.steps.length - 1); });
  ok(await page.evaluate(id => JSON.parse(localStorage.getItem('lr.nosql.' + id)).watched === 1, first), 'reaching the last step marks the lesson watched');
  await page.click('#nq-gt-test');
  const nq = data.lessons[0].quiz;
  for (let i = 0; i < nq; i++) await page.click(`[data-q="${i}"][data-o="0"]`);
  ok(await page.evaluate(id => { const q = JSON.parse(localStorage.getItem('lr.nosql.' + id)).quiz; return q && q.of > 0; }, first), 'answering every question records the quiz');
  await page.click('#nq-back');
  await page.waitForSelector('#nosql .ds-mods');
  ok(await page.isVisible(`#nosql [data-les="${first}"] .ds-st.done`), 'the index shows the watched lesson as complete');

  // 6
  await page.evaluate(id => LR_NOSQL.open(id), data.lessons[1].id);
  await page.waitForSelector('#nq-player .nq-canvas');
  await page.click('#nq-player .nq-canvas');
  await page.keyboard.press('Space');   // the lesson waits for Play on open (LR2-EDU-008)
  ok(await page.evaluate(() => LR_NOSQL.player().play), 'Space plays');
  await page.keyboard.press('Space');
  ok(await page.evaluate(() => !LR_NOSQL.player().play), 'Space pauses');
  const s0 = await page.evaluate(() => LR_NOSQL.player().i);
  await page.keyboard.press('ArrowRight');
  ok(await page.evaluate(s => LR_NOSQL.player().i === s + 1, s0), '→ steps forward');
  await page.keyboard.press('f');
  ok(await page.isHidden('#nq-guide') && await page.isVisible('#nq-unfocus'), 'F hides the guide; a button brings it back');
  await page.click('#nq-unfocus');
  ok(await page.isVisible('#nq-guide'), 'the guide comes back');
  await page.keyboard.press('/');
  await page.fill('#sx-q', 'quorum reads');
  await page.waitForTimeout(100);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  ok(await page.evaluate(() => LR_NOSQL.state.id === 'quorum' && location.hash.startsWith('#/nosql/quorum')), 'site search opens the quorum lesson');
  ok(!errors.length, 'no page errors on desktop' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await ctx.close();

  // 7
  for (const [name, vp, dark] of [['phone', { width: 390, height: 844 }, false], ['tablet', { width: 820, height: 1180 }, false], ['dark', { width: 1440, height: 900 }, true]]) {
    const s = await site(browser, { viewport: vp, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: name !== 'dark' });
    if (dark) await s.page.addInitScript(() => localStorage.setItem('lr.theme', 'dark'));
    for (const id of ['why-nosql', 'document-db', 'quorum']) {
      await s.page.goto('https://lr.test/#/nosql/' + id);
      await s.page.waitForSelector('#nq-player .nq-canvas');
      await s.page.waitForTimeout(1500);
      const over = await s.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      ok(over <= 1, `${name} ${id}: no sideways page scroll (${over}px)`);
      ok(await s.page.isVisible('#nq-player .ds-ctl'), `${name} ${id}: playback controls visible`);
      if (dark) ok(await s.page.evaluate(() => document.documentElement.dataset.theme === 'dark' && getComputedStyle(document.querySelector('.nq-stage')).backgroundColor !== 'rgb(255, 255, 255)'), `dark ${id}: the stage uses the dark theme`);
      if (SHOTS) await s.page.screenshot({ path: path.join(SHOTS, `${name}-${id}.png`), fullPage: name !== 'dark' });
    }
    ok(!s.errors.length, `no page errors on ${name}` + (s.errors.length ? ': ' + s.errors[0] : ''));
    await s.ctx.close();
  }

  await browser.close();
  console.log(fails ? `${fails} check(s) failed` : 'all NoSQL checks pass');
  process.exit(fails ? 1 : 0);
})();
