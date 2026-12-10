// NoSQL practice problems (src/js/42b-nosql-practice.js, #/nosql/practice, content/nosql/problems). Checks:
//   1. there are 60 problems (15 easy, 25 medium, 20 hard) and every solution passes the judge, on the shop data and
//      on the changed copy, within its limits,
//   2. every listed wrong answer (a common mistake) fails, and at least 85% of the problems give a different answer
//      on the changed copy, so copying values seen on screen can't pass,
//   3. the Practice tab lists the problems with level and engine filters, a problem opens at its own address,
//      Run shows the output and the stored data, Submit says Solved for the solution and Not yet for a wrong answer,
//      progress shows in the list, and nothing overflows sideways on a phone.
// NQP_ONLY=<text> checks only problems whose id contains the text (steps 1–2).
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

  const only = process.env.NQP_ONLY || '';
  const res = await page.evaluate(only => {
    const X = window.LR_NOSQL_PRACTICE, out = [];
    const last = r => { const x = [...r.outs].reverse().find(q => q.stats && q.stats.read && !q.err); return x ? JSON.stringify(x.val) : ''; };
    for (const p of X.problems) {
      if (only && !p.id.includes(only)) continue;
      const g = X.judge(p, p.solution), w = X.judge(p, p.wrong);
      const v = X.run(p, p.solution, false), t = X.run(p, p.solution, true);
      const changed = p.judge === 'state' ? JSON.stringify(X.dump(p.engine, v.db)) !== JSON.stringify(X.dump(p.engine, t.db)) : last(v) !== last(t);
      out.push({ id: p.id, level: p.level, ok: g.ok, why: g.why, wrongOk: w.ok, changed });
    }
    return out;
  }, only);
  if (!only) {
    const lv = l => res.filter(r => r.level === l).length;
    ok(res.length === 60 && lv('easy') === 15 && lv('medium') === 25 && lv('hard') === 20, `60 problems: ${lv('easy')} easy, ${lv('medium')} medium, ${lv('hard')} hard`);
  }
  for (const r of res) {
    ok(r.ok, `${r.id}: the solution passes${r.ok ? '' : ' (' + r.why + ')'}`);
    ok(!r.wrongOk, `${r.id}: the common mistake fails`);
  }
  const ch = res.filter(r => r.changed).length;
  ok(ch >= Math.ceil(res.length * 0.85), `${ch} of ${res.length} answers change on the changed copy (85% needed)`);

  if (!only) {
    await page.click('#nosql [data-tab="practice"]'); await page.waitForSelector('.nqp-item');
    ok(/#\/nosql\/practice/.test(page.url()), 'the address is #/nosql/practice');
    ok(await page.locator('.nqp-item').count() === 60, 'the list shows all 60 problems');
    await page.click('[data-f="lvl"][data-v="hard"]');
    ok(await page.locator('.nqp-item').count() === 20, 'the Hard filter shows 20');
    await page.click('[data-f="eng"][data-v="redis"]');
    ok(await page.locator('.nqp-item').count() === 5, 'Hard + Redis shows 5');
    await page.click('[data-f="lvl"][data-v="all"]'); await page.click('[data-f="eng"][data-v="all"]');

    const sol = await page.evaluate(() => window.LR_NOSQL_PRACTICE.problems.find(p => p.id === 'nq-e01-cheap-herbs'));
    await page.click('[data-nqp="nq-e01-cheap-herbs"]'); await page.waitForSelector('#nqp-ed');
    ok(/#\/nosql\/practice\/nq-e01-cheap-herbs/.test(page.url()), 'a problem opens at its own address');
    await page.fill('#nqp-ed', sol.wrong); await page.click('#nqp-run'); await page.waitForTimeout(300);
    ok(/Basil|Mint/.test(await page.locator('#nqp-out').innerText()), 'Run shows the documents returned');
    ok(await page.locator('#nqp-state .mg-doc, #nqp-state [data-k]').count() > 0, 'the stored data is drawn beside the output');
    await page.click('#nqp-sub'); await page.waitForTimeout(300);
    ok(/Not yet/.test(await page.locator('#nqp-verdict').innerText()), 'a wrong answer gets "Not yet"');
    await page.fill('#nqp-ed', sol.solution); await page.click('#nqp-sub'); await page.waitForTimeout(400);
    ok(/Solved/.test(await page.locator('#nqp-verdict').innerText()), 'the solution gets "Solved"');
    await page.goto(B + '/#/nosql/practice'); await page.waitForSelector('.nqp-item');
    ok(await page.locator('.nqp-item.done[data-nqp="nq-e01-cheap-herbs"]').count() === 1, 'the solved problem is ticked in the list');

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(B + '/#/nosql/practice/nq-h01-revenue-by-name'); await page.waitForSelector('#nqp-ed');
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    ok(over <= 1, `no sideways overflow on a phone (${over}px)`);
  }
  ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close(); server.close();
  console.log(fails ? `${fails} check(s) failed` : 'all NoSQL practice checks passed');
  process.exit(fails ? 1 : 0);
})();
