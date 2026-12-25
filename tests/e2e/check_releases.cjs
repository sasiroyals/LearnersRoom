// Upgrade and rollback between real releases with real learner work (Phase 2B mandatory addition 11).
// Phase 2 (main 6ddb9ca, built in P2_DIR, default /tmp/wt_p2: git worktree add /tmp/wt_p2 6ddb9ca && cd /tmp/wt_p2 &&
// python3 build.py) and this build are served on one origin, the way the deploy workflow publishes them: index.html is
// the live release's, and bundles of earlier releases stay in b/ (deploy-aws.yml keeps them), so an open tab keeps
// finding its own code.
//   1. on Phase 2: two profiles do real work through the pages (course, DSA, SQL, NoSQL, ML, LLM lessons to the end,
//      Tony questions, a note, saved practice code and a solved practice problem); a second tab stays open on Phase 2;
//   2. upgrade: the new release opens the same profile with byte-identical work, the profile list is the same, the other
//      profile's parked work comes back byte-identical when opened, and their Tony conversations are on screen;
//   3. the Phase 2 tab that was open during the deploy opens a track it had not loaded (its own bundle) without errors;
//   4. the new release adds work (Tony, a lesson, a note);
//   5. rollback to Phase 2: nothing the new release wrote is lost or rewritten, the new Tony question is on screen, and
//      a profile round trip on Phase 2 (to the other profile and back) gives the work back byte-identical;
//   6. upgrade again: still identical.
// Allowed differences: lr.last (the last page) and cs.lang (the language tab), which every page writes as it opens.
// Phase 1 (pre-profile-migration) storage is covered by check_profile_migration.cjs (real d0f4f8b fixtures).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { ROOT, TYPES, headersFor, context } = require('./lib/site.cjs');

const P2 = process.env.P2_DIR || '/tmp/wt_p2';
const DEVICE = /^lr\.(users|session|acct|switch|theme|cloud|flash|moved|ai|bak|schema)(\.|$)/;
const VOLATILE = new Set(['lr.last', 'cs.lang']);
const ORIGIN = 'https://lr.test';

