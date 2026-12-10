// SQL practice problems (src/js/49-sql-practice.js) on the real PostgreSQL engine, in Chromium. Checks:
//   1. every problem's reference solution passes its own judge, on the data and on the dataset's changed copy,
//      and returns at least one row there; a blank-ish wrong answer (SELECT 1) fails,
//   2. the changed copy really changes the answer for most problems (so copied numbers can't pass),
//   3. the practice page: the list opens, a problem opens, a hint appears, Run shows a result, a wrong answer is
//      told what's missing, the right answer is marked Correct and Solved, and the solution is then shown.
// SQLP_ONLY=<id,id> limits step 1 to some problems.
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

const { loadAll } = require('./lib/site.cjs');
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const B = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, reducedMotion: 'reduce' });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto(B + '/#/sql/practice');
  await page.waitForSelector('#sql [data-sqp]');

  // 1, 2
  const only = (process.env.SQLP_ONLY || '').split(',').filter(Boolean);
  const res = await page.evaluate(async (only) => {
    const out = [];
    const ids = [...document.querySelectorAll('#sql [data-sqp]')].map(b => b.dataset.sqp);
    for (const id of ids) {
      if (only.length && !only.includes(id)) continue;
      const j = await window.LR_SQL_PRACTICE.judge(id, window.LR_SQL_PRACTICE.solutionOf(id));
      const w = await window.LR_SQL_PRACTICE.judge(id, 'SELECT 1');
      const d = await window.LR_SQL_PRACTICE.differs(id);
      out.push({ id, j, w, d });
    }
    return out;
  }, only);
  let same = [];
  for (const r of res) {
    ok(r.j.ok && (r.j.runs || []).every(x => x.rows > 0), `${r.id}: the reference solution passes on both copies (${(r.j.runs || []).map(x => x.rows + ' rows').join(', ')})${r.j.ok ? '' : ' — ' + (r.j.why || (r.j.runs || []).map(x => x.why).join(' '))}`);
    ok(!r.w.ok, `${r.id}: a wrong answer (SELECT 1) is rejected`);
    if (!r.d) same.push(r.id);
  }
  const share = res.length ? same.length / res.length : 0;
  ok(share <= 0.15, `the changed copy changes the answer for ${res.length - same.length} of ${res.length} problems${same.length ? ' (same answer: ' + same.join(', ') + ')' : ''}`);

  // 3
  await page.goto(B + '/#/sql/practice');
  await page.waitForSelector('#sql [data-sqp]');
  const first = await page.$eval('#sql [data-sqp]', b => b.dataset.sqp);
  await page.click(`#sql [data-sqp="${first}"]`);
  await page.waitForSelector('#sqp-ed');
  ok(page.url().endsWith('/practice/' + first), 'opening a problem puts its id in the address');
  await page.click('[data-sqhint]');
  await page.waitForSelector('.sqp-hint');
  ok(await page.$$eval('.sqp-hint', h => h.length) === 1, 'Show a hint reveals one hint');
  await page.fill('#sqp-ed', 'SELECT * FROM customers LIMIT 3;');
  await page.click('#sqp-run');
  await page.waitForSelector('#sqp-out table');
  ok(/3 rows/.test(await page.textContent('#sqp-out')), 'Run shows the result of the learner\'s SQL');
  await page.fill('#sqp-ed', 'SELECT full_name, email FROM customers WHERE city = \'Oslo\';');
  await page.click('#sqp-sub');
  await page.waitForSelector('.sqp-v.bad');
  ok(/missing|shouldn't/.test(await page.textContent('.sqp-v.bad')), 'a wrong answer is told which rows are missing or extra');
  const sol = await page.evaluate(id => window.LR_SQL_PRACTICE.solutionOf(id), first);
  await page.fill('#sqp-ed', sol);
  await page.click('#sqp-sub');
  await page.waitForSelector('.sqp-v.ok');
  ok(/Solved/.test(await page.textContent('.sqp-meta')), 'the right answer is marked Correct and Solved');
  ok(await page.$('.sqp-code') !== null, 'the reference solution is shown once solved');
  await page.click('[data-sqback]');
  await page.waitForSelector('.sqp-item.done');
  ok(true, 'the list marks the problem solved');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click(`#sql [data-sqp="${first}"]`);
  await page.waitForSelector('#sqp-ed');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'a problem has no sideways scroll on a phone');
  // 4. Interview tab: every example SQL runs on its dataset; reveal, tick, rate and the Playground button work
  await page.setViewportSize({ width: 1440, height: 950 });
  await page.goto(B + '/#/sql/interview');
  await page.waitForSelector('.sqi-q');
  const nq = await page.$$eval('.sqi-q', q => q.length);
  ok(nq >= 100, `the Interview tab lists ${nq} questions`);
  const runs = await page.evaluate(async () => { const out = []; for (const id of window.LR_SQL_INTERVIEW.ids()) out.push({ id, r: await window.LR_SQL_INTERVIEW.run(id) }); return out; });
  for (const x of runs) ok(!x.r.err && x.r.rows > 0, `interview ${x.id}: its example SQL runs (${x.r.err || x.r.rows + ' rows'})`);
  await page.click('[data-sqilv="Senior"]');
  ok(await page.$$eval('.sqi-q .sqp-lv', l => l.every(x => x.textContent === 'Senior')), 'the level filter shows only that level');
  await page.click('[data-sqilv="all"]');
  const qid = runs.length ? runs[0].id : await page.$eval('[data-sqiopen]', b => b.dataset.sqiopen);
  await page.click(`[data-sqiopen="${qid}"]`);
  await page.fill(`[data-sqians="${qid}"]`, 'my answer');
  await page.click(`[data-sqishow="${qid}"]`);
  await page.waitForSelector(`#sqi-${qid} .sqi-a`);
  ok(await page.inputValue(`[data-sqians="${qid}"]`) === 'my answer', 'the learner\'s answer stays after revealing the strong one');
  await page.click(`[data-sqitick="${qid}"]`);
  await page.click(`[data-sqirate="${qid}"][data-r="good"]`);
  const saved = await page.evaluate(id => [JSON.parse(localStorage.getItem('lr.iq.rate') || '{}')[id], JSON.parse(localStorage.getItem('lr.iq.ans') || '{}')[id]], qid);
  ok(saved[0] && saved[0].r === 'good' && saved[1] && saved[1].ticks.length === 1 && saved[1].shown && saved[1].t === 'my answer', 'answer, ticks and rating are saved in the shared interview progress');
  await page.reload(); await page.waitForSelector('.sqi-q');
  ok(/I had it/.test(await page.textContent(`#sqi-${qid} .sqi-h`)), 'the rating shows on the question after a reload');
  if (runs.length) {
    await page.click(`[data-sqiopen="${qid}"]`);
    await page.click(`[data-sqitry="${qid}"]`);
    await page.waitForSelector('#sp-ed');
    ok(page.url().includes('/sql/play'), 'Run it in the Playground opens the Playground with that SQL');
  }
  await page.goto(B + '/#/sql/interview'); await page.reload(); await page.waitForSelector('.sqi-q');
  await page.click('[data-sqiopen="sqi-acid"]');
  await page.click('[data-sqishow="sqi-acid"]');
  await page.click('.sqi-see [data-sqlearn], .sqi-see [data-sqp]');
  await page.waitForFunction(() => /\/sql\/(learn|practice)\//.test(location.hash));
  ok(true, 'a see-also link opens its lesson or problem');
  // 5. the same questions are the SQL topic of the Interview section, with the same progress
  await page.goto(B + '/#/interview/sql'); await page.reload();
  await page.waitForSelector('.iq-row');
  ok(await page.$$eval('.iq-row', r => r.length) === nq, `the Interview section's SQL topic lists all ${nq} questions`);
  ok(await page.$('[data-iqv="mock"]') === null, 'the SQL topic has no mock-interview switch (no SQL mock round exists)');
  ok(await page.$eval(`[data-iqq="${qid}"] .iq-dot`, d => d.classList.contains('good')), 'a rating given on the SQL page shows in the Interview section');
  await page.click(`[data-iqq="${qid}"]`);
  await page.waitForSelector('#iq-text');
  ok(page.url().endsWith('/interview/sql/' + qid), 'an SQL question opens at its own address');
  ok(await page.inputValue('#iq-text') === 'my answer', 'the answer written on the SQL page is there');
  if (runs.length) {
    await page.click('#iq-run');
    await page.waitForSelector('#sp-ed');
    ok(page.url().includes('/sql/play'), 'Run it in the SQL Playground opens the Playground');
    await page.goBack(); await page.waitForSelector('#iq-text');
  }
  if (await page.$('#iq-show')) await page.click('#iq-show');
  await page.waitForSelector('.iq-see .cx-ref');
  await page.click('.iq-see .cx-ref');
  await page.waitForFunction(() => /\/sql\/(learn|practice)\//.test(location.hash));
  ok(true, 'a see-also link in the Interview section opens the SQL lesson or problem');
  await page.goto(B + '/#/interview/sql/mock'); await page.reload(); await page.waitForSelector('.iq-row');
  ok(true, '#/interview/sql/mock falls back to the question list');

  await loadAll(page);   // the split build loads each track on first use; the checks below call several tracks' code
  // 6. Tony indexes the SQL lessons and problems, and an SQL question about them finds them
  const tk = await page.evaluate(() => {
    const K = window.LR_TONY_KB, docs = K.ready().docs;
    const n = { lesson: docs.filter(d => d.kind === 'track' && /^sql:(?!p:)/.test(d.id)).length, prob: docs.filter(d => d.kind === 'track' && /^sql:p:/.test(d.id)).length, iq: docs.filter(d => d.kind === 'iq' && /^sqi-/.test(d.id)).length };
    const top = q => K.search(q, { k: 3 }).map(r => r.doc.kind + '/' + r.doc.id);
    return { n, mvcc: top('how does MVCC use xmin and xmax row versions'), dl: top('how do I avoid a deadlock between two transactions'), hash: top('when does postgres pick a hash join') };
  });
  ok(tk.n.lesson >= 78 * 2 && tk.n.prob === 200 && tk.n.iq === nq, `Tony indexes the SQL lessons (${tk.n.lesson} passages), problems (${tk.n.prob}) and interview questions (${tk.n.iq})`);
  ok(tk.mvcc.some(r => /sql:mvcc|sqi-mvcc/.test(r)), 'Tony finds the MVCC lesson for an MVCC question: ' + tk.mvcc.join(', '));
  ok(tk.dl.some(r => /sql:deadlocks|sqi-deadlock/.test(r)), 'Tony finds deadlock material: ' + tk.dl.join(', '));
  ok(tk.hash.some(r => /sql:hash-join|sqi-join-algorithms/.test(r)), 'Tony finds the hash join lesson: ' + tk.hash.join(', '));
  await page.evaluate(() => window.LR_TONY_KB.open('track/sql:deadlocks:idea').go());
  await page.waitForFunction(() => /\/sql\/learn\/deadlocks/.test(location.hash));
  ok(true, 'a Tony source for an SQL lesson opens that lesson');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(B + '/#/sql/interview'); await page.reload(); await page.waitForSelector('.sqi-q');
  await page.click('[data-sqiopen="sqi-sharding"]'); await page.click('[data-sqishow="sqi-sharding"]');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'the Interview tab has no sideways scroll on a phone');
  ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));

  await browser.close(); server.close();
  console.log(fails ? `${fails} check(s) failed` : 'all SQL practice checks passed');
  process.exit(fails ? 1 : 0);
})();
