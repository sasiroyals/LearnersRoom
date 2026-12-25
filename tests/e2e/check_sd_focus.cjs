// Checks the focused System Design workspace and the final "Overall architecture and flow" step in a real browser:
//   1. the Topics panel opens, filters, switches topic and closes with Esc; the walkthrough and Focus toggles work,
//   2. for every interview problem, the final step shows every part, replays every step of every flow to the end,
//      each flow can be replayed on its own, parts can be inspected, and every tab (lifecycle, components,
//      evolution, decisions, risks, takeaways) renders and its buttons work,
//   3. finishing the last scenario offers the final step,
//   4. nothing throws along the way.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
    const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**', r => r.abort());
  await require('./lib/site.cjs').openSite(page);
  const bad = [];
  await page.click('.modes .tab[data-mode="design"]');

  // 1. the focused workspace
  await page.click('[data-cat="concepts"]');
  await page.locator('.pset-row[data-sd="load-balancing"]').evaluate(b => { b.closest('details').open = true; b.click(); });
  if (!(await page.isHidden('#sd-drawer'))) bad.push('topic list should start closed');
  await page.click('#sd-topics');
  if (!(await page.isVisible('#sd-drawer'))) bad.push('Topics did not open the topic list');
  if (!(await page.$('#sd-dr-list .sd-dr-item.on[data-drgo="load-balancing"]'))) bad.push('current topic is not marked in the topic list');
  const all = (await page.$$('#sd-dr-list [data-drgo]')).length;
  await page.fill('#sd-dr-q', 'shard');
  const found = await page.$$eval('#sd-dr-list [data-drgo]', bs => bs.map(b => b.dataset.drgo));
  if (!found.includes('sharding') || found.length >= all) bad.push(`topic search for "shard" found ${found.join(', ')}`);
  await page.keyboard.press('Escape');
  if (!(await page.isHidden('#sd-drawer'))) bad.push('Esc did not close the topic list');
  await page.click('#sd-topics');
  await page.click('#sd-drawer [data-drcat="problems"]');
  await page.click('#sd-dr-list [data-drgo="chat"]');
  if ((await page.evaluate(() => LR_SD.state().id)) !== 'chat') bad.push('choosing a topic in the list did not open it');
  if (!(await page.isHidden('#sd-drawer'))) bad.push('topic list stayed open after switching topic');
  await page.click('#sd-panel-t');
  if (await page.isVisible('.sd-walk')) bad.push('Walkthrough toggle did not hide the walkthrough');
  await page.click('#sd-panel-t');
  if (!(await page.isVisible('.sd-walk'))) bad.push('Walkthrough toggle did not bring the walkthrough back');
  await page.click('#sd-focus-t');
  if (await page.isVisible('header.top') || await page.isVisible('.sd-walk')) bad.push('Focus did not hide the header and walkthrough');
  await page.keyboard.press('Escape');
  if (!(await page.isVisible('header.top')) || !(await page.isVisible('.sd-walk'))) bad.push('Esc did not leave focus mode');
  await page.click('#sd-back');
  if (await page.evaluate(() => document.querySelector('#app').classList.contains('sd-focus'))) bad.push('the list page kept focus mode');

  // 2 and 3. the final step of every interview problem
  const probs = await page.evaluate(() => LR_SD.problems());
  let replayed = 0, inspected = 0;
  for (const id of probs) {
    await page.evaluate(id => LR_SD.open(id), id);
    const P = await page.evaluate(() => { const P = LR_SD.prob(); return { nodes: P.node.length, sims: P.sim.map(s => s.step.length), live: P.sim.findIndex(s => s.live), flow: P.sim.findIndex(s => !s.live), risks: (P.arch.risk || []).length, hld: P.walk.hld.length }; });
    // finishing the last scenario offers the final step
    const last = P.sims.length - 1;
    await page.click(`[data-scen="${last}"]`);
    await page.evaluate(n => LR_SD.go(n), P.sims[last]);
    if (!(await page.$('#sd-nextup[data-arch]'))) bad.push(`${id}: the end of the last scenario does not offer the final step`);
    await page.click('#sd-nextup[data-arch]');
    if (!(await page.isVisible('#sd-arch')) || await page.isVisible('#sd-watchbody')) { bad.push(`${id}: final step did not open`); continue; }
    const shown = await page.$$eval('#ar-canvas .sd-node', g => g.length);
    if (shown !== P.nodes) bad.push(`${id}: the whole architecture shows ${shown} of ${P.nodes} parts`);
    if ((await page.$$eval('#ar-canvas .sd-node.faint', g => g.length))) bad.push(`${id}: parts are faint on the whole architecture`);
    // replay every flow, end to end
    const total = P.sims.reduce((a, b, j) => a + (j === P.live ? 0 : b), 0);
    for (let i = 1; i <= total; i++) {
      await page.click('#ar-fw');
      const t = await page.textContent('#ar-prog-t');
      if (!t.includes(`Step ${i} of ${total}`)) { bad.push(`${id}: replay step ${i} shows "${t}"`); break; }
      if (!(await page.textContent('#ar-cap')).trim()) bad.push(`${id}: replay step ${i} has no explanation`);
    }
    if (!(await page.isDisabled('#ar-fw'))) bad.push(`${id}: Next step still enabled at the end of the replay`);
    if (!(await page.$('#ar-cap .ar-end'))) bad.push(`${id}: no summary at the end of the replay`);
    replayed += total;
    await page.click('#ar-bk');
    if (!(await page.textContent('#ar-prog-t')).includes(`Step ${total - 1} of`)) bad.push(`${id}: Previous step did not go back`);
    // one flow on its own
    await page.click(`[data-arflow="${P.flow}"]`);   /* the live story has no flow of its own to replay */
    for (let i = 0; i < P.sims[P.flow]; i++) await page.click('#ar-fw');
    if (!(await page.isDisabled('#ar-fw'))) bad.push(`${id}: a single flow did not end after its own ${P.sims[P.flow]} steps`);
    await page.click('#ar-restart');
    // inspect a part
    await page.click('#ar-canvas .sd-node >> nth=1');
    if (!(await page.isVisible('#ar-note')) || (await page.textContent('#ar-note')).length < 40) bad.push(`${id}: inspecting a part shows nothing`);
    else inspected++;
    await page.click('#ar-note-x');
    // every tab, and the buttons inside it
    for (let k = 0; k < 6; k++) {
      await page.click(`[data-artab="${k}"]`);
      const len = (await page.textContent('#ar-body')).trim().length;
      if (len < 150) bad.push(`${id}: final step tab ${k} is nearly empty`);
    }
    await page.click('[data-artab="0"]');
    await page.click('#ar-body [data-ark="2"]');
    if (!(await page.textContent('#ar-prog-t')).includes('Step 2 of')) bad.push(`${id}: a lifecycle step did not jump the board`);
    await page.click('[data-artab="1"]');
    await page.click('#ar-body [data-arsel] >> nth=0');
    if (!(await page.isVisible('#ar-note'))) bad.push(`${id}: a component card did not select its part`);
    await page.click('[data-artab="2"]');
    const stages = await page.$$('#ar-body [data-arevo]');
    if (stages.length < P.hld + 1) bad.push(`${id}: evolution shows ${stages.length - 1} stages for ${P.hld} design steps`);
    await page.click('#ar-body [data-arevo="0"]');
    if (!(await page.$('#ar-canvas .sd-node.ar-new')) && !(await page.textContent('#ar-body li.on')).includes('No new parts')) bad.push(`${id}: stage 1 highlights nothing`);
    await page.click('#ar-body [data-arevo="-1"]');
    if ((await page.$$eval('#ar-canvas .sd-node.faint', g => g.length))) bad.push(`${id}: the finished design still has faint parts`);
    await page.click('[data-artab="4"]');
    if ((await page.$$('#ar-body .ar-risk')).length !== P.risks) bad.push(`${id}: risks tab does not list every risk`);
    await page.click('#ar-body [data-arrisk="0"]');
    if (!(await page.$('#ar-canvas .sd-node.sel'))) bad.push(`${id}: showing a risk did not mark its part`);
    // a scenario chip leaves the final step
    await page.click('[data-scen="0"]');
    if (await page.isVisible('#sd-arch') || !(await page.isVisible('#sd-watchbody'))) bad.push(`${id}: a scenario did not leave the final step`);
  }
  await browser.close();
  console.log(`System design workspace: topic list, walkthrough and focus checked; final step on ${probs.length} problems, ${replayed} replayed steps, ${inspected} inspected parts`);
  if (bad.length || errors.length) {
    console.error([...bad, ...errors].join('\n'));
    process.exit(1);
  }
})();