(async () => {
  if (!fs.existsSync(path.join(P2, 'index.html')) || !fs.existsSync(path.join(P2, 'b'))) {
    console.log(`releases: SKIPPED, Phase 2 is not built in ${P2} (see the header)`); process.exit(2);
  }
  const REL = { p2: P2, p2b: ROOT };
  let live = 'p2';
  /* each release is known by the shell bundle its index.html names */
  const SHELL = Object.fromEntries(Object.entries(REL).map(([k, d]) => [k, /src="(b\/shell\.[0-9a-f]+\.js)"/.exec(fs.readFileSync(path.join(d, 'index.html'), 'utf8'))[1]]));
  const runs = (p, k) => p.evaluate(src => !!document.querySelector(`script[src="${src}"]`), SHELL[k]);
  /* index.html from the live release; a b/, p/ or assets/ file from the live release, else from the other one */
  const fulfill = r => {
    const p = decodeURIComponent(new URL(r.request().url()).pathname);
    let file = null;
    if (/^\/(b|p|assets)\//.test(p)) {
      for (const k of [live, ...Object.keys(REL).filter(x => x !== live)]) {
        const f = path.join(REL[k], p);
        if (f.startsWith(REL[k]) && fs.existsSync(f) && fs.statSync(f).isFile()) { file = f; break; }
      }
      if (!file) return r.fulfill({ status: 404, body: 'not found' });
    } else file = path.join(REL[live], 'index.html');
    return r.fulfill({ path: file, contentType: TYPES[path.extname(file)] || 'application/octet-stream', headers: headersFor(file) });
  };

  const browser = await chromium.launch();
  const ctx = await context(browser, { viewport: { width: 1440, height: 900 } });
  await ctx.route(ORIGIN + '/**', fulfill);
  const bad = [], errors = [];
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(`${live}: ${e}`));
  const storage = (p = page) => p.evaluate(() => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])));
  const who = (p = page) => p.evaluate(() => LR_LEARNER.who() ? LR_LEARNER.who().name : null);
  const mineOf = s => Object.fromEntries(Object.entries(s).filter(([k]) => /^(lr|cs)\./.test(k) && !DEVICE.test(k) && !VOLATILE.has(k)));
  const boxOf = (s, id) => { try { return mineOf(JSON.parse(s['lr.acct.' + id] || '{}')); } catch (e) { return {}; } };
  const diff = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k]);
  const addProfile = async name => {
    await page.goto(ORIGIN + '/#/signup'); await page.waitForSelector('#au-name');
    await page.fill('#au-name', name);
    await Promise.all([page.waitForNavigation(), page.click('#au-submit')]); await page.locator('#acct-btn').waitFor();
  };
  const open = async name => {
    await page.goto(ORIGIN + '/#/login'); await page.locator('#au-profiles .au-prof').first().waitFor();
    await Promise.all([page.waitForNavigation(), page.click(`#au-profiles .au-prof:has-text("${name}")`)]);
    await page.locator('#acct-btn').waitFor();
    if (await who() !== name) bad.push(`${live}: opening ${name}'s profile shows ${await who()}`);
  };
  const toEnd = async (hash, scope) => {
    await page.goto(ORIGIN + '/' + hash);
    await page.waitForFunction(sc => [...document.querySelectorAll(sc + ' .lr-steps')].some(e => e.offsetParent && +e.dataset.n > 0), scope, { timeout: 20000 });
    await page.evaluate(sc => { const bar = [...document.querySelectorAll(sc + ' .lr-steps')].find(e => e.offsetParent);
      bar.querySelector('.lr-seg').dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true })); }, scope);
    await page.waitForTimeout(400);
  };
  const tony = async text => {
    await page.goto(ORIGIN + '/#/tony'); await page.locator('#cx-text').waitFor();
    const n = await page.locator('.cx-m.ai').count();
    await page.fill('#cx-text', text); await page.press('#cx-text', 'Enter');
    await page.waitForFunction(k => document.querySelectorAll('.cx-m.ai:not(.live)').length > k, n, { timeout: 20000 }).catch(() => bad.push(`${live}: Tony did not answer "${text}"`));
  };
  const seesTony = async text => {
    await page.goto(ORIGIN + '/#/tony'); await page.locator('#cx-text').waitFor();
    if (await page.isVisible('#tn-hist') && await page.getAttribute('#tn-hist', 'aria-expanded') !== 'true') { await page.click('#tn-hist'); await page.waitForTimeout(300); }
    return page.evaluate(s => document.body.innerText.includes(s), text);
  };
  /* a full page load (page.goto to the same address with another hash stays in the page) */
  const reload = async () => { await page.goto(ORIGIN + '/#/'); await page.reload(); await page.locator('#acct-btn').waitFor(); };
  const ids = async () => page.evaluate(() => Object.fromEntries(LR_LEARNER.profiles().map(p => [p.name, p.id])));
  const T1 = 'heron 5521 what is a hash table', T2 = 'ibis 7310 what is a linked list', T3 = 'kestrel 2290 explain consistent hashing';

  /* ---- 1. Phase 2: real work by two learners */
  await page.goto(ORIGIN + '/#/'); await page.locator('#acct-btn, #acct [data-go="signup"]').first().waitFor();
  await addProfile('Asha');
  await page.goto(ORIGIN + '/#/learn/py/py-print'); await page.waitForFunction(() => window.LR_COURSE, null, { timeout: 20000 });
  await page.evaluate(() => { LR_COURSE.map('py'); LR_COURSE.open('py-print'); });
  await page.evaluate(() => LR_COURSE.go(LR_COURSE.trace().length)); await page.waitForTimeout(200);
  await toEnd('#/dsa/learn/binary-search', '#dsa');
  await toEnd('#/sql/learn/select', '#sql');
  await toEnd('#/nosql/quorum', '#nosql');
  await toEnd('#/learnml/bayes', '#learnml');
  await toEnd('#/llms/bpe', '#llms');
  await tony(T1);
  await page.evaluate(() => { LR_LEARNER.set('lr.notes.binary-search', 'mid splits the range; stop when lo > hi');
    LR_LEARNER.set('cs.draft.py.banner', 'name = input()\nprint("*" * (len(name) + 4))\n'); LR_LEARNER.set('cs.solved.py.banner', '1'); });
  await addProfile('Ben');
  await toEnd('#/dsa/learn/stack', '#dsa');
  await tony(T2);
  const s1 = await storage(), id1 = await ids();
  const asha1 = boxOf(s1, id1.Asha); let ben1 = mineOf(s1);
  for (const m of ['lr.course', 'lr.dsa', 'lr.sql', 'lr.nosql', 'lr.ml', 'lr.llm', 'lr.tony', 'lr.notes', 'cs.draft', 'cs.solved'])
    if (!Object.keys(asha1).some(k => k.startsWith(m))) bad.push(`Phase 2: Asha's parked work has nothing under ${m} (the test did not exercise it)`);
  if (!Object.keys(ben1).some(k => k.startsWith('lr.tony'))) bad.push("Phase 2: Ben's work has no Tony conversation");
  console.log(`Phase 2: Asha ${Object.keys(asha1).length} keys (parked), Ben ${Object.keys(ben1).length} keys`);
  const oldTab = await ctx.newPage(); oldTab.on('pageerror', e => errors.push('old tab: ' + e));
  await oldTab.goto(ORIGIN + '/#/'); await oldTab.locator('#acct-btn').waitFor();

  /* ---- 2. upgrade */
  live = 'p2b';
  await reload();
  if (!await runs(page, 'p2b')) bad.push('the new release did not load after the deploy');
  const s2 = await storage(), id2 = await ids();
  if (await who() !== 'Ben') bad.push(`after the upgrade the signed-in profile is ${await who()}, not Ben`);
  if (JSON.stringify(id2) !== JSON.stringify(id1)) bad.push(`the profile list changed in the upgrade: ${JSON.stringify(id1)} -> ${JSON.stringify(id2)}`);
  let d = diff(mineOf(s2), ben1); if (d.length) bad.push(`upgrade: ${d.length} of Ben's keys changed: ${d.slice(0, 6).join(', ')}`);
  if (!await seesTony(T2)) bad.push("upgrade: Ben's Tony conversation is not on screen");
  /* ---- 3. the Phase 2 tab that stayed open: a track it had not loaded comes from its own release (checked before any
     profile switch, which reloads every open tab) */
  await oldTab.evaluate(() => { location.hash = '#/sql/learn/where'; });
  await oldTab.waitForFunction(() => [...document.querySelectorAll('#sql .lr-steps')].some(e => e.offsetParent && +e.dataset.n > 0), null, { timeout: 20000 })
    .catch(() => bad.push('the Phase 2 tab left open during the deploy could not open a new track'));
  if (!await runs(oldTab, 'p2')) bad.push('the tab left open is no longer running Phase 2 (it reloaded or mixed releases)');
  await oldTab.close();
  ben1 = mineOf(await storage());   // Ben opened that lesson in the old tab: it is his work now

  await open('Asha');
  d = diff(mineOf(await storage()), asha1); if (d.length) bad.push(`upgrade: Asha's work came back with ${d.length} keys different: ${d.slice(0, 6).join(', ')}`);
  if (!await seesTony(T1)) bad.push("upgrade: Asha's Tony conversation is not on screen");
  if (await seesTony(T2)) bad.push("upgrade: Asha can see Ben's Tony conversation");

  /* ---- 4. the new release adds work */
  await tony(T3);
  await toEnd('#/learnml/linear-regression', '#learnml');
  await page.evaluate(() => LR_LEARNER.set('lr.notes.stack', 'last in, first out'));
  const s4 = await storage(), asha4 = mineOf(s4), ben4 = boxOf(s4, id1.Ben);
  d = diff(ben4, ben1); if (d.length) bad.push(`new release: Ben's parked work changed while Asha worked: ${d.slice(0, 6).join(', ')}`);

  /* ---- 5. rollback to Phase 2 */
  live = 'p2';
  await reload();
  if (!await runs(page, 'p2')) bad.push('rollback: the page does not run Phase 2');
  if (await who() !== 'Asha') bad.push(`rollback: the signed-in profile is ${await who()}, not Asha`);
  d = diff(mineOf(await storage()), asha4); if (d.length) bad.push(`rollback: ${d.length} of Asha's keys changed on Phase 2: ${d.slice(0, 6).join(', ')}`);
  if (!await seesTony(T3)) bad.push('rollback: the Tony question asked on the new release is not on screen in Phase 2');
  await open('Ben');
  d = diff(mineOf(await storage()), ben1); if (d.length) bad.push(`rollback: Ben's work on Phase 2 differs in ${d.length} keys: ${d.slice(0, 6).join(', ')}`);
  await open('Asha');
  const s5 = await storage();
  d = diff(mineOf(s5), asha4); if (d.length) bad.push(`rollback: after a profile round trip on Phase 2, ${d.length} of Asha's keys differ: ${d.slice(0, 6).join(', ')}`);

  /* ---- 6. upgrade again */
  live = 'p2b';
  await reload();
  if (!await runs(page, 'p2b')) bad.push('second upgrade: the new release did not load');
  d = diff(mineOf(await storage()), asha4); if (d.length) bad.push(`second upgrade: ${d.length} of Asha's keys differ: ${d.slice(0, 6).join(', ')}`);
  if (!await seesTony(T3) || !await seesTony(T1)) bad.push("second upgrade: Asha's Tony conversations are not both on screen");

  if (errors.length) bad.push('page errors: ' + errors.slice(0, 3).join(' | '));
  await browser.close();
  if (bad.length) { bad.forEach(b => console.log('FAIL ' + b)); process.exit(1); }
  console.log('releases: Phase 2 -> this build -> Phase 2 -> this build keeps every learner key byte-identical, both profiles, Tony history on screen; an open Phase 2 tab keeps working through the deploy');
})().catch(e => { console.error(e); process.exit(1); });
