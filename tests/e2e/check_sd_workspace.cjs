// System Design "Watch it step by step" shows the whole workspace for every step, without scrolling
// (owner request, 2026-12-09; phones use the step view the owner picked: the parts of the step plus a map).
// For every concept and design problem, every scenario and every step at 390x844 and 1280x800, and the first
// scenario of every board at 1920x1080, 1440x900, 768x1024 and 320x568:
//   - the board, Previous/Play/Next and the step's words are on screen together (inside the visible part of the
//     page: under a sticky header, above a bottom tab bar). On phones the words may scroll inside their own box,
//     but the box itself is on screen and shows at least three lines;
//   - Previous/Play/Next stay in the same place from step to step on phones and tablets; on desktops they may move
//     once per scenario (when the pane first scrolls to show a long step's words), never again;
//   - no word on the board is drawn smaller than 10 px;
//   - no part's name is cut off by the edge of the board, and the parts the request moves to are on the board;
//   - the message chip of the step is inside the board;
//   - the page never scrolls sideways;
//   - phones: when the camera leaves the active part's data tag off the board, what it holds is in the words under
//     the controls (unless the part's own words already say it), and the answer to a guess comes first there.
// SD_ONLY=id,id limits the boards; SD_VP=390x844,... limits the screen sizes.
const chromium = require('playwright')[process.env.BROWSER || 'chromium'];   // BROWSER=firefox or webkit: the same checks in that engine
const { serve, context, loadAll } = require('./lib/site.cjs');

const ALL = [[390, 844], [1280, 800]], FIRST = [[1920, 1080], [1440, 900], [768, 1024], [320, 568]];

