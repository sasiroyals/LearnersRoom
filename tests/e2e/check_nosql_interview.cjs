// NoSQL interview questions (src/js/42c-nosql-interview.js, content/nosql/interview). Checks:
//   1. 100+ questions; every example runs on the Playground's starting data, and if it ends in an error, the
//      question's answer names that error (so an example never fails by accident),
//   2. the Interview prep tab lists every question grouped by area, the level filter works, a question opens at its
//      own address, the strong answer appears only on request, ticks and ratings are kept, every See link opens a
//      real lesson or problem, and Run it opens the Playground on the right console with the commands,
//   3. the Interview section has a NoSQL topic with the same questions and the same progress, and a lesson lists
//      its questions under "In interviews"; nothing overflows sideways on a phone.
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

const { loadAll } = require('./lib/site.cjs');
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const B = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto(B + '/#/nosql'); await page.waitForSelector('#nosql [data-tab]');

  // 1. content and examples
  const Q = await page.evaluate(() => window.LR_NOSQL_INTERVIEW.questions.map(q => ({ id: q.id, level: q.level, area: q.area, see: q.see, code: !!q.code, engine: q.engine, answer: q.answer })));
  ok(Q.length >= 100, `${Q.length} interview questions`);
  for (const q of Q.filter(q => q.code)) {
    const outs = await page.evaluate(id => window.LR_NOSQL_INTERVIEW.run(id), q.id);
    const bad = outs.find(o => o.err);
    const name = bad ? (bad.reply.match(/^(\w+)/) || [])[1] : '';
    ok(!bad || (name && q.answer.includes(name)), `${q.id}: the ${q.engine} example runs${bad ? ' and ends in ' + name + ', which the answer explains' : ''}`);
  }

  // 2. the NoSQL page's Interview prep tab
  await page.click('#nosql [data-tab="interview"]'); await page.waitForSelector('.sqi-q');
  ok(/#\/nosql\/interview$/.test(page.url()), 'the address is #/nosql/interview');
  ok(await page.locator('.sqi-q').count() === Q.length, 'every question is listed');
  const areas = [...new Set(Q.map(q => q.area))];
  ok((await page.locator('.sqi-g h2').count()) === areas.length, `grouped into ${areas.length} areas`);
  await page.click('[data-nqilv="Senior"]');
  ok(await page.locator('.sqi-q').count() === Q.filter(q => q.level === 'Senior').length, 'the Senior filter shows only senior questions');
  await page.click('[data-nqilv="all"]');

  const id = 'nqi-rd-ttl';
  await page.click(`[data-nqiopen="${id}"]`); await page.waitForSelector(`[data-nqians="${id}"]`);
  ok(page.url().endsWith('#/nosql/interview/' + id), 'an open question has its own address');
  ok(!(await page.locator(`#nqi-${id} .sqi-a`).count()), 'the strong answer is hidden until asked for');
  await page.fill(`[data-nqians="${id}"]`, 'EX sets a TTL; plain SET clears it.');
  await page.click(`[data-nqishow="${id}"]`); await page.waitForSelector(`#nqi-${id} .sqi-a`);
  await page.click(`[data-nqitick="${id}"][value="0"]`); await page.click(`[data-nqirate="${id}"][data-r="part"]`);
  await loadAll(page);   // the split build loads each track on first use; the checks below call several tracks' code
  const st = await page.evaluate(i => ({ r: window.LR_IQ.rate(i), a: window.LR_IQ.answer(i) }), id);
  ok(st.r && st.r.r === 'part' && (st.a.ticks || []).join() === '0' && /plain SET/.test(st.a.t || ''), 'answer, ticks and rating are kept');
  const q = Q.find(x => x.id === id);
  ok(await page.locator(`#nqi-${id} [data-nqilearn], #nqi-${id} [data-nqiprob]`).count() === q.see.length, 'every See link is shown');
  await page.click(`#nqi-${id} [data-nqiprob]`); await page.waitForTimeout(300);
  ok(/#\/nosql\/practice\/nq-/.test(page.url()) && await page.locator('#nqp-ed').count() === 1, 'a problem link opens the problem');
  await page.goto(B + '/#/nosql/interview/' + id); await page.waitForSelector(`#nqi-${id} .sqi-a`);
  await page.click(`#nqi-${id} [data-nqilearn]`); await page.waitForTimeout(300);
  ok(/#\/nosql\/redis-expire/.test(page.url()), 'a lesson link opens the lesson');
  await page.goto(B + '/#/nosql/redis-expire/test'); await page.waitForSelector('#nq-guide');
  ok(await page.locator('.nq-ivl [data-iq]').count() > 0, 'the lesson lists its interview questions on its Quiz tab');
  await page.click('.nq-ivl [data-iq]'); await page.waitForTimeout(300);
  ok(/#\/nosql\/interview\/nqi-/.test(page.url()), "a lesson's question opens on the Interview prep tab");
  await page.goto(B + '/#/nosql/interview/' + id); await page.waitForSelector(`[data-nqitry="${id}"]`);
  await page.click(`[data-nqitry="${id}"]`); await page.waitForSelector('#np-ed');
  ok(/#\/nosql\/play/.test(page.url()) && /SET otp:ana 4821 EX 120/.test(await page.inputValue('#np-ed')), 'Run it opens the Redis console with the commands');
  ok(await page.locator('[data-npe="redis"][aria-selected="true"]').count() === 1, 'the Redis console is selected');

  // 3. the Interview section's NoSQL topic
  await page.goto(B + '/#/interview/nosql'); await page.waitForSelector('.iq-row');
  ok(await page.locator('.iq-row').count() === Q.length, 'the Interview section lists the same questions under NoSQL');
  ok(await page.locator(`[data-iqq="${id}"] .iq-dot.part`).count() === 1, 'the rating made on the NoSQL page shows there');
  await page.goto(B + '/#/interview/nosql/nqi-mg-pipeline'); await page.waitForSelector('#iq-show');
  await page.click('#iq-show');
  ok(await page.locator('[data-see]').count() === Q.find(x => x.id === 'nqi-mg-pipeline').see.length, 'See links resolve in the Interview section');
  await page.click('#iq-run'); await page.waitForSelector('#np-ed');
  ok(/aggregate/.test(await page.inputValue('#np-ed')) && await page.locator('[data-npe="mongo"][aria-selected="true"]').count() === 1, 'Run it opens the MongoDB console');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(B + '/#/nosql/interview/nqi-mg-elemmatch'); await page.waitForSelector('.sqi-q.open');
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  ok(over <= 1, `no sideways overflow on a phone (${over}px)`);
  ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close(); server.close();
  console.log(fails ? `${fails} check(s) failed` : 'all NoSQL interview checks passed');
  process.exit(fails ? 1 : 0);
})();
