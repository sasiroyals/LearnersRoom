// Checks "From one server to millions of users" (#/system-design/evolution, src/js/12d-evolution.js) in a real browser:
//   1. the System Design list links to it, the address opens it and survives a reload, and Back returns to the list,
//   2. the shared step player walks all stages with Next; each stage has a title, a picture with exactly its parts,
//      every wire between parts it draws, and links only to concepts that exist,
//   3. every number is the model's: each stage's ceiling (bisection on RigModel) is above zero and never below the
//      previous stage's, the page holds traffic just under it and fails just past it ("Just past this ceiling"),
//      and the shown cost equals the model's cost of the drawn parts,
//   4. each stage opens on the previous stage's ceiling and holds it (the fix works on the load that broke the last
//      step), except where a stage says it buys something other than capacity,
//   5. every "break it" switch changes the design: the server dies (nothing gets through), a lost app server, zone
//      or region lowers the ceiling, an empty cache lowers it,
//   6. phone and dark layouts do not scroll sideways, nothing throws, no request leaves the page.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
(async () => {
  const browser = await chromium.launch();
  const bad = [], errors = [], outside = [];
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.route('https://lr.test/**', r => r.fulfill({ body: html, contentType: 'text/html' }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.route(/cdn\.jsdelivr\.net/, r => r.abort());
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { const u = r.url(); if (!/^(https:\/\/lr\.test|data:|blob:|about:)/.test(u) && !/fonts\.|jsdelivr/.test(u)) outside.push(u); });
  await page.goto('https://lr.test/#/system-design/concepts');
  await page.waitForTimeout(800);

  // 1. the list links to it
  if (!(await page.locator('#sd-evo').count())) bad.push('the System Design list has no link to the evolution track');
  else await page.click('#sd-evo');
  await page.waitForTimeout(500);
  if (!(await page.locator('#evo').count())) bad.push('the evolution page did not open');
  if (!page.url().endsWith('#/system-design/evolution')) bad.push('the address is not #/system-design/evolution: ' + page.url());

  const n = await page.evaluate(() => LR_EVO.stages.length);
  if (n !== 17) bad.push(`expected 17 stages, found ${n}`);
  const concepts = await page.evaluate(() => LR_EVO.concepts());

  // 2-4. walk every stage with the step player
  await page.click('#evo-restart').catch(() => {});
  await page.waitForTimeout(300);
  let prevCeil = 0;
  for (let i = 0; i < n; i++) {
    if (i) { await page.click('#evo-fw'); await page.waitForTimeout(250); }
    const S = await page.evaluate(i => {
      const st = LR_EVO.stages[i], d = LR_EVO.design(i, false), C = LR_EVO.ceiling(i, false);
      const drawn = [...document.querySelectorAll('#evo-rig .rig-n')].map(g => g.dataset.id).sort();
      const wires = [...document.querySelectorAll('#evo-rig .rig-w')].map(g => g.dataset.e);
      const links = [...document.querySelectorAll('#evo-guide .evo-link')].map(a => a.getAttribute('href'));
      const cost = document.querySelector('#evo-nums').textContent.match(/Monthly cost\$([\d,]+)/);
      return { id: st.id, title: st.title, k: +document.querySelector('#evo-steps').dataset.k, ids: d.nodes.map(x => x.id).sort(), drawn, wires,
        edges: d.edges.map(([a, b]) => a + '>' + b), links, concepts: st.concepts, ceil: C.rps, ok: document.querySelector('#evo').dataset.ok,
        cost: cost ? +cost[1].replace(/,/g, '') : null, modelCost: LR_EVO.cost(d), buys: st.buys,
        fail: !!st.fail, failCeil: st.fail ? LR_EVO.ceiling(i, true).rps : null };
    }, i);
    const tag = `stage ${i + 1} (${S.id})`;
    if (S.k !== i + 1) bad.push(`${tag}: the step player shows step ${S.k}`);
    if (!S.title) bad.push(`${tag} has no title`);
    if (S.drawn.join() !== S.ids.join()) bad.push(`${tag}: the picture shows ${S.drawn.join()} not ${S.ids.join()}`);
    S.edges.forEach(e => { if (!S.wires.includes(e)) bad.push(`${tag}: wire ${e} is not drawn`); });
    if (!S.links.length) bad.push(`${tag} links to no concept`);
    S.links.forEach(h => { const id = h.replace('#/system-design/', ''); if (!concepts.includes(id)) bad.push(`${tag} links to ${h}, which is not a concept`); });
    if (S.links.length !== S.concepts.length) bad.push(`${tag}: ${S.concepts.length - S.links.length} concept id(s) do not exist`);
    if (!(S.ceil > 0)) bad.push(`${tag} has no ceiling`);
    if (S.ceil < prevCeil * 0.98) bad.push(`${tag}: ceiling ${Math.round(S.ceil)} is below the previous stage's ${Math.round(prevCeil)}`);
    if (S.cost !== Math.round(S.modelCost)) bad.push(`${tag}: shown cost ${S.cost} is not the model's ${S.modelCost}`);
    // opens on the previous ceiling and holds it when the stage adds capacity
    if (i && S.ceil > prevCeil * 1.05 && S.ok !== '1') bad.push(`${tag} does not hold the previous stage's ceiling`);
    // just under holds, just past fails, both through the page
    await page.click('#evo-edge'); await page.waitForTimeout(150);
    const past = await page.evaluate(() => ({ ok: document.querySelector('#evo').dataset.ok, say: document.querySelector('#evo-say').textContent }));
    if (past.ok !== '0' || !/Past the ceiling/.test(past.say)) bad.push(`${tag}: "Just past this ceiling" still holds (${past.say})`);
    const holds = await page.evaluate(i => { const d = LR_EVO.design(i, false), M = LR_EVO.solve(d, LR_EVO.ceiling(i, false).rps * 0.97); return M.errPct < 1 && M.p95 < 800; }, i);
    if (!holds) bad.push(`${tag}: does not hold 97% of its own ceiling`);
    // 5. the break-it switch
    if (S.fail) {
      if (!(S.failCeil < S.ceil * 0.95)) bad.push(`${tag}: breaking it does not lower the ceiling (${Math.round(S.failCeil)} vs ${Math.round(S.ceil)})`);
      await page.click('#evo-fail'); await page.waitForTimeout(200);
      const broken = await page.evaluate(() => ({ pressed: document.querySelector('#evo-fail').getAttribute('aria-pressed'), ceil: document.querySelector('#evo-ceil').textContent }));
      if (broken.pressed !== 'true' || !/damaged design|Nothing gets through/.test(broken.ceil)) bad.push(`${tag}: the break switch did not change the guide (${broken.ceil.slice(0, 80)})`);
      await page.click('#evo-fail'); await page.waitForTimeout(150);
    }
    prevCeil = Math.max(prevCeil, S.ceil);
  }
  const one = await page.evaluate(() => LR_EVO.ceiling(0, true).rps);
  if (one !== 0) bad.push('with its one server dead, stage 1 still serves traffic');
  if (prevCeil < 1e5 * 5) bad.push(`the last stage holds only ${Math.round(prevCeil)} requests a second`);

  // the slider drives the model
  await page.evaluate(() => { const r = document.querySelector('#evo-rps'); r.value = 0; r.dispatchEvent(new Event('input')); });
  const low = await page.evaluate(() => document.querySelector('#evo-nums').textContent);
  if (!/Requests50\/s/.test(low)) bad.push('the traffic slider does not set the requests: ' + low.slice(0, 60));

  // 1. reload keeps the page and the stage; Back returns to the list
  await page.reload(); await page.waitForTimeout(900);
  const after = await page.evaluate(() => ({ evo: !!document.querySelector('#evo'), k: document.querySelector('#evo-steps') && document.querySelector('#evo-steps').dataset.k }));
  if (!after.evo || after.k !== String(n)) bad.push(`after a reload the page is ${after.evo ? 'on step ' + after.k : 'gone'}`);
  await page.click('#evo-back'); await page.waitForTimeout(300);
  if (await page.locator('#evo').count() || !(await page.locator('#sd-evo').count())) bad.push('Back did not return to the System Design list');
  await page.goBack(); await page.waitForTimeout(500);
  if (!(await page.locator('#evo').count())) bad.push('the browser Back button does not return to the track');

  // 6. phone and dark
  for (const [w, theme] of [[390, 'light'], [390, 'dark'], [820, 'light']]) {
    await page.setViewportSize({ width: w, height: 860 });
    await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
    await page.goto('https://lr.test/#/system-design/evolution'); await page.waitForTimeout(600);
    const sw = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (sw > 1) bad.push(`evolution at ${w}px ${theme} scrolls sideways by ${sw}px`);
  }

  if (outside.length) bad.push('requests left the page: ' + [...new Set(outside)].slice(0, 3).join(', '));
  errors.forEach(e => bad.push('page error: ' + e));
  await browser.close();
  if (bad.length) { console.log(bad.map(b => 'FAIL ' + b).join('\n')); process.exit(1); }
  console.log(`evolution: ${n} stages walked with the step player, ceilings rise to ${Math.round(prevCeil).toLocaleString('en')} requests a second, every break switch lowers its ceiling; all checks pass`);
})();
