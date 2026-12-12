// The LLMs and AI Engineering module (#/llms, src/js/6*-llm-*.js). Checks:
//   1. the LLMs hub (#/llm) shows the track with its live picture, and #/llms lists every lesson,
//   2. every lesson opens with its simulation waiting for Play, and plays when asked, the label above the stage names what computes it
//      (teaching model, BPE tokenizer or text maths), and the guide's five parts all render,
//   3. every option of every choice recomputes without an error; a word the model does not know is refused in words,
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
  await page.goto('https://lr.test/#/llm');
  await page.waitForTimeout(400);

  // 1
  ok(await page.isVisible('#hub') && (await page.textContent('#hub')).includes('How LLMs Work'), 'the LLMs hub lists the track');
  const w0 = await page.$$eval('#hub .lm-live .lm-tok', x => x.length);
  await page.waitForTimeout(1700);
  const w1 = await page.$$eval('#hub .lm-live .lm-tok', x => x.length);
  ok(w0 > 0 && w1 !== w0, `the hub card's picture is live: the model writes another word (${w0} → ${w1} words)`);
  await page.evaluate(() => { location.hash = '#/llms'; });
  await page.waitForSelector('#llms .ds-mods');
  await page.evaluate(() => lrNeed('lm-l'));   // every lesson's text (Phase 2B: one bundle per lesson, lm-l brings them all) (test hook below)
  const data = await page.evaluate(() => ({ tracks: LR_LLM.data.tracks, lessons: LR_LLM.data.lessons.map(L => ({ id: L.id, title: L.title, sim: L.sim, tries: L.tries, quiz: L.quiz.length })), sims: Object.fromEntries(Object.entries(LR_LLM.sims).map(([k, S]) => [k, { engine: S.engine, controls: S.controls.map(c => ({ k: c.k, type: c.type, opts: c.opts ? c.opts.map(o => o[0]) : null, def: c.def })) }])) }));
  const rows = await page.$$eval('#llms [data-lmles]:not(.ds-cont)', b => b.map(x => x.dataset.lmles));
  await page.$$eval('#llms [data-lmmod]', b => b.forEach(x => { if (x.getAttribute('aria-expanded') !== 'true') x.click(); }));
  const rows2 = await page.$$eval('#llms [data-lmles]:not(.ds-cont)', b => b.map(x => x.dataset.lmles));
  ok(data.lessons.length >= 17 && data.lessons.every(L => rows2.includes(L.id)), `the index lists all ${data.lessons.length} lessons`);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'index.png') });

  // 2 and 4: every lesson
  for (const L of data.lessons) {
    await page.evaluate(id => LR_LLM.open(id), L.id);
    await page.waitForSelector('#lm-player .nq-canvas');
    const i0 = await page.evaluate(() => LR_LLM.player().i);
    await page.waitForTimeout(700);
    ok(await page.evaluate(i => !LR_LLM.player().play && LR_LLM.player().i === i, i0), `${L.id}: waits for Play on open (LR2-EDU-008)`);
    await page.evaluate(() => LR_LLM.player().start());
    await page.waitForTimeout(4000);   // a step dwells up to 3.6 s (nqDwell)
    const i1 = await page.evaluate(() => LR_LLM.player().i);
    const badge = await page.textContent('#lm-player .nq-model');
    const err = await page.$('#lm-player .nq-err');
    ok(i1 > i0 && !err, `${L.id}: the simulation plays when asked (step ${i0 + 1} → ${i1 + 1})`);
    const want = await page.evaluate(sim => { const E = { model: 'Teaching model', bpe: 'BPE tokenizer', text: 'Text maths', serve: 'Serving model', search: 'Search engine', app: 'App runtime' }; return E[LR_LLM.sims[sim].engine]; }, L.sim);
    ok(!!want && badge.startsWith(want), `${L.id}: the stage says what computes it ("${want}")`);
    for (const ch of ['story', 'try', 'real', 'trade', 'test']) {
      await page.click(`#lm-gt-${ch}`);
      const n = await page.$eval('#lm-chbody', el => el.textContent.trim().length);
      if (n < 60) ok(false, `${L.id}: guide part ${ch} is empty`);
    }
    await page.click('#lm-gt-try');
    for (let t = 0; t < L.tries.length; t++) {
      await page.evaluate(() => LR_LLM.player().stop());
      await page.evaluate(() => LR_LLM.player().go(1, true));
      await page.click(`[data-try="${t}"]`);
      await page.waitForTimeout(120);
      const st = await page.evaluate(() => { const P = LR_LLM.player(); return { p: P.p, i: P.i, err: P.err, html: document.querySelector('#lm-player .nq-canvas').innerHTML }; });
      const set = L.tries[t].set;
      const applied = Object.entries(set).every(([k, v]) => String(st.p[k]) === String(v));
      const refusal = /not in/i.test(L.tries[t].see);   // a try that shows the model refusing an unknown word
      ok(applied && st.i === 0 && (refusal ? /not in them/i.test(st.html) : !st.err && !st.html.includes('nq-err')), `${L.id}: try ${t + 1} sets ${JSON.stringify(set)} and replays from step 1`);
    }
    if (SHOTS) { await page.click('#lm-gt-story'); await page.evaluate(() => { const P = LR_LLM.player(); P.stop(); P.go(Math.floor(P.run.steps.length * .6), true); }); await page.waitForTimeout(200); await page.screenshot({ path: path.join(SHOTS, L.id + '.png') }); }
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
          try { const r = LR_LLM.sims[id].run(p); if (!r.steps.length) throw Error('no steps'); r.steps.forEach(s => { if (!s.note) throw Error('a step has no caption'); const h = LR_LLM.sims[id].draw(s.view, p); if (!h || /nq-err/.test(h)) throw Error('draw failed'); }); out.push(null); }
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
  await page.evaluate(id => { localStorage.removeItem('lr.llm.' + id); LR_LLM.open(id); }, first);
  await page.waitForSelector('#lm-player .nq-canvas');
  await page.evaluate(() => { const P = LR_LLM.player(); P.stop(); P.go(P.run.steps.length - 1); });
  ok(await page.evaluate(id => JSON.parse(localStorage.getItem('lr.llm.' + id)).watched === 1, first), 'reaching the last step marks the lesson watched');
  await page.click('#lm-gt-test');
  const nq = data.lessons[0].quiz;
  for (let i = 0; i < nq; i++) await page.click(`[data-q="${i}"][data-o="0"]`);
  ok(await page.evaluate(id => { const q = JSON.parse(localStorage.getItem('lr.llm.' + id)).quiz; return q && q.of > 0; }, first), 'answering every question records the quiz');
  await page.click('#lm-back');
  await page.waitForSelector('#llms .ds-mods');
  ok(await page.isVisible(`#llms [data-lmles="${first}"] .ds-st.done`), 'the index shows the watched lesson as complete');

  // 6
  await page.evaluate(id => LR_LLM.open(id), data.lessons[1].id);
  await page.waitForSelector('#lm-player .nq-canvas');
  await page.click('#lm-player .nq-canvas');
  await page.keyboard.press('Space');   // the lesson waits for Play on open (LR2-EDU-008)
  ok(await page.evaluate(() => LR_LLM.player().play), 'Space plays');
  await page.keyboard.press('Space');
  ok(await page.evaluate(() => !LR_LLM.player().play), 'Space pauses');
  const s0 = await page.evaluate(() => LR_LLM.player().i);
  await page.keyboard.press('ArrowRight');
  ok(await page.evaluate(s => LR_LLM.player().i === s + 1, s0), '→ steps forward');
  await page.keyboard.press('f');
  ok(await page.isHidden('#lm-guide') && await page.isVisible('#lm-unfocus'), 'F hides the guide; a button brings it back');
  await page.click('#lm-unfocus');
  ok(await page.isVisible('#lm-guide'), 'the guide comes back');
  await page.keyboard.press('/');
  await page.fill('#sx-q', 'byte pair encoding');
  await page.waitForTimeout(100);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  ok(await page.evaluate(() => LR_LLM.state.id === 'bpe' && location.hash.startsWith('#/llms/bpe')), 'site search opens the byte pair encoding lesson');
  // 3: a word the model does not know is refused in words, never guessed
  await page.evaluate(id => LR_LLM.open(id), 'what-is-nlp');
  await page.waitForSelector('#lm-player .nq-canvas');
  await page.evaluate(() => LR_LLM.player().set({ text: 'pizza is hot' }));
  ok(/not in them: pizza, hot/i.test(await page.textContent('#lm-player .nq-canvas')), 'a word outside the stories is named, not guessed');
  ok(!errors.length, 'no page errors on desktop' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await ctx.close();

  // 7
  for (const [name, vp, dark] of [['phone', { width: 390, height: 844 }, false], ['tablet', { width: 820, height: 1180 }, false], ['dark', { width: 1440, height: 900 }, true]]) {
    const s = await site(browser, { viewport: vp, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: name !== 'dark' });
    if (dark) await s.page.addInitScript(() => localStorage.setItem('lr.theme', 'dark'));
    for (const id of ['bpe', 'embeddings', 'qkv']) {
      await s.page.goto('https://lr.test/#/llms/' + id);
      await s.page.waitForSelector('#lm-player .nq-canvas');
      await s.page.waitForTimeout(1500);
      const over = await s.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      ok(over <= 1, `${name} ${id}: no sideways page scroll (${over}px)`);
      ok(await s.page.isVisible('#lm-player .ds-ctl'), `${name} ${id}: playback controls visible`);
      if (dark) ok(await s.page.evaluate(() => document.documentElement.dataset.theme === 'dark' && getComputedStyle(document.querySelector('.nq-stage')).backgroundColor !== 'rgb(255, 255, 255)'), `dark ${id}: the stage uses the dark theme`);
      if (SHOTS) await s.page.screenshot({ path: path.join(SHOTS, `${name}-${id}.png`), fullPage: name !== 'dark' });
    }
    ok(!s.errors.length, `no page errors on ${name}` + (s.errors.length ? ': ' + s.errors[0] : ''));
    await s.ctx.close();
  }

  await browser.close();
  console.log(fails ? `${fails} check(s) failed` : 'all LLM checks pass');
  process.exit(fails ? 1 : 0);
})();
