// Regression checks for the issues found in the December 2026 pre-launch audit:
//   1. two learners who share a browser never see each other's progress or notes: logging out puts the progress
//      away with that account and clears the page; logging back in brings it back; a new account starts clean,
//   2. leaving the log in page by an address that names a page opens that page (it used to open the page
//      visited before logging in),
//   3. a part with no live instance answers no requests at all (a dead database used to serve 1 in 18),
//   4. the complexity labels fixed in the audit stay right (Kruskal keeps a sorted copy of the edges; counting sort
//      returns a new list),
//   6. the optional Coach proxy (tools/coach-proxy/worker.js) refuses other origins, oversize max_tokens, tools and
//      beta features the Coach does not use, and counts a request only once it is valid,
//   7. the playground's "Each part" bars are not rebuilt on every tick, so clicking one selects that part,
//   8. the design rule from the unslop pass holds: no uppercase, tracked labels in the stylesheet,
//   9. every simulation's "Random" button makes an input the simulation accepts (the ring buffer's could store more
//      values than its slots, so a later "-" found nothing and the run was refused),
//   5. no page scrolls sideways on laptops (1024, 1280, 1512 wide), a tablet (820 wide) or a phone (390 wide), every section tab is on screen, including the 16 DSA lessons and the
//      tablet header that used to cut off Sign up.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');

