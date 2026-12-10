// Stored and address-bar injection probes (audit finding LR-SEC-003: "innerHTML sinks audited").
// The page builds most of its screens with innerHTML, escaping by convention (esc()). This suite attacks every
// place where text the site does not write itself can reach those screens:
//   1. storage: a learner uses every module so the real keys exist, then EVERY string inside every learner key
//      (and the profile names) is replaced by a hostile payload, as a tampered browser or a shared progress file
//      would do; then every page is opened again, including Tony's past conversations and the profile list;
//   2. a progress file whose values are the payload, loaded with "Load progress from a file";
//   3. the address bar: every route with the payload as the id.
// A probe fails if any payload runs (it counts into window.__xss) or leaves a live element (img[src=x], <svg> with
// an onload) in the page. Page errors caused by tampered values are listed, not failed: they are robustness notes.
const { chromium } = require('playwright');
const { serve, context, loadAll } = require('./lib/site.cjs');

const P = `"'><img src=x onerror="window.__xss=(window.__xss||0)+1"><svg onload="window.__xss=(window.__xss||0)+1">`;
const ROUTES = ['#/', '#/learn/py', '#/learn/py/py-print', '#/practice/py', '#/dsa', '#/dsa/learn/binary-search', '#/dsa/150', '#/dsa/150/best-trade',
  '#/algorithms', '#/drills', '#/sql', '#/sql/learn/select', '#/nosql', '#/nosql/quorum', '#/learnml', '#/learnml/bayes', '#/llms', '#/llms/bpe',
  '#/system-design', '#/system-design/url-shortener', '#/system-design/evolution', '#/ai-system-design', '#/build', '#/interview', '#/interview/py',
  '#/plan', '#/coach', '#/tony', '#/tony/settings', '#/credits', '#/login', '#/signup'];
const HOSTILE_IDS = ['#/learn/py/', '#/practice/py/', '#/dsa/learn/', '#/dsa/150/', '#/sql/learn/', '#/nosql/', '#/learnml/', '#/llms/', '#/system-design/', '#/ai-system-design/', '#/interview/', '#/build/', '#/tony/'];

