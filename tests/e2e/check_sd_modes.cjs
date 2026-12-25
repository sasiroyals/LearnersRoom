// System Design learning modes (owner, 10 Dec 2026), in a real browser, for every concept and design problem:
//   1. the mode tabs read Watch it step by step, Operate it, Run it yourself, in that order, and every chapter opens
//      on Watch it step by step (also after leaving another chapter on Operate it or Run it yourself);
//   2. Watch it step by step plays: Next moves the step, the stage and the explanation change;
//   3. Operate it: every beat opens; each beat with a goal starts unmet and is reached through the lab's own
//      controls (the scenario's `via`: clicks on the controls the learner sees); no two chapters share scenario text;
//   4. Run it yourself starts its lab or live traffic without a page error.
// Chapters without Operate it are listed as failing cases (sd-modes|<id>|no-operate) until each has its own scenario.
// SD_MODES_ONLY=dns,caching limits the chapters; SD_MODES_THEME=dark runs in the dark theme; SD_MODES_VP=390x844 sets
// the window. In every mode the page must not scroll sideways and the mode's main boxes must be on screen.
const { chromium } = require('playwright');
const site = require('./lib/site.cjs');

const ONLY = process.env.SD_MODES_ONLY ? process.env.SD_MODES_ONLY.split(',') : null;
const fails = [], ok = m => console.log('ok   ' + m), fail = (key, m) => { fails.push(key); console.log(`CASE-FAIL ${key}  ${m}`); };

// the page itself never scrolls sideways (a wide picture scrolls inside its own box), and the mode's main boxes have size
const wide = (page, sel) => page.evaluate(sel => {
  const over = document.documentElement.scrollWidth - window.innerWidth;
  const empty = sel.filter(s => { const e = document.querySelector(s); if (!e) return true; const r = e.getBoundingClientRect(); return r.width < 40 || r.height < 20 || r.left < -1 || r.right > window.innerWidth + 1; });
  return { over, empty };
}, sel);
const layout = async (page, key, sel) => { const L = await wide(page, sel); if (L.over > 1) fail(key + '|overflow', `the page scrolls sideways by ${L.over} px`); if (L.empty.length) fail(key + '|layout', 'missing, empty or off screen: ' + L.empty.join(', ')); };