(async () => {
  const site = await serve();
  const browser = await chromium.launch();
  let sizes = [...ALL.map(v => [...v, true]), ...FIRST.map(v => [...v, false])];
  if (process.env.SD_VP) sizes = sizes.filter(([w, h]) => process.env.SD_VP.split(',').includes(w + 'x' + h));
  const errors = [], fails = {}, tally = {};
  const fail = (vp, kind, where) => { const k = vp + ' ' + kind; (fails[k] = fails[k] || []).push(where); };
  for (const [W, H, every] of sizes) {
    const vp = W + 'x' + H, ctx = await context(browser, { viewport: { width: W, height: H } }), page = await ctx.newPage();
    page.on('pageerror', e => errors.push(vp + ' ' + String(e)));
    await page.goto(site.base + '/#/system-design/url-shortener');
    await page.waitForSelector('#sd-canvas .sd-svg');
    await loadAll(page);   // heavy board fields (sd-c, ai-c) load on demand; this walk opens every board directly
    let ids = await page.evaluate(() => [...window.LR_SD.concepts(), ...window.LR_SD.problems()]);
    ids = await page.evaluate(ids => ids.filter(id => { window.LR_SD.open(id); return !window.LR_SD.prob().sim.some(s => s.live); }), ids);   // live chapters move all the time: check_sd_live.cjs
    if (process.env.SD_ONLY) ids = ids.filter(i => process.env.SD_ONLY.split(',').includes(i));
    const t = tally[vp] = { boards: 0, steps: 0, minText: 99, moved: 0, heldOff: 0 };
    for (const id of ids) {
      const r = await page.evaluate(({ id, every }) => {
        window.LR_SD.open(id);
        if (window.LR_SD.state().mode !== 'watch') window.LR_SD.mode('watch');   /* boards that open in "Operate it" */
        const svg0 = document.querySelector('#sd-canvas .sd-svg'); if (!svg0) return null;
        const P = window.LR_SD.prob(), out = [];
        const rect = e => e && e.getBoundingClientRect();
        const desk = innerWidth > 980;
        const port = () => { if (desk) { const b = document.querySelector('.sd-sim').getBoundingClientRect(); return { top: b.top, bottom: b.bottom }; } const p = window.LR_SD.port(); return { top: p.top, bottom: p.top + p.h }; };
        const scen = every ? P.sim.length : 1;
        let minText = 99, steps = 0, moved = 0, heldOff = 0; const movedAt = [];
        for (let j = 0; j < scen; j++) {
          window.LR_SD.scen(j);
          const S = P.sim[j]; let ctlTop = null, movesHere = 0;
          for (let k = 1; k <= S.step.length; k++) {
            window.LR_SD.go(k); steps++;
            /* a "guess before you look" question first: answer it, then look at the step at rest */
            if (window.LR_SD.state().k !== k) { const a = document.querySelector('#sd-cap [data-a]'); if (a) a.click(); window.LR_SD.go(k); }
            const at = `${id} #${j + 1} step ${k}`, st = S.step[k - 1];
            const svg = document.querySelector('#sd-canvas .sd-svg'), ctl = document.querySelector('#sd-ctl'), cap = document.querySelector('#sd-cap');
            const pt = port(), sb = rect(svg), cb = rect(ctl), kb = rect(cap);
            if (sb.top < pt.top - 1) out.push(['board above the screen', at]);
            if (cb.bottom > pt.bottom + 1 || cb.top < pt.top - 1) out.push(['controls off screen', at]);
            /* the words: the step's main text on desktops and tablets; on phones the words' box, three lines or more */
            const say = cap.querySelector(':scope > p:not(.sd-talk)') || cap.querySelector('.sd-ask-q') || cap.firstElementChild;
            if (innerWidth <= 640) { if (kb.bottom > pt.bottom + 1 || kb.height < 3 * 21) out.push(['words box too small or off screen', at + ' ' + Math.round(kb.height) + 'px']); }
            else if (say) { const y = rect(say); if (y.bottom > pt.bottom + 1 || y.top < pt.top - 1) out.push(['words off screen', at + ` (${Math.round(y.top)}-${Math.round(y.bottom)} of ${Math.round(pt.top)}-${Math.round(pt.bottom)})`]); }
            if (innerWidth <= 980) { if (ctlTop !== null && Math.abs(cb.top - ctlTop) > 1) out.push(['controls moved', at + ` ${Math.round(ctlTop)}->${Math.round(cb.top)}`]); ctlTop = cb.top; }
            else if (ctlTop !== null && Math.abs(cb.top - ctlTop) > 1) { moved++; if (++movesHere > 1) out.push(['controls moved twice in one scenario', at]); if (movedAt.length < 4) movedAt.push(at + ` ${Math.round(ctlTop)}->${Math.round(cb.top)}`); ctlTop = cb.top; } else ctlTop = cb.top;
            /* words on the board */
            const scale = svg.getScreenCTM().a;
            svg.querySelectorAll('text').forEach(tx => {
              if (!tx.getClientRects().length || tx.closest('.sd-off')) return;
              const fs = parseFloat(getComputedStyle(tx).fontSize) * scale; if (!tx.textContent.trim()) return;
              minText = Math.min(minText, fs); if (fs < 9.95) out.push(['text under 10 px', at + ' "' + tx.textContent.slice(0, 20) + '" ' + fs.toFixed(1)]);
            });
            svg.querySelectorAll('.sd-node').forEach(g => {
              if (g.closest('.sd-off') || !g.getClientRects().length) return;
              const l = rect(g.querySelector('.sd-lbl')); if (!l) return;
              if (l.left < sb.left - 1 || l.right > sb.right + 1 || l.top < sb.top - 1 || l.bottom > sb.bottom + 1) out.push(['name cut off', at + ' ' + g.dataset.node]);
            });
            const dest = st.to || st.from, g = svg.querySelector(`[data-node="${dest}"]`);
            if (!g || g.classList.contains('sd-off') || !g.getClientRects().length) out.push(['active part not shown', at + ' ' + dest]);
            const hd = svg.querySelector(`.sd-data[data-of="${dest}"]`);
            if (hd && hd.classList.contains('sd-off')) {
              heldOff++;
              const said = (cap.querySelector('.sd-talk') || {}).textContent || '', norm = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
              const text = [...hd.querySelectorAll('text')].map(x => x.textContent).join('');
              if (!cap.querySelector(`.sd-held[data-of="${dest}"]`) && !norm(said).includes(norm(text))) out.push(['data tag left out and not in the words', at + ' ' + dest]);
            }
            const res = cap.querySelector('.sd-ask-res');
            if (res && innerWidth <= 640 && cap.querySelector('.sd-count').nextElementSibling !== res) out.push(['guess answer not first in the words', at]);
            const chip = svg.querySelector('#sd-chip');
            if (chip) { const c = rect(chip); if (c.left < sb.left - 1 || c.right > sb.right + 1 || c.top < sb.top - 1 || c.bottom > sb.bottom + 1) out.push(['message chip off the board', at]); }
            if (document.documentElement.scrollWidth > innerWidth + 1) out.push(['page scrolls sideways', at]);
          }
        }
        return { out, minText, steps, moved, heldOff, movedAt };
      }, { id, every });
      if (!r) continue;
      t.boards++; t.steps += r.steps; t.minText = Math.min(t.minText, r.minText); t.moved += r.moved; t.heldOff += r.heldOff; if (r.movedAt.length && (t.movedAt = t.movedAt || []).length < 6) t.movedAt.push(...r.movedAt.slice(0, 2));
      r.out.forEach(([k, w]) => fail(vp, k, w));
    }
    await ctx.close();
    console.log(`${vp}: ${t.boards} boards, ${t.steps} steps, smallest board text ${t.minText.toFixed(1)} px` + (W > 980 ? `, controls moved between steps ${t.moved} times` + (t.movedAt ? ` (e.g. ${t.movedAt.join(' | ')})` : '') : '') + (t.heldOff ? `, data tag of the active part left out ${t.heldOff} times` : ''));
  }
  await browser.close(); site.close();
  let bad = 0;
  for (const [k, list] of Object.entries(fails)) { bad += list.length; console.log(`FAIL ${k}: ${list.length}  e.g. ${list.slice(0, 4).join(' | ')}`); }
  if (errors.length) { console.log('page errors:', errors.slice(0, 5)); bad++; }
  console.log(bad ? `check_sd_workspace: ${bad} problems` : 'check_sd_workspace: ok');
  process.exit(bad ? 1 : 0);
})();
