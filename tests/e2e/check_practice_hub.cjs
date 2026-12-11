// Practice is one hub for every subject, and lessons no longer reroute to it (Phase 2, owner: "the practice section ...
// everything is rerouting there, it's confusing"; chose "One Practice hub, all subjects").
//   1. #/practice lists every subject with real counts, and the learner's solved work shows on each card;
//   2. each card opens that subject's own practice, and the Python list leads back to the hub;
//   3. the Python list carries no tiles that send the learner elsewhere; the Practice tab always lands on the hub;
//   4. Drills and the timed problem live under Interview (tab highlighted, link from the Interview page);
//   5. a lesson's problem opens in the side editor beside the lesson: the address and page stay, a correct answer is
//      accepted, marked solved and counted on the hub; Escape closes it and gives focus back;
//   6. a lesson's free code ("Try this code") runs in the side editor and prints its output there;
//   7. the side editor fits at 1440x900, 768x1024 and 390x844 without covering the whole lesson on wide screens.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const { ROOT, serve, context } = require('./lib/site.cjs');

const PROBS = JSON.parse(execFileSync('python3', ['-I', '-c', `
import tomllib, glob, json
out = []
for f in sorted(glob.glob('content/problems/*.toml')):
    for p in tomllib.load(open(f, 'rb'))['problem']:
        out.append({k: p[k] for k in ('id', 'review', 'title', 'solution', 'starter')})
print(json.dumps(out))`], { cwd: ROOT }).toString());