async function context(browser, viewport) {
  const ctx = await browser.newContext({ viewport });
  await ctx.route('https://lr.test/**', r => r.fulfill({ body: html, contentType: 'text/html' }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.route(/cdn\.jsdelivr\.net/, r => r.abort());
  return ctx;
}

(async () => {
  const browser = await chromium.launch();
  const bad = [], errors = [];
  const ctx = await context(browser, { width: 1440, height: 900 });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  const progress = () => page.evaluate(() => Object.keys(localStorage).filter(k => /^(lr\.(i150|notes|course|dsa)|cs\.(trophy|last|solved|draft)\.)/.test(k)).sort());
  const signUp = async (name, email) => {
    await page.goto('https://lr.test/#/signup'); await page.waitForSelector('#au-name');
    await page.fill('#au-name', name); await page.fill('#au-email', email); await page.fill('#au-pass', 'correct horse 1');
    await page.click('#au-submit'); await page.waitForSelector('#acct-btn');
  };
  const logOut = async () => {
    await page.click('#acct-btn');
    await Promise.all([page.waitForNavigation(), page.click('#acct-out')]);
    await page.waitForSelector('#acct [data-go="login"]');
  };

  // 1. two learners on one browser
  await signUp('Asha', 'asha@example.com');
  await page.evaluate(() => { localStorage.setItem('lr.i150.p', JSON.stringify({ 'best-trade': { solved: 1, tries: 1 } })); localStorage.setItem('lr.notes.blank', 'Asha private note'); });
  const asha = await progress();
  await logOut();
  if ((await progress()).length) bad.push('after logging out, the progress keys are still on the page: ' + (await progress()).join(', '));
  if (!/logged out/i.test(await page.textContent('#toast'))) bad.push('logging out does not say so after the page restarts');
  await signUp('Ben', 'ben@example.com');
  const ben = await progress();
  if (ben.length) bad.push('a new account sees the previous learner\'s progress: ' + ben.join(', '));
  if (await page.evaluate(() => document.body.innerText.includes('Asha private note'))) bad.push('Ben can read Asha\'s note');
  await logOut();
  await page.goto('https://lr.test/#/login'); await page.waitForSelector('#au-email');
  await page.fill('#au-email', 'asha@example.com'); await page.fill('#au-pass', 'correct horse 1');
  await Promise.all([page.waitForNavigation(), page.click('#au-submit')]);
  await page.waitForSelector('#acct-btn');
  const back = await progress();
  if (JSON.stringify(back) !== JSON.stringify(asha)) bad.push(`Asha's progress did not come back: had ${asha}, now ${back}`);
  if (await page.evaluate(() => localStorage.getItem('lr.notes.blank')) !== 'Asha private note') bad.push('Asha\'s note did not come back');
  if (await page.getAttribute('#acct-btn', 'title') !== 'Asha') bad.push('after logging back in the header does not show Asha');
  /* progress made before logging in stays with whoever logs in next (here a fresh guest signs up) */
  await logOut();
  await page.evaluate(() => localStorage.setItem('lr.dsa.done', '["arrays"]'));
  await signUp('Cleo', 'cleo@example.com');
  if (await page.evaluate(() => localStorage.getItem('lr.dsa.done')) !== '["arrays"]') bad.push('progress made before signing up was lost');

  // 2. leaving the log in page by an address
  await page.goto('https://lr.test/#/coach'); await page.waitForTimeout(300);
  await page.goto('https://lr.test/#/login'); await page.waitForSelector('#au-email');
  await page.evaluate(() => { location.hash = '#/dsa/learn/big-o'; }); await page.waitForTimeout(500);
  if (await page.evaluate(() => location.hash) !== '#/dsa/learn/big-o') bad.push('from the log in page, #/dsa/learn/big-o opened ' + await page.evaluate(() => location.hash));

  // 3. dead parts answer nothing
  const dead = await page.evaluate(() => {
    const { RigModel } = window.LR_RIG, out = [];
    const db = RigModel.solve({ nodes: [{ id: 'u', kind: 'client' }, { id: 'app', kind: 'app', n: 2 }, { id: 'db', kind: 'sql', n: 1, down: 1 }], edges: [['u', 'app'], ['app', 'db']], rps: 1000, reads: .8 });
    if (db.node.db.served !== 0 || Math.round(db.errPct) !== 100) out.push(`a dead database still served ${db.node.db.served} requests a second (${db.errPct}% failed)`);
    const app = RigModel.solve({ nodes: [{ id: 'u', kind: 'client' }, { id: 'app', kind: 'app', n: 2, down: 2 }, { id: 'db', kind: 'sql' }], edges: [['u', 'app'], ['app', 'db']], rps: 1000, reads: .8 });
    if (app.node.app.served !== 0) out.push(`app servers with every instance down still served ${app.node.app.served} a second`);
    const half = RigModel.solve({ nodes: [{ id: 'u', kind: 'client' }, { id: 'app', kind: 'app', n: 2, down: 1 }, { id: 'db', kind: 'sql' }], edges: [['u', 'app'], ['app', 'db']], rps: 1000, reads: .8 });
    if (!(half.node.app.served > 0)) out.push('one live app server out of two served nothing');
    return out;
  });
  bad.push(...dead);

  // 9. random inputs are always valid
  const randBad = await page.evaluate(() => { const out = []; for (const A of window.LR_ALGO.ALGOS) { if (!A.rand) continue;
    for (let i = 0; i < 200; i++) { const raw = A.rand(), r = window.LR_ALGO.parse(A, raw); if (r && r.err) { out.push(`${A.id}: Random gave ${JSON.stringify(raw)}, refused: ${r.err}`); break; } } } return out; });
  bad.push(...randBad);

  // 4. complexity labels
  const labels = await page.evaluate(() => Object.fromEntries(window.LR_ALGO.ALGOS.filter(a => ['kruskal', 'counting-sort'].includes(a.id)).map(a => [a.id, a.space])));
  if (labels.kruskal !== 'O(V + E)') bad.push('Kruskal space should be O(V + E) (sorted copy of the edges), not ' + labels.kruskal);
  if (labels['counting-sort'] !== 'O(n + k)') bad.push('counting sort space should be O(n + k) (counters plus the output list), not ' + labels['counting-sort']);
  // 7. playground bars survive the live ticks and select their part
  await page.evaluate(() => { location.hash = '#/build'; }); await page.waitForSelector('.bd-bar');
  const first = await page.evaluateHandle(() => document.querySelector('.bd-bar'));
  await page.waitForTimeout(1500);
  if (!(await page.evaluate(b => b.isConnected, first))) bad.push('playground: the part bars are rebuilt on every tick, so a click on one can be lost');
  const pick = await page.evaluate(b => b.dataset.pick, first);
  await page.click(`.bd-bar[data-pick="${pick}"]`, { timeout: 3000 }).catch(e => bad.push('playground: a part bar could not be clicked: ' + e.message.split('\n')[0]));
  if (await page.evaluate(() => window.LR_BUILD.state.sel) !== pick) bad.push('playground: clicking a part bar did not select that part');
  await ctx.close();

  // 5. nothing scrolls sideways on tablets and phones
  const ROUTES = ['#/', '#/learn/py', '#/learn/java', '#/learn/py/py-for-loop', '#/practice/py', '#/practice/py/editor', '#/drills', '#/dsa', '#/dsa/150',
    '#/system-design/concepts', '#/build', '#/plan', '#/coach', '#/tony', '#/interview', '#/login',
    ...['string-match', 'fast-slow', 'cycle-detect', 'k-way-merge', 'topo-sort', 'kruskal', 'frac-knapsack', 'word-search', 'decision-tree', 'climb-stairs',
      'house-robber', 'lcs', 'edit-distance', 'grid-dp', 'state-machine', 'bitmask', 'bit-and', 'bit-or'].map(id => '#/dsa/learn/' + id)];
  let checked = 0;
  for (const [name, vp] of [['laptop 1512', { width: 1512, height: 900 }], ['laptop 1280', { width: 1280, height: 800 }], ['small laptop', { width: 1024, height: 768 }], ['tablet', { width: 820, height: 1180 }], ['phone', { width: 390, height: 844 }]]) {
    const c = await context(browser, vp), p = await c.newPage();
    p.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    await p.goto('https://lr.test/#/'); await p.waitForTimeout(600);
    for (const h of ROUTES) {
      await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(450);
      const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (over > 1) bad.push(`${name} ${h}: the page scrolls ${over}px sideways`);
      checked++;
    }
    await p.evaluate(() => { location.hash = '#/learn/py'; }); await p.waitForTimeout(400);
    const cut = await p.evaluate(() => { const b = document.querySelector('#acct .btn-primary'); return b ? b.getBoundingClientRect().right - window.innerWidth : 0; });
    if (cut > 0) bad.push(`${name}: Sign up is cut off by ${Math.round(cut)}px`);
    // every section tab is on screen, not hidden inside a scrolling strip
    const hid = await p.evaluate(() => [...document.querySelectorAll('.modes .tab')].filter(t => t.offsetParent).filter(t => { const r = t.getBoundingClientRect(), m = t.parentElement.getBoundingClientRect(); return r.right > m.right + 1 || r.left < m.left - 1 || r.right > window.innerWidth; }).map(t => t.textContent.trim()));
    if (hid.length) bad.push(`${name}: section tabs off screen: ${hid.join(', ')}`);
    await c.close();
  }

  // 8. no uppercase tracked labels (design rule since the unslop redesign)
  const css = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'css', 'app.css'), 'utf8');
  const upper = (css.match(/[^{}]*\{[^{}]*text-transform:\s*uppercase/g) || []).map(r => r.split('{')[0].trim());
  if (upper.length) bad.push('uppercase labels are back: ' + upper.join(', '));

  // 6. the Coach proxy, with a stand-in KV and upstream (no request leaves this machine)
  /* loaded as a module from its text, so it works on Node 20 without "type": "module" */
  const workerSrc = fs.readFileSync(path.join(__dirname, '..', '..', 'tools', 'coach-proxy', 'worker.js'), 'utf8');
  const worker = (await import('data:text/javascript,' + encodeURIComponent(workerSrc))).default;
  const kv = new Map(), sent = [];
  const env = { ANTHROPIC_API_KEY: 'sk-test', ALLOWED_ORIGINS: 'https://learners-room.com', DAILY_LIMIT: '3', COACH_KV: { get: async k => kv.get(k), put: async (k, v) => { kv.set(k, v); } } };
  const realFetch = global.fetch;
  global.fetch = async (url, init) => { sent.push(init.headers); return new Response('event: message_stop\n\n', { status: 200, headers: { 'content-type': 'text/event-stream' } }); };
  const call = (body, headers = {}) => worker.fetch(new Request('https://proxy.test/v1/messages', { method: 'POST', headers: { origin: 'https://learners-room.com', 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) }), env);
  const ok = { model: 'claude-opus-5-5', max_tokens: 16000, stream: true, messages: [{ role: 'user', content: 'hi' }] };
  const expect = async (what, res, status) => { if (res.status !== status) bad.push(`proxy: ${what} gave ${res.status}, expected ${status}`); };
  await expect('another origin', await call(ok, { origin: 'https://evil.test' }), 403);
  await expect('max_tokens 64000', await call({ ...ok, max_tokens: 64000 }), 400);
  await expect('tools', await call({ ...ok, tools: [{ name: 'x' }] }), 400);
  await expect('another beta', await call(ok, { 'anthropic-beta': 'server-side-fallback-2026-07-01, code-execution-2025-08-25' }), 400);
  if (kv.size) bad.push('proxy: refused requests were counted against the daily limit');
  await expect('a Coach request', await call(ok, { 'anthropic-beta': 'server-side-fallback-2026-07-01' }), 200);
  if (!sent.length || sent[0].authorization !== 'Bearer sk-test' || sent[0]['anthropic-beta'] !== 'server-side-fallback-2026-07-01') bad.push('proxy: the forwarded request does not carry the key and the Coach\'s beta');
  await call(ok); await call(ok);
  await expect('the fourth request of the day (limit 3)', await call(ok), 429);
  global.fetch = realFetch;

  if (errors.length) bad.push(...errors.map(e => 'page error: ' + e));
  await browser.close();
  console.log(`Audit regressions: shared-browser accounts (3 learners), log in page addresses, dead parts, 2 complexity labels, Random inputs of every simulation (200 draws each), the Coach proxy's limits, playground bars, no uppercase labels, ${checked} laptop, tablet and phone pages without sideways scrolling`);
  if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
})();
