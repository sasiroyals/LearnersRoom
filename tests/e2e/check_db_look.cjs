// The Databases look (src/js/39-db-look.js, 39-db-fx.js, src/css/db-look.css). Checks:
//   1. the Databases hub shows one card per course, each with its own live machine (a Rig with packets) labelled
//      as a capacity model, the course's real lesson count and a button naming the lesson to open next,
//   2. the SQL and NoSQL pages open with a live machine whose controls change the model's numbers, and each
//      challenge can be met with those controls: SQL at 12k/s with a Redis cache, and again with three read replicas;
//      NoSQL at 40k/s with five nodes and one switched off. Not meeting it shows the goals unticked,
//   3. every NoSQL lesson tile carries a picture drawn from its own simulation,
//   4. in a real SQL lesson (WHERE, on real PostgreSQL) stepping forward makes rows fly: a row that passes the test
//      leaves a streak and lights the gate green, a row that fails lights it red; under reduced motion none of
//      that is drawn,
//   5. on a phone nothing on these pages overflows sideways, and no page throws.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.txt': 'text/plain' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(ROOT, p === '/' ? 'index.html' : p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
let fails = 0;
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails++; };

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const B = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  const open = async (opts = {}) => {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1440, height: 950 } }, opts));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e)));
    return { ctx, page, errors };
  };
  const { ctx, page, errors } = await open();

  // 1
  await page.goto(B + '/#/databases');
  // the cards are there before any course has arrived; each machine follows with its own course
  await page.waitForSelector('#hub .lr-card'); ok((await page.$$('#hub .lr-card')).length === 2, 'both cards are drawn before their courses arrive');
  await page.waitForFunction(() => document.querySelectorAll('#hub .lr-card .rig-svg').length === 2);
  const cards = await page.$$eval('#hub .lr-card', cs => cs.map(c => ({ id: c.querySelector('[data-lr-track]').dataset.lrTrack, rig: !!c.querySelector('.rig-svg'), model: (c.querySelector('.db-model') || {}).textContent, text: c.textContent, go: (c.querySelector('.lr-card-go') || {}).textContent })));
  const counts = await page.evaluate(() => ({ sql: window.LR_SQL_DATA.order.length, nosql: window.LR_NOSQL ? window.LR_NOSQL.data.lessons.length : 0 }));
  ok(cards.length === 2 && cards.map(c => c.id).join() === 'sql,nosql', 'the hub shows a card for SQL and for NoSQL, in order');
  ok(cards.every(c => c.rig && c.model === 'Capacity model'), 'each card has a live machine labelled as a capacity model');
  ok(cards[0].text.includes(`${counts.sql} lessons`) && cards[1].text.includes(`${counts.nosql} lessons`), 'each card shows its real lesson count');
  ok(cards.every(c => /^(Start|Continue): /.test((c.go || '').trim())), 'each card names the lesson to open next');
  await page.waitForTimeout(800);
  ok(await page.$$eval('#hub .lr-card .rig-pk, #hub .lr-card .rig-packet, #hub .lr-card [class*="pk"]', x => x.length) > 0, 'packets travel on the hub machines');
  await page.click('#hub [data-lr-track="nosql"]');
  await page.waitForSelector('#nq-mach .rig-svg');
  ok(page.url().endsWith('#/nosql'), 'a card opens its course');

  // 2
  const goals = async sel => page.$$eval(sel + ' .h-chal-c li', l => l.map(x => x.classList.contains('ok')));
  const setRange = async (sel, v) => page.evaluate(([s, v]) => { const r = document.querySelector(s); r.value = v; r.dispatchEvent(new Event('input')); }, [sel, v]);
  const nums = async sel => page.$$eval(sel + ' .db-nums dd', d => d.map(x => x.textContent).join('|'));
  // NoSQL
  let before = await nums('#nq-mach');
  await setRange('#nq-mach input[type=range]', 40000);
  ok(await nums('#nq-mach') !== before, 'NoSQL: the traffic slider changes the numbers');
  ok(!(await page.$('#nq-mach .db-chal.done')), 'NoSQL: the challenge is not met by traffic alone');
  await page.click('#nq-mach [data-db="kill"]');
  ok((await page.textContent('#nq-mach .db-nums')).includes('2 of 3'), 'NoSQL: switching off Node 1 leaves 2 of 3 nodes up');
  ok(!(await page.$('#nq-mach .db-chal.done')) && (await goals('#nq-mach'))[2] === false, 'NoSQL: two nodes cannot carry 40k/s');
  await page.click('#nq-mach [data-db="add"]'); await page.click('#nq-mach [data-db="add"]');
  ok(await page.$('#nq-mach .db-chal.done') && (await goals('#nq-mach')).every(Boolean), 'NoSQL: five nodes with one down meet the challenge');
  // SQL
  await page.goto(B + '/#/sql'); await page.waitForSelector('#sq-mach .rig-svg');
  before = await nums('#sq-mach');
  await setRange('#sq-mach input[type=range]', 12000);
  ok(await nums('#sq-mach') !== before, 'SQL: the traffic slider changes the numbers');
  ok(!(await page.$('#sq-mach .db-chal.done')), 'SQL: one PostgreSQL cannot take 12k/s');
  await page.click('#sq-mach [data-db="cache"]');
  ok(!!(await page.$('#sq-mach .db-chal.done')), 'SQL: a Redis cache meets the challenge');
  ok(!!(await page.$('#sq-mach .rig-n[data-id="cache"]')), 'SQL: the cache appears in the machine');
  await page.click('#sq-mach [data-db="cache"]');
  for (let i = 0; i < 3; i++) await page.click('#sq-mach [data-db="rep"]');
  ok(!!(await page.$('#sq-mach .db-chal.done')) && (await page.textContent('#sq-mach')).includes('3 replicas'), 'SQL: three read replicas meet it too');

  // 3
  await page.goto(B + '/#/nosql'); await page.waitForSelector('#nosql .db-tiles');
  await page.waitForFunction(() => { const t = document.querySelectorAll('#nosql [data-thumb]'); return t.length && [...t].every(x => x.querySelector('.db-thumb-in')); }, null, { timeout: 15000 }).catch(() => {});
  const th = await page.$$eval('#nosql [data-thumb]', t => t.map(x => !!x.querySelector('.db-thumb-in .nq-sc, .db-thumb-in > *')));
  ok(th.length === counts.nosql && th.every(Boolean), `every NoSQL lesson tile shows its own simulation (${th.filter(Boolean).length} of ${th.length})`);

  // 4
  const fx = async (pg) => {
    await pg.goto(B + '/#/sql/learn/where');
    await pg.waitForSelector('#sq-player .lr-steps[data-n]', { timeout: 60000 });
    await pg.waitForTimeout(400);
    await pg.evaluate(() => { const b = document.querySelector('#sq-player [data-s=play]'); if (b && /Pause/.test(b.textContent)) b.click(); });
    await pg.evaluate(() => { window.__fx = { streak: 0, pass: 0, stop: 0 }; new MutationObserver(m => m.forEach(r => { r.addedNodes.forEach(n => { if (n.classList && n.classList.contains('db-streak')) window.__fx.streak++; }); if (r.type === 'attributes' && r.target.classList.contains('db-pass')) window.__fx.pass++; if (r.type === 'attributes' && r.target.classList.contains('db-stop')) window.__fx.stop++; })).observe(document.querySelector('#sq-player'), { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }); });
    for (let i = 0; i < 6; i++) { await pg.click('#sq-player [data-s=next]'); await pg.waitForTimeout(250); }
    return pg.evaluate(() => window.__fx);
  };
  const f = await fx(page);
  ok(f.streak > 0 && f.pass > 0, `WHERE on real PostgreSQL: passing rows fly with a streak through a green gate (${f.streak} streaks, ${f.pass} green)`);
  ok(f.stop > 0, 'WHERE: a failing row lights the gate red');
  const calm = await open({ reducedMotion: 'reduce' });
  const g = await fx(calm.page);
  ok(g.streak === 0 && g.pass === 0 && g.stop === 0, 'under reduced motion nothing flies');
  ok(!calm.errors.length, 'no page errors under reduced motion' + (calm.errors.length ? ': ' + calm.errors.join(' | ') : ''));
  await calm.ctx.close();

  // 5
  const phone = await open({ viewport: { width: 390, height: 844 } });
  for (const [h, el] of [['#/databases', '#hub'], ['#/sql', '#sql'], ['#/nosql', '#nosql']]) {
    await phone.page.goto(B + '/' + h); await phone.page.waitForSelector(el + ' .db-mach .rig-svg');
    await phone.page.waitForTimeout(300);
    const w = await phone.page.evaluate(() => document.documentElement.scrollWidth);
    ok(w <= 390, `phone: ${h} does not scroll sideways (${w}px)`);
  }
  ok(!phone.errors.length, 'no page errors on a phone' + (phone.errors.length ? ': ' + phone.errors.join(' | ') : ''));
  await phone.ctx.close();

  ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await ctx.close(); await browser.close(); server.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nall Databases look checks passed');
  process.exit(fails ? 1 : 0);
})();