(async () => {
  const site = await serve();
  const browser = await chromium.launch();
  const ctx = await context(browser, { viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const B = site.base, bad = [], notes = [];
  page.on('pageerror', e => notes.push(String(e).slice(0, 160)));
  page.on('dialog', d => { bad.push('a dialog opened: ' + d.message()); d.dismiss(); });
  const toEnd = async (hash, scope) => {
    await page.goto(B + '/' + hash);
    await page.waitForFunction(sc => [...document.querySelectorAll(sc + ' .lr-steps')].some(e => e.offsetParent && +e.dataset.n > 0), scope, { timeout: 20000 }).catch(() => {});
    await page.evaluate(sc => { const bar = [...document.querySelectorAll(sc + ' .lr-steps')].find(e => e.offsetParent); const seg = bar && bar.querySelector('.lr-seg');
      if (seg) seg.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true })); }, scope);
    await page.waitForTimeout(300);
  };
  const probe = async where => {
    const r = await page.evaluate(() => ({ ran: window.__xss || 0, live: document.querySelectorAll('img[src="x"], svg[onload]').length }));
    if (r.ran || r.live) bad.push(`${where}: payload ran ${r.ran} time(s), ${r.live} injected element(s)`);
    await page.evaluate(() => { window.__xss = 0; document.querySelectorAll('img[src="x"], svg[onload]').forEach(e => e.remove()); });
    return r;
  };
  const visit = async (hash, where) => {
    await page.goto(B + '/' + hash); await page.waitForTimeout(450);
    await probe(where || hash);
  };

  // ---- 1. real keys from every module, then every string in them replaced
  await page.goto(B + '/'); await page.waitForTimeout(300);
  await loadAll(page);
  await page.evaluate(() => { LR_COURSE.map('py'); LR_COURSE.open('py-print'); });
  await page.evaluate(() => LR_COURSE.go(LR_COURSE.trace().length)); await page.waitForTimeout(200);
  for (const [h, sc] of [['#/dsa/learn/binary-search', '#dsa'], ['#/sql/learn/select', '#sql'], ['#/nosql/quorum', '#nosql'], ['#/learnml/bayes', '#learnml'], ['#/llms/bpe', '#llms']]) await toEnd(h, sc);
  await page.goto(B + '/#/dsa/150/best-trade'); await page.waitForTimeout(800);
  await page.goto(B + '/#/system-design/url-shortener'); await page.waitForTimeout(800);
  await page.goto(B + '/#/tony'); await page.waitForSelector('#cx-text');
  await page.fill('#cx-text', 'what is a hash table'); await page.press('#cx-text', 'Enter'); await page.waitForTimeout(800);
  await page.goto(B + '/#/interview/py'); await page.waitForTimeout(500);
  await page.evaluate(() => { const X = window.LR_PLAN, T = X.pd.today(); X.plan = { role: 'job', topics: ['py', 'dsa', 'sd'], level: 'some', target: X.pd.add(T, 60), mins: 60, days: [0, 1, 2, 3, 4, 5, 6], rest: [X.pd.add(T, 3)], goals: ['interview'], start: T, tasks: [] }; X.build(X.plan); X.save(); });
  await page.goto(B + '/#/build'); await page.waitForTimeout(600);
  await page.evaluate(() => { const L = window.LR_BUILD; L.add('cache'); });
  const n = await page.evaluate(p => {
    const deep = v => typeof v === 'string' ? p : Array.isArray(v) ? v.map(deep) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)])) : v;
    let n = 0;
    for (const k of Object.keys(localStorage)) {
      if (!LR_LEARNER.mine(k)) continue;
      const v = localStorage.getItem(k); let out;
      try { const j = JSON.parse(v); out = typeof j === 'object' && j ? JSON.stringify(deep(j)) : p; } catch (e) { out = p; }
      localStorage.setItem(k, out); n++;
    }
    // the hand-written stores a learner's own text lands in
    localStorage.setItem('lr.notes.blank', p); localStorage.setItem('cs.draft.py.blank', p);
    localStorage.setItem('lr.last', JSON.stringify({ k: p, id: p, t: Date.now() }));
    localStorage.setItem('lr.users', JSON.stringify({ [p]: { name: p, created: 1 }, 'p.x': { name: p, created: 2 } }));
    return n;
  }, P);
  console.log(`tampered ${n} learner keys`);
  await page.reload(); await page.waitForTimeout(500);   // every module reads its keys again
  for (const h of ROUTES) await visit(h, 'tampered storage ' + h);
  await page.goto(B + '/#/tony'); await page.waitForSelector('#cx-text');
  if (await page.isVisible('#tn-hist')) { await page.click('#tn-hist'); await page.waitForTimeout(300); }
  await probe("tampered storage: Tony's past conversations");
  await page.goto(B + '/#/login'); await page.waitForTimeout(300);
  if (await page.locator('#au-profiles .au-prof').count() < 1) bad.push('the profile list did not show the tampered profiles (the probe did not reach it)');
  await probe('tampered storage: profile list');

  // ---- 2. a hostile progress file
  await page.evaluate(() => localStorage.clear());
  await page.goto(B + '/'); await page.waitForTimeout(300);
  await page.evaluate(p => window.LR_PROG.import(JSON.stringify({ app: 'learnersroom', version: 1, progress: {
    'lr.notes.blank': p, 'lr.last': JSON.stringify({ k: 'i150', id: p, t: 1 }), 'lr.plan': JSON.stringify({ goal: p, name: p, tasks: [{ t: p, title: p }] }),
    'lr.i150.best-trade': JSON.stringify({ solved: 1, notes: p }), 'cs.draft.py.blank': p, 'lr.sql.hist': JSON.stringify([p]), 'lr.build.saved': JSON.stringify([{ name: p, nodes: [{ label: p, note: p }] }]) } })), P);
  await page.waitForNavigation({ timeout: 10000 }).catch(() => {});
  for (const h of ['#/', '#/plan', '#/dsa/150/best-trade', '#/build', '#/sql', '#/practice/py']) await visit(h, 'progress file ' + h);

  // ---- 2b. a playground design file from someone else, with markup in a part's id
  await page.evaluate(() => localStorage.clear());
  await page.goto(B + '/#/build'); await page.waitForTimeout(600);
  await page.click('#bd-designs'); await page.waitForSelector('#bd-file-in', { state: 'attached' });
  const design = { nodes: [{ id: 'users', kind: 'client', x: 100, y: 200 }, { id: P, kind: 'app', x: 300, y: 200 }], edges: [['users', P]], rps: 100, reads: 0.9 };
  await page.setInputFiles('#bd-file-in', { name: 'design.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(design)) });
  await page.waitForTimeout(600);
  await probe('playground design file');
  if (await page.evaluate(p => JSON.stringify(localStorage.getItem('lr.build') || '').includes('onerror'), P)) bad.push('a design file with markup in an id was accepted and saved');

  // ---- 3. the address bar
  await page.evaluate(() => localStorage.clear());
  for (const pre of HOSTILE_IDS) await visit(pre + encodeURIComponent(P), 'address ' + pre + '<payload>');
  await visit('#/' + encodeURIComponent(P), 'address #/<payload>');

  await browser.close(); site.close();
  if (notes.length) console.log(`(${notes.length} page errors from tampered values, e.g. ${[...new Set(notes)].slice(0, 3).join(' | ')})`);
  if (bad.length) { console.log(bad.join('\n')); console.log(`injection probes: ${bad.length} problems`); process.exit(1); }
  console.log(`injection probes: ${n} tampered learner keys, a hostile progress file and hostile addresses on ${ROUTES.length + HOSTILE_IDS.length + 7} screens; nothing ran`);
})().catch(e => { console.error(e); process.exit(1); });