(async () => {
  const browser = await chromium.launch();
  const [vw, vh] = (process.env.SD_MODES_VP || '1440x900').split('x').map(Number);   // SD_MODES_VP=390x844: the same checks on a phone
  const ctx = await site.context(browser, { viewport: { width: vw, height: vh }, colorScheme: process.env.SD_MODES_THEME === 'dark' ? 'dark' : 'light' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await site.openSite(page, '#/system-design');
  const ids = await page.evaluate(() => [...Object.keys(SD_CONCEPTS).map(id => ['concepts', id]), ...Object.keys(SD_PROBLEMS).map(id => ['problems', id])]);
  const texts = new Map();
  let checked = 0;
  for (const [cat, id] of ids) {
    if (ONLY && !ONLY.includes(id)) continue;
    checked++;
    const key = `sd-modes|${id}`;
    const errs0 = errors.length;
    // leave the previous chapter on another mode first: the next one must still open on Watch
    await page.evaluate(() => { const b = document.querySelector('[data-mode="play"]'); if (b) b.click(); });
    await page.evaluate(([id, cat]) => window.LR_SD.open(id, 0, cat), [id, cat]);
    await page.waitForSelector('#sd .sd-mode [role="tab"]', { timeout: 20000 }).catch(() => {});
    const tabs = await page.$$eval('#sd .sd-mode [role="tab"]', bs => bs.map(b => [b.dataset.mode, b.getAttribute('aria-selected')]));
    const order = tabs.map(t => t[0]).join(',');
    if (tabs[0] && tabs[0][1] !== 'true' || !tabs.length || tabs[0][0] !== 'watch') fail(key + '|default', `opens on ${JSON.stringify(tabs)}`);
    // a live chapter (13s-story.js, check_sd_live.cjs) has two modes: Run it yourself is part of Operate It (owner, 25 Dec 2026)
    const live = await page.evaluate(() => window.LR_SD.prob().sim.some(s => s.live));
    if (!(live ? ['watch,op'] : ['watch,op,play', 'watch,play']).includes(order)) fail(key + '|order', `tabs ${order}`);
    if (!order.includes('op')) fail(key + '|no-operate', 'no Operate it mode');

    // 2. Watch: Next changes the step
    const w0 = await page.evaluate(() => window.LR_SD.state().k);
    await page.evaluate(() => window.LR_SD.go(1));
    await page.waitForTimeout(150);
    // a step may first ask the learner to predict what happens (sd.pending): that counts as Next responding
    const w1 = await page.evaluate(() => ({ k: window.LR_SD.state().k, asked: sd.pending > 0 && !!document.querySelector('#sd .sd-ask, #sd [data-ans], #sd .sd-q') }));
    if (w1.k === w0 && !w1.asked) fail(key + '|watch', `Next did not move the step or ask its question (${w0})`);
    await layout(page, key + '|watch', ['#sd-ctl']);

    // 3. Operate it
    if (order.includes('op')) {
      await page.click('#sd [data-mode="op"]');
      if (live) await page.click('#sd [data-guide="1"]');
      await page.waitForSelector('#op-beat .op-h', { timeout: 20000 }).catch(() => fail(key + '|operate-open', 'Operate it did not open'));
      const via = await page.evaluate(id => { const m = lrMaybe('sdlabs'); const sc = m.OPLAB && m.OPLAB[id]; return sc ? sc.via || null : 'hand'; }, id);
      const allText = [];
      for (let beat = 0; beat < 8; beat++) {
        const info = await page.evaluate(() => ({ h: (document.querySelector('#op-beat .op-h') || {}).textContent, body: (document.querySelector('#op-beat') || {}).innerText || '', goal: !!document.getElementById('op-goal'), next: !!document.getElementById('op-next') }));
        allText.push(info.body);
        if (info.goal && via !== 'hand') {
          const name = ['problem', 'observe', 'experiment', 'concept', 'why', 'challenge', 'test', 'takeaway'][beat];
          await page.waitForTimeout(700);
          if (await page.$('#op-goal.done')) fail(`${key}|${name}|met-at-start`, 'the goal is met before the learner does anything');
          for (const [kind, a, b] of (via && via[name]) || []) {
            if (kind === 'seg') await page.click(`#op-ctl [data-lab="${a}"][data-v='${JSON.stringify(b)}']`);
            else if (kind === 'act') await page.click(`#op-ctl [data-lab-act="${a}"]`);
            else if (kind === 'range') await page.$eval(`#op-ctl [data-lab-range="${a}"]`, (r, v) => { r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); }, b);
            else if (kind === 'wait') await page.waitForTimeout(a);
            // live traffic chapters: the traffic slider, servers per part (click the part, then Add/Remove), cache, Kill
            else if (kind === 'rps') await page.$eval('#op-ctl #pl-rps', (r, v) => { r.value = lrMod('sd').plUnslider(v); r.dispatchEvent(new Event('input', { bubbles: true })); }, a);
            else if (kind === 'servers') {
              if (!await page.$(`#op-ctl [data-live-count="${a}"]`)) await page.click(`#op-rig [data-pn="${a}"]`);
              for (let k = 0; k < 200; k++) {
                const c = await page.$eval(`#op-ctl [data-live-count="${a}"] b`, e => +e.textContent);
                if (c === b) break;
                await page.click(`#op-ctl [data-live="${c < b ? 'plus' : 'minus'}"]`);
              }
            }
            else if (kind === 'cache') { if (await page.$eval('#op-ctl [data-live="cache"]', e => e.getAttribute('aria-pressed')) !== String(a)) await page.click('#op-ctl [data-live="cache"]'); }
            else if (kind === 'kill') await page.click('#op-ctl [data-live="kill"]');
          }
          const done = await page.waitForSelector('#op-goal.done', { timeout: 15000 }).then(() => true, () => false);
          if (!done) fail(`${key}|${name}|unreached`, 'the goal was not reached through the controls');
        }
        if (beat === 0 || beat === 5) await layout(page, `${key}|op${beat}`, ['#op-beat', '#op-rig']);
        if (!info.next) break;
        // a goal not reached was reported above; move on so the later beats are still checked
        const moved = await page.evaluate(() => { const n = document.getElementById('op-next'); if (n && !n.disabled) { n.click(); return true; } const sk = document.getElementById('op-skip'); if (sk) { sk.click(); return true; } return false; });
        if (!moved) break;
        await page.waitForTimeout(120);
      }
      const t = allText.join('\n');
      if (t.length < 800) fail(key + '|operate-thin', `${t.length} characters of guide text`);
      for (const [other, ot] of texts) if (ot === t) fail(key + '|duplicate', `same scenario text as ${other}`);
      texts.set(id, t);
    }

    // 4. Run it yourself
    await page.click(live ? '#sd [data-guide="0"]' : '#sd [data-mode="play"]');
    await page.waitForTimeout(400);
    if (!await page.$('#sd-playground:not([hidden]) > *')) fail(key + '|run', 'Run it yourself shows nothing');
    await layout(page, key + '|run', ['#sd-playground']);
    if (errors.length > errs0) fail(key + '|errors', errors.slice(errs0).join(' | '));
  }
  await browser.close();
  console.log(`CASES-CHECKED ${checked}`);
  console.log(fails.length ? `\n${fails.length} learning-mode problem(s) in ${checked} chapters` : `\nall ${checked} chapters: modes in order, Watch first, Operate goals reachable`);
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
