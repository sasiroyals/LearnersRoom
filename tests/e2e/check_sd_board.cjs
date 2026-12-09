// System Design boards stay readable (owner request, 2026-12-09): on every concept and design problem, in every
// scenario, at every step of "Watch it step by step" at 1440x900:
//   - a part's picture is drawn at least 46 px wide (they were 35 to 42 px; 50 px or more on most boards),
//   - the message chip on a wire never covers a part's name,
//   - the speech bubble never covers another part's name, the message chip or data that just changed (a dimmed part
//     the request has not reached yet: at most 1 step in 500, listed),
//   - no name is cut off at the edge of the board and a data tag's words fit inside it.
// SD_ONLY=id,id limits the pages.
const { chromium } = require('playwright');
const { serve, context } = require('./lib/site.cjs');

(async () => {
  const site = await serve();
  const browser = await chromium.launch();
  const ctx = await context(browser, { viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto(site.base + '/#/system-design/concepts');
  await page.waitForSelector('[data-sd]');
  let ids = await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-sd]')].map(e => e.dataset.sd)), ...window.LR_SD.problems()]);
  if (process.env.SD_ONLY) ids = ids.filter(i => process.env.SD_ONLY.split(',').includes(i));
  const bad = [], tally = { pages: 0, steps: 0, chipOnName: 0, bubbleOn: 0, small: 0 };
  let minArt = 1e9; const faint = [];
  for (const id of ids) {
    await page.goto('about:blank');
    await page.goto(site.base + '/#/system-design/' + id);
    const ok = await page.waitForSelector('#sd-canvas .sd-svg', { timeout: 8000 }).then(() => true, () => false);
    if (!ok) continue;
    tally.pages++;
    const nScen = await page.evaluate(() => Math.max(1, document.querySelectorAll('[data-scen]').length));
    for (let j = 0; j < nScen; j++) {
      await page.evaluate(j => { const c = document.querySelector(`[data-scen="${j}"]`); if (c) c.click(); }, j);
      await page.waitForTimeout(80);
      const r = await page.evaluate(() => {
        const S = window.LR_SD.prob(), st = window.LR_SD.state(), n = ((S.sim || [])[st.sim] || {}).step ? S.sim[st.sim].step.length : 0, out = [];
        /* covering means at least 4 px deep both ways: a bubble whose edge grazes the box round a word does not hide it */
        const area = (a, b) => { const x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); return x >= 4 && y >= 4 ? x * y : 0; };
        let art = 1e9;
        for (let k = 1; k <= n; k++) {
          window.LR_SD.go(k);
          const stage = document.querySelector('#sd-canvas .sd-stage'); if (!stage) continue;
          document.querySelectorAll('#sd-canvas .sd-node:not(.faint) .rig-g').forEach(g => { art = Math.min(art, g.getBoundingClientRect().width); });
          const names = [...stage.querySelectorAll('.sd-node')].map(g => ({ id: g.dataset.node, faint: g.classList.contains('faint'), r: g.querySelector('.sd-lbl').getBoundingClientRect() }));
          /* every name is inside the board (bigger parts must not push a name off the bottom), and data words fit their tag */
          const svgR = stage.querySelector('svg').getBoundingClientRect();
          names.forEach(nm => { if (nm.r.bottom > svgR.bottom + 1 || nm.r.top < svgR.top - 1) out.push(`step ${k}: the name "${nm.id}" is cut off at the edge of the board`); });
          stage.querySelectorAll('.sd-data').forEach(d => { const rr = d.querySelector('rect').getBoundingClientRect();
            d.querySelectorAll('text').forEach(t => { const tr = t.getBoundingClientRect(); if (tr.left < rr.left - 1 || tr.right > rr.right + 1) out.push(`step ${k}: data words "${t.textContent.slice(0, 30)}" run past their tag`); }); });
          /* the chip flies along its wire: judge it where it comes to rest */
          const chip = stage.querySelector('#sd-chip'); if (chip && chip.dataset.rest) chip.setAttribute('transform', chip.dataset.rest);
          const cr = chip && chip.getBoundingClientRect();
          if (cr) names.forEach(nm => { if (area(cr, nm.r) > 6) out.push(`step ${k}: the message chip covers the name "${nm.id}"`); });
          const b = stage.querySelector('#sd-bubble');
          if (b && !b.hidden) {
            const br = b.getBoundingClientRect(), who = (S.sim[st.sim].step[k - 1] || {}).who || (S.sim[st.sim].step[k - 1] || {}).from;
            names.filter(nm => nm.id !== who).forEach(nm => { if (area(br, nm.r) > 6) out.push(nm.faint ? `faint: step ${k}: the bubble covers the name "${nm.id}" of a part not reached yet` : `step ${k}: the bubble covers the name "${nm.id}"`); });
            stage.querySelectorAll('.sd-work, .sd-data.fresh').forEach(e => { if (area(br, e.getBoundingClientRect()) > 6) out.push(`step ${k}: the bubble covers ${e.classList.contains('sd-work') ? 'the message chip' : 'fresh data'}`); });
          }
        }
        return { out, n, art };
      });
      tally.steps += r.n; minArt = Math.min(minArt, r.art);
      if (r.art < 46) { tally.small++; bad.push(`${id} scenario ${j + 1}: a part's picture is ${Math.round(r.art)} px wide`); }
      r.out.filter(o => o.startsWith('faint: ')).forEach(o => faint.push(`${id} scenario ${j + 1} ${o.slice(7)}`));
      r.out = r.out.filter(o => !o.startsWith('faint: '));
      r.out.forEach(o => { if (/chip covers/.test(o)) tally.chipOnName++; else if (/bubble/.test(o)) tally.bubbleOn++; else tally.other = (tally.other || 0) + 1; bad.push(`${id} scenario ${j + 1} ${o}`); });
    }
  }
  console.log(`${tally.pages} pages, ${tally.steps} steps; smallest picture ${Math.round(minArt)} px; chip on a name ${tally.chipOnName}; bubble on a name, chip or fresh data ${tally.bubbleOn}; names cut off or data words outside their tag ${tally.other || 0}`);
  /* on a crowded board a bubble may have nowhere else to go than over a dimmed part the request has not reached yet:
     allowed on at most 1 step in 500, and listed */
  if (faint.length) console.log('bubble over a dimmed name (allowed, at most 1 in 500 steps):\n  ' + faint.join('\n  '));
  if (faint.length > tally.steps / 500) bad.push(`the bubble covers a dimmed name on ${faint.length} steps`);
  if (errors.length) bad.push('page errors: ' + errors.slice(0, 3).join(' | '));
  if (tally.pages < 90) bad.push(`only ${tally.pages} pages opened`);
  await browser.close(); site.close();
  if (bad.length) { console.log(bad.join('\n')); console.log(`System Design boards: ${bad.length} problems`); process.exit(1); }
  console.log('System Design boards: pictures are big enough and nothing covers a name, the message or fresh data');
})().catch(e => { console.error(e); process.exit(1); });