(async () => {
  const bad = [];
  const { base, close } = await serve();
  const browser = await chromium.launch();
  const ctx = await context(browser, { viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  const card = id => page.locator(`[data-ph="${id}"]`);
  const cardText = id => card(id).locator('.ph-n').innerText();

  // 1. the hub
  const engine = []; page.on('request', q => { if (/\/assets\/vendor\/(skulpt|pyodide|pglite)/.test(q.url())) engine.push(q.url().split('/').pop()); });
  await page.goto(base + '/#/practice');
  await page.waitForSelector('.ph-grid');
  await page.waitForTimeout(1500);
  // the hub runs no code, so it starts no engine (B1: engines load only when a screen runs code)
  if (engine.length) bad.push(`the Practice hub downloaded a code engine it does not use: ${engine.join(' ')}`);
  const ids = await page.$$eval('[data-ph]', a => a.map(x => x.dataset.ph));
  const want = ['py', 'i150', 'sql', 'nosql', 'ml', 'llm', 'sd'];
  if (JSON.stringify(ids) !== JSON.stringify(want)) bad.push(`hub subjects ${JSON.stringify(ids)}, wanted ${JSON.stringify(want)}`);
  const totals = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-ph]')].map(a => [a.dataset.ph, +a.querySelectorAll('.ph-n .tnum')[1].textContent])));
  if (totals.py !== PROBS.length) bad.push(`Python card counts ${totals.py} problems, content has ${PROBS.length}`);
  if (totals.i150 !== 150) bad.push(`Important 150 card counts ${totals.i150}`);
  for (const [k, n] of Object.entries(totals)) if (!(n > 0)) bad.push(`${k} card counts ${n} exercises`);
  if ((await cardText('py')).trim() !== `0 of ${PROBS.length} solved`) bad.push(`new learner's Python card says "${await cardText('py')}"`);

  // solved work from each subject's own keys shows on its card
  await page.evaluate(py => localStorage.setItem('cs.solved.py.' + py, '1'), PROBS[0].id);
  await page.goto(base + '/#/sql/practice'); await page.waitForTimeout(400);
  const sqlId = await page.evaluate(() => { const b = document.querySelector('[data-sqp]'); return b ? b.dataset.sqp : null; });
  if (sqlId) await page.evaluate(id => localStorage.setItem('lr.sql.prob', JSON.stringify({ [id]: { solved: true, tried: true } })), sqlId);
  await page.goto(base + '/#/practice'); await page.waitForSelector('.ph-grid');
  if ((await cardText('py')).trim() !== `1 of ${PROBS.length} solved`) bad.push(`after solving one, the Python card says "${await cardText('py')}"`);
  if (sqlId && !/^1 of /.test((await cardText('sql')).trim())) bad.push(`after solving one SQL problem, the SQL card says "${await cardText('sql')}"`);
  if (!sqlId) bad.push('could not find a SQL problem id on #/sql/practice (data-sqp)');

  // 2. every card opens its own practice
  const where = { py: /^#\/practice\/py$/, i150: /^#\/dsa\/150/, sql: /^#\/sql\/practice/, nosql: /^#\/nosql\/practice/, ml: /^#\/learnml\/practice/, llm: /^#\/llms\/practice/, sd: /^#\/build\/challenges/ };
  for (const id of want) {
    await page.goto(base + '/#/practice'); await page.waitForSelector('.ph-grid');
    await card(id).click(); await page.waitForTimeout(500);
    const h = await page.evaluate(() => location.hash);
    if (!where[id].test(h)) bad.push(`${id} card went to ${h}`);
    if (await page.locator('.ph-grid:visible').count()) bad.push(`${id} card left the hub on screen`);
  }
  await page.goto(base + '/#/practice/py'); await page.waitForSelector('.pset-row');
  for (const t of ['#pset-drills', '#pset-algo', '#pset-iv', '.pset-ways']) if (await page.locator(t).count()) bad.push(`the Python list still has ${t}, which sends learners elsewhere`);
  await page.click('[data-ph-hub]'); await page.waitForTimeout(300);
  if (await page.evaluate(() => location.hash) !== '#/practice' || !await page.locator('.ph-grid').count()) bad.push('"All subjects" on the Python list did not return to the hub');
  await page.goto(base + '/#/practice/py/' + PROBS[1].id); await page.waitForTimeout(400);
  await page.click('.modes .tab[data-mode="practice"]'); await page.waitForTimeout(300);
  if (await page.evaluate(() => location.hash) !== '#/practice') bad.push('the Practice tab from a problem did not land on the hub');
  await page.goto(base + '/#/learn/py'); await page.waitForTimeout(300);
  await page.click('.modes .tab[data-mode="practice"]'); await page.waitForTimeout(300);
  if (await page.evaluate(() => location.hash) !== '#/practice') bad.push('the Practice tab from a lesson did not land on the hub');
  await page.goBack(); await page.waitForTimeout(300);
  if (!/^#\/learn\/py/.test(await page.evaluate(() => location.hash))) bad.push('Back from the hub did not return to the lesson list');

  // 4. drills under Interview
  await page.goto(base + '/#/drills'); await page.waitForTimeout(400);
  const sel = await page.evaluate(() => (document.querySelector('.modes .tab[aria-selected="true"]') || {}).dataset);
  if (!sel || sel.mode !== 'interview') bad.push(`on #/drills the highlighted tab is ${sel && sel.mode}, wanted interview`);
  for (const t of ['#dr-guided', '#dr-deep', '#dr-algos']) if (await page.locator(t).count()) bad.push(`Drills still has ${t}, which sends learners to other sections`);
  if (!await page.locator('#dr-interview').count()) bad.push('Drills lost the timed problem (Interview mode)');
  await page.goto(base + '/#/interview'); await page.waitForTimeout(400);
  await page.click('.iq-drills'); await page.waitForTimeout(400);
  if (await page.evaluate(() => location.hash) !== '#/drills') bad.push('the Drills link on Interview did not open Drills');

  // 5. a lesson's problem in the side editor
  const P = PROBS.find(p => !p.review.startsWith('dsa:') && p.id !== PROBS[0].id);
  await page.goto(base + '/#/learn/py/' + P.review);
  // the lesson is drawn once its chapter's bundle has arrived (course chapters on demand), not when the course code is in
  await page.waitForFunction(id => window.LR_COURSE && co.view === 'lesson' && co.id === id && coLesson(), P.review);
  await page.evaluate(() => window.LR_COURSE.go(window.LR_COURSE.trace().length));
  const lessonHash = await page.evaluate(() => location.hash);
  const btn = page.locator(`#co-endcard [data-pprob="${P.id}"]`);
  if (!await btn.count()) bad.push(`lesson ${P.review} does not offer ${P.id}`);
  else {
    await btn.focus(); await page.keyboard.press('Enter'); await page.waitForSelector('#tryit:not([hidden])');
    await page.waitForTimeout(300);
    const s = await page.evaluate(() => ({ at: location.hash, mode: document.body.dataset.mode, t: document.querySelector('#ty-t').textContent, code: document.querySelector('#ty-code').value, focus: document.activeElement && document.activeElement.id }));
    if (s.at !== lessonHash || s.mode !== 'lesson') bad.push(`opening the problem moved the page: ${JSON.stringify(s)}`);
    if (s.t !== P.title) bad.push(`side editor title "${s.t}", wanted "${P.title}"`);
    if (s.code.trim() !== P.starter.trim()) bad.push('side editor did not start from the starter code');
    if (s.focus !== 'ty-code') bad.push(`focus went to ${s.focus}, wanted the editor`);
    // a wrong answer first: the starter
    await page.click('#ty-submit'); await page.waitForSelector('#ty-res .con-head', { timeout: 30000 });
    if (!/Not accepted yet/.test(await page.locator('#ty-res .con-head').innerText())) bad.push('the starter code was accepted');
    await page.fill('#ty-code', P.solution);
    await page.click('#ty-submit'); await page.waitForFunction(() => /Accepted/.test((document.querySelector('#ty-res .con-head') || {}).textContent || '') && !/Not/.test(document.querySelector('#ty-res .con-head').textContent), null, { timeout: 30000 }).catch(() => {});
    const r = await page.evaluate(id => ({ head: (document.querySelector('#ty-res .con-head') || {}).textContent, solved: localStorage.getItem('cs.solved.py.' + id), draft: localStorage.getItem('cs.draft.py.' + id) }), P.id);
    if (!/^Accepted/.test(r.head || '')) bad.push(`the reference solution was not accepted: ${r.head}`);
    if (r.solved !== '1') bad.push('solving in the side editor did not mark the problem solved');
    if ((r.draft || '').trim() !== P.solution.trim()) bad.push('the side editor did not keep the draft under the Practice key');
    // 7. layout: wide screens keep the lesson visible beside it
    const L = await page.evaluate(() => { const d = document.querySelector('#tryit').getBoundingClientRect(), c = document.querySelector('#course').getBoundingClientRect(); return { dl: d.left, dw: d.width, cr: c.right }; });
    if (L.cr > L.dl + 1) bad.push(`at 1440 the lesson (right ${L.cr}) runs under the side editor (left ${L.dl})`);
    await page.keyboard.press('Escape');
    const after = await page.evaluate(id => ({ open: !!document.querySelector('#tryit:not([hidden])'), focus: document.activeElement && document.activeElement.dataset.pprob }), P.id);
    if (after.open) bad.push('Escape did not close the side editor');
    if (after.focus !== P.id) bad.push('closing the side editor did not give focus back to the button');
    await page.goto(base + '/#/practice'); await page.waitForSelector('.ph-grid');
    if ((await cardText('py')).trim() !== `2 of ${PROBS.length} solved`) bad.push(`the hub did not count the problem solved in the side editor: "${await cardText('py')}"`);
  }

  // 6. free code from a DSA simulation runs in the side editor
  await page.goto(base + '/#/dsa/learn/binary-search'); await page.waitForTimeout(800);
  const ed = page.locator('[data-a="editor"]').first();
  if (await ed.count()) {
    const h0 = await page.evaluate(() => location.hash);
    await ed.click(); await page.waitForSelector('#tryit:not([hidden])');
    await page.click('#ty-run'); await page.waitForSelector('#ty-res .ty-out', { timeout: 30000 });
    const o = await page.evaluate(() => ({ out: document.querySelector('#ty-res .ty-out').textContent, at: location.hash, err: !!document.querySelector('#ty-res .t-got') }));
    if (o.at !== h0) bad.push(`the simulation's editor moved the page to ${o.at}`);
    if (o.err || !o.out.trim() || o.out === '(nothing printed)') bad.push(`the simulation's code did not run in the side editor: ${JSON.stringify(o)}`);
    await page.click('#ty-close');
  } else bad.push('no "editor" action on the binary search simulation');

  // 7. the side editor fits on a tablet and a phone
  for (const [w, h] of [[768, 1024], [390, 844]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(base + '/#/learn/py/' + P.review);
    await page.waitForFunction(id => window.LR_COURSE && co.view === 'lesson' && co.id === id && coLesson(), P.review);
    await page.evaluate(() => window.LR_COURSE.go(window.LR_COURSE.trace().length));
    await page.locator(`#co-endcard [data-pprob="${P.id}"]`).click(); await page.waitForSelector('#tryit.in');
    await page.waitForTimeout(350);
    const g = await page.evaluate(() => { const r = document.querySelector('#tryit').getBoundingClientRect(), b = document.querySelector('#ty-submit').getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, sb: b.bottom, sw: document.documentElement.scrollWidth }; });
    if (g.l < -1 || g.r > w + 1 || g.b > h + 1) bad.push(`${w}x${h}: side editor sticks out ${JSON.stringify(g)}`);
    if (g.sw > w + 1) bad.push(`${w}x${h}: the page scrolls sideways (${g.sw})`);
    await page.click('#ty-close');
  }

  if (errs.length) bad.push('page errors: ' + errs.slice(0, 3).join(' | '));
  await browser.close(); close();
  if (bad.length) { console.log(bad.length + ' problem(s):\n  ' + bad.join('\n  ')); process.exit(1); }
  console.log(`check_practice_hub: OK (${want.length} subjects, ${PROBS.length} Python problems, side editor at 3 sizes)`);
})();
