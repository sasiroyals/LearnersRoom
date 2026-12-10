// The NoSQL Playground (src/js/42a-nosql-play.js, #/nosql/play). Checks:
//   1. the Playground tab appears and opens three consoles (MongoDB, Redis, DynamoDB), each labelled with the model
//      it runs on, never as a real server,
//   2. every example runs through the Run button, and the answers are the models' real ones: an index changes the
//      plan from COLLSCAN to IXSCAN, a pipeline groups orders per customer, a Redis key expires after "sleep",
//      a DynamoDB scan reads all 12 items while the index query reads 2, a conditional put refuses a duplicate,
//   3. a write shows on the right at once (the new document, key or item is drawn), Reset puts the starting data
//      back, a syntax error is reported and stops the script,
//   4. Ctrl+Enter runs, what was typed is kept after a reload, and nothing overflows sideways on a phone.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(ROOT, p === '/' ? 'index.html' : p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': require('./lib/site.cjs').TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
let fails = 0;
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails++; };

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const B = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto(B + '/#/nosql'); await page.waitForSelector('#nosql [data-tab]');
  ok(await page.locator('#nosql [data-tab="play"]').count() === 1, 'the Playground tab is shown');
  await page.click('#nosql [data-tab="play"]'); await page.waitForSelector('#np-ed');
  ok(/#\/nosql\/play/.test(page.url()), 'the address is #/nosql/play');
  const tabs = await page.locator('[data-npe]').allInnerTexts();
  ok(tabs.join(',') === 'MongoDB,Redis,DynamoDB', 'three consoles: ' + tabs.join(', '));

  const out = () => page.locator('#np-out').innerText();
  const run = async (text) => { await page.fill('#np-ed', text); await page.click('#np-run'); await page.waitForTimeout(80); return out(); };
  const example = async (i) => { await page.click(`[data-npx="${i}"]`); await page.click('#np-run'); await page.waitForTimeout(80); return out(); };
  const labels = { mongo: 'Document engine', redis: 'Redis model', ddb: 'DynamoDB model' };
  for (const e of ['mongo', 'redis', 'ddb']) {
    await page.click(`[data-npe="${e}"]`); await page.waitForSelector('#np-ed');
    const lab = await page.locator('.np-help .nq-model').innerText();
    ok(lab.startsWith(labels[e]), `${e}: labelled "${labels[e]}"`);
    const n = await page.locator('[data-npx]').count(); let bad = [];
    for (let i = 0; i < n; i++) { const t = await example(i); const errs = await page.locator('.np-res.bad').count(); if (errs && !(e === 'ddb' && i === 3)) bad.push(i + ': ' + t.slice(0, 200)); }
    ok(!bad.length && n >= 5, `${e}: all ${n} examples run without an error` + (bad.length ? ' — ' + bad.join(' | ') : ''));
  }

  const reset = async () => { await page.click('#np-reset'); await page.waitForTimeout(900); };
  // MongoDB answers, from the starting data
  await page.click('[data-npe="mongo"]'); await reset();
  let t = await example(2);
  ok(/stage: 'COLLSCAN'[\s\S]*'cat_1_price_1'[\s\S]*stage: 'IXSCAN', indexName: 'cat_1_price_1'/.test(t) && /totalDocsExamined: 8/.test(t) && /totalKeysExamined: 4, totalDocsExamined: 3/.test(t), 'mongo: an index turns COLLSCAN (8 docs) into IXSCAN (4 keys, 3 docs)');
  t = await example(3);
  ok(/\{ _id: 'sam', orders: 2, spent: 109 \}\n\{ _id: 'ana', orders: 2, spent: 100 \}/.test(t), 'mongo: $group sums spend per customer, biggest first');
  t = await run('db.products.insertOne({ _id: 42, name: "Sage", cat: "herb", price: 5 })');
  ok(/insertedId: 42/.test(t) && await page.locator('#np-state .mg-chip.fresh').filter({ hasText: 'Sage' }).count() === 1, 'mongo: an inserted document appears on the right, marked as written');
  t = await run('db.products.insertOne({ _id: 42, name: "Again" })');
  ok(/MongoServerError: E11000 duplicate key error/.test(t), 'mongo: a duplicate _id is refused like MongoDB refuses it');
  t = await run('db.products.find({ price: { $lt: 5 }).limit(2)\ndb.products.countDocuments()');
  ok(/SyntaxError/.test(t) && !/countDocuments\(\)\n/.test(t.split('SyntaxError')[1] || ''), 'mongo: a syntax error is reported and the script stops there');
  await reset();
  ok(await page.locator('#np-state .mg-chip:not(.db-ghost *)').filter({ hasText: 'Sage' }).count() === 0, 'mongo: Reset puts the starting data back');
  t = await run('db.orders.find({ status: "paid" }).count()');
  ok(t.includes('\n3\n') || /\n3$/m.test(t), 'mongo: .count() after find gives 3 paid orders');

  // Redis answers
  await page.click('[data-npe="redis"]'); await reset();
  t = await example(2);
  ok(/TTL otp:ana\n\(integer\) 30/.test(t) && /GET otp:ana\n\(nil\)/.test(t), 'redis: a key with EX 30 is gone after sleep 31');
  t = await example(1);
  ok(/1\) "cy"\n2\) "410"\n3\) "sam"\n4\) "350"/.test(t), 'redis: ZINCRBY reorders the leaderboard');
  t = await run('SET greeting hello\nLPUSH greeting x');
  ok(/WRONGTYPE/.test(t) && await page.locator('#np-state .rd-key').filter({ hasText: 'greeting' }).count() === 1, 'redis: a wrong-type command is refused, and the new key is drawn');

  // DynamoDB answers
  await page.click('[data-npe="ddb"]'); await reset();
  t = await example(2);
  ok(/Count: 2,\n  ScannedCount: 12/.test(t) && /Count: 2,\n  ScannedCount: 2/.test(t), 'ddb: the scan reads 12 items for 2, the index query reads 2');
  t = await example(3);
  ok(/ConditionalCheckFailedException/.test(t) && /WriteCapacityUnits: 1/.test(t), 'ddb: the second conditional put is refused, the first costs 1 write unit');
  t = await run('get({ Key: { customer: "ana", placed: "2025-04-01#o120" }, ConsistentRead: true })');
  ok(/total: 22/.test(t) && /ReadCapacityUnits: 1/.test(t), 'ddb: the item written earlier is read back, a strong read costs 1 unit');
  t = await run('query({ KeyConditionExpression: "total > :x", ExpressionAttributeValues: { ":x": 5 } })');
  ok(/ValidationException/.test(t), 'ddb: a key condition on a non-key attribute is refused');

  // keyboard, persistence
  await page.fill('#np-ed', 'describe()'); await page.focus('#np-ed'); await page.keyboard.press('Control+Enter'); await page.waitForTimeout(80);
  ok(/KeySchema/.test(await out()), 'Ctrl+Enter runs the editor');
  await page.reload(); await page.waitForSelector('#np-ed'); await page.click('[data-npe="ddb"]');
  ok((await page.inputValue('#np-ed')) === 'describe()', 'what was typed is kept after a reload');

  // phone
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  await phone.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
  const pp = await phone.newPage(); pp.on('pageerror', e => errors.push(String(e)));
  await pp.goto(B + '/#/nosql/play'); await pp.waitForSelector('#np-ed');
  for (const e of ['mongo', 'redis', 'ddb']) { await pp.click(`[data-npe="${e}"]`); await pp.click('#np-run'); await pp.waitForTimeout(150);
    const w = await pp.evaluate(() => document.documentElement.scrollWidth); ok(w <= 391, `phone, ${e}: nothing overflows sideways (${w}px)`); }
  ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close(); server.close();
  console.log(fails ? `${fails} NoSQL Playground check(s) FAILED` : 'all NoSQL Playground checks pass');
  process.exit(fails ? 1 : 0);
})();
