// Checks Important 150 in a real browser, with the real Python judge (Pyodide in a Web Worker):
//   1. every one of the 150 Python reference solutions passes every test when judged in the page,
//   2. the empty starter and a wrong answer fail, a syntax error points at its line, and an endless loop is
//      stopped by the time limit (and the judge still works afterwards),
//   3. the list filters by topic, level and search; solving a problem marks it solved,
//   4. the hints reveal one step at a time and Understand Optimal stays locked until asked for,
//   5. the Java tab says plainly that Java is not run while the Java runner is off,
//   6. an interview test locks hints, runs against the clock and ends with a report,
//   7. the phone layout does not scroll sideways, and nothing throws,
//   8. every reference solution is recorded and drawn; Visualize My Code traces only the learner's code, and
//      Understand Optimal runs ours (own input, counted work, the brute force only as a closed section),
//   9. the four modes have their own addresses, a failing test gets debugging help and "where it went wrong",
//      a slow but correct answer is counted against ours, and the Stop button ends a run at once.
// Pyodide comes from the CDN, or from PYODIDE_DIR (an unpacked `npm pack pyodide@0.29.5`) when the CDN is blocked.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const PYO = process.env.PYODIDE_DIR;
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.zip': 'application/zip' };

(async () => {
  const browser = await chromium.launch();
  const bad = [], errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await require('./lib/site.cjs').routeSite(ctx, 'https://lr.test');
  await ctx.route('https://fonts.googleapis.com/**', r => r.abort());
  await ctx.route('https://fonts.gstatic.com/**', r => r.abort());
  if (PYO) await ctx.route('https://cdn.jsdelivr.net/npm/pyodide@0.29.5/**', r => {
    const f = path.join(PYO, new URL(r.request().url()).pathname.split('/').pop());
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream', headers: { 'access-control-allow-origin': '*' } });
  });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('https://lr.test/#/dsa/150');
  await page.waitForSelector('.ix-rows');

  // 3. the list
  const rows = await page.locator('.ix-rows li').count();
  if (rows !== 150) bad.push(`list shows ${rows} problems, not 150`);
  await page.click('[data-top="graphs"]');
  if (await page.locator('.ix-rows li').count() !== 9) bad.push('topic filter: graphs should show 9');
  const order = await page.evaluate(() => { const r = { Easy: 0, Medium: 1, Hard: 2 }; return [...document.querySelectorAll('.ix-rows li .ix-lv')].map(x => r[x.textContent]); });
  if (order.join('') !== [...order].sort().join('')) bad.push('inside a group, problems should run from Easy to Hard');
  await page.click('[data-lev="Hard"]');
  const hard = await page.evaluate(() => window.LR_I150.problems.filter(p => p.topic === 'graphs' && p.level === 'Hard').length);
  if (await page.locator('.ix-rows li').count() !== hard) bad.push('level filter is wrong');
  await page.click('[data-lev="all"]'); await page.click('[data-top="all"]');
  await page.fill('#ix-q', 'balloon');
  if (await page.locator('.ix-rows li').count() < 1) bad.push('search found nothing for "balloon"');
  await page.fill('#ix-q', '');

  // 0. Phase 2B: a problem's text, tests and help arrive in its own bundle (build.py heavy_split, i150-p-<n>) when
  //    the problem opens; opening one fetches only that one
  {
    await page.evaluate(() => window.LR_I150.open('where-it-goes'));
    await page.waitForSelector('.ix-doc', { timeout: 15000 }).catch(() => bad.push('a problem did not open with its own bundle'));
    const got = await page.evaluate(() => [...lrLoaded].filter(b => /^i150-p/.test(b)));
    const want = await page.evaluate(() => window.LR_I150.problems.find(p => p.id === 'where-it-goes')._b);
    if (got.length !== 1 || got[0] !== want) bad.push(`opening one problem loaded ${got.join(' ') || 'no problem bundle'}, not just ${want}`);
    await page.evaluate(() => { location.hash = '#/dsa/150'; });
    await page.waitForSelector('.ix-rows');
  }
  // every problem's text, for the checks that read all 150 (the umbrella brings every problem's bundle)
  await page.evaluate(() => lrNeed('i150-p'));

  // 1. every reference solution, judged in the browser
  const t0 = Date.now();
  const all = await page.evaluate(async () => {
    const out = [];
    for (const p of window.LR_I150.problems) {
      const r = await window.LR_I150.judge(p, p.py, p.tests);
      const ok = !r.load && r.limit == null && r.results.length === p.tests.length && r.results.every(x => x.ok);
      if (!ok) out.push(`${p.id}: ${r.load || (r.limit != null ? 'time limit' : JSON.stringify(r.results.find(x => !x.ok)))}`);
    }
    return out;
  });
  all.forEach(x => bad.push('reference solution fails in the browser: ' + x));
  const secs = ((Date.now() - t0) / 1000).toFixed(1);

  // 2. the editor and the results
  await page.evaluate(() => window.LR_I150.open('where-it-goes'));
  await page.waitForSelector('.ix-doc');
  if (!/\/dsa\/150\/where-it-goes$/.test(page.url())) bad.push('a new problem should open on its Problem mode: ' + page.url());
  if (!(await page.locator('.ix-lcard').count())) bad.push('the Problem mode should link the lessons to watch first');
  if (await page.locator('.ix-sol, .ih-two, .iw-canvas').count()) bad.push('the Problem mode must not show any solution or simulation');
  await page.click('#ix-go');
  await page.waitForSelector('#ix-code');
  if (!/\/where-it-goes\/solve$/.test(page.url())) bad.push('Solve should have its own address: ' + page.url());
  const centre = await page.locator('#ds-main').boundingBox(), guide = await page.locator('#ds-guide').boundingBox();
  if (!(guide.x + guide.width <= centre.x + 1)) bad.push('the statement should be left of the editor');
  await page.click('#ix-run');
  await page.waitForSelector('.ix-rh:not(:has(.ix-spin))');
  if (!/0 of 3 examples pass/.test(await page.locator('.ix-rh').innerText())) bad.push('the empty starter should fail the examples: ' + await page.locator('.ix-rh').innerText());
  const ref = await page.evaluate(() => window.LR_I150.problems.find(p => p.id === 'where-it-goes').py);
  await page.fill('#ix-code', ref.replace('lo = mid + 1', 'lo = mid'));
  await page.click('#ix-sub');
  await page.waitForSelector('.ix-rh:not(:has(.ix-spin))', { timeout: 30000 });
  const wrong = await page.locator('.ix-rh').innerText();
  if (!/stopped|pass/i.test(wrong) || /Accepted/.test(wrong)) bad.push('a wrong answer was accepted: ' + wrong);
  await page.fill('#ix-code', 'def where_it_goes(nums, target):\n    return (\n');
  await page.click('#ix-run');
  await page.waitForSelector('.ix-rh:not(:has(.ix-spin))', { timeout: 30000 });
  if (!/did not load/.test(await page.locator('.ix-rh').innerText())) bad.push('a syntax error should say the code did not load');
  await page.fill('#ix-code', 'def where_it_goes(nums, target):\n    while True:\n        pass\n');
  const tl = Date.now();
  await page.click('#ix-run');
  await page.waitForSelector('.ix-rh:not(:has(.ix-spin))', { timeout: 60000 });
  if (!/Stopped/.test(await page.locator('.ix-rh').innerText())) bad.push('an endless loop should be stopped by the time limit');
  if (Date.now() - tl > 30000) bad.push('the time limit took too long');
  await page.fill('#ix-code', ref);
  await page.click('#ix-sub');
  await page.waitForSelector('.ix-rh:not(:has(.ix-spin))', { timeout: 60000 });
  if (!/Accepted/.test(await page.locator('.ix-rh').innerText())) bad.push('the judge did not recover after the time limit: ' + await page.locator('.ix-rh').innerText());
  if (!(await page.evaluate(() => window.LR_I150.solved('where-it-goes')))) bad.push('solving did not record progress');

  // 4. hints one at a time, and the locked solution
  await page.evaluate(() => window.LR_I150.open('kth-biggest', 'optimal'));
  await page.waitForSelector('#ix-saw');
  await page.click('#ix-hint');
  await page.waitForSelector('#ix-more');
  await page.click('#ix-more'); await page.click('#ix-more');
  if (await page.locator('#ix-ladder .ix-ladder .on').count() !== 2) bad.push('two clicks should reveal two hints');
  await page.click('#ix-mt-optimal');
  await page.click('#ix-saw');
  await page.waitForSelector('.ix-steps');
  if (!/Intuition/.test(await page.locator('.ix-steps [aria-current="step"]').innerText())) bad.push('Understand Optimal should start with the intuition');
  await page.click('[data-o="code"]');
  await page.click('[data-sl="java"]');
  if (!/PriorityQueue/.test(await page.locator('.ix-sol').innerText())) bad.push('the Java solution is missing');

  // 5. Java is not run while the runner is off, and says so
  await page.click('#ix-mt-solve');
  await page.click('[data-lg="java"]');
  if (!/Java runner/.test(await page.locator('#ix-foot').innerText())) bad.push('the Java tab must say Java is not run yet');
  if (await page.locator('#ix-sub').count()) bad.push('Java must not offer Submit while the runner is off');
  if (!/class Solution/.test(await page.inputValue('#ix-code'))) bad.push('the Java starter is missing');
  await page.click('#ix-mt-mine');
  if (!/not switched on/.test(await page.locator('.ix-gate').innerText())) bad.push('Visualize My Code must say Java is not traced yet');
  await page.click('#ix-topy');
  await page.click('#ix-mt-solve');

  // a design problem through the page
  await page.evaluate(() => window.LR_I150.open('stack-with-min', 'solve'));
  await page.waitForSelector('#ix-code');
  const ms = await page.evaluate(() => window.LR_I150.problems.find(p => p.id === 'stack-with-min').py);
  await page.fill('#ix-code', ms);
  await page.click('#ix-sub');
  await page.waitForSelector('.ix-rh:not(:has(.ix-spin))', { timeout: 30000 });
  if (!/Accepted/.test(await page.locator('.ix-rh').innerText())) bad.push('the design problem was not accepted');

  // 6. an interview test
  await page.evaluate(() => { location.hash = '#/dsa/150'; });
  await page.waitForSelector('#ix-test'); await page.click('#ix-test');
  await page.click('[data-tn="2"]');
  await page.waitForSelector('#ix-clock');
  if (!/left/.test(await page.locator('#ix-clock').innerText())) bad.push('the test clock is not running');
  if (!(await page.locator('#ix-mt-optimal[disabled]').count())) bad.push('Understand Optimal must be locked during a test');
  if (!(await page.locator('#ix-mt-solve').count())) bad.push('the test should open on Solve');
  if (await page.locator('#ix-more').count()) bad.push('hints must be locked during a test');
  await page.click('#ix-finish');
  await page.waitForSelector('.ix-report');
  if (!/of 2 solved/.test(await page.locator('.ix-report h2').innerText())) bad.push('the test report is missing');
  await page.click('#ix-tback');

  // 8. "Watch it run": every reference solution recorded in the page and drawn step by step, then the panel itself
  const t1 = Date.now();
  const drawn = await page.evaluate(async () => {
    const out = [], W = window.LR_I150.watch; let steps = 0;
    const box = document.createElement('div'); document.body.appendChild(box);
    for (const p of window.LR_I150.problems) {
      const t = p.tests[0], i = t.lastIndexOf(' -> '), args = JSON.parse(t.slice(0, i)), want = JSON.parse(t.slice(i + 4));
      const R = await W.trace(p, p.py, args, want);
      if (R.limit || R.load || R.err || !R.ok || !R.steps.length) { out.push(`${p.id}: ${R.load || R.err || (R.limit ? 'time limit' : 'wrong result ' + JSON.stringify(R.result))}`); continue; }
      const lines = p.py.split('\n');
      for (let k = 0; k < R.steps.length; k++) {
        const s = R.steps[k], pv = R.steps[k - 1];
        try {
          box.innerHTML = W.draw(s, pv && pv.fn === s.fn ? pv : null);
          const say = W.say(R, k, lines);
          if (!say || /undefined|NaN|\[object/.test(say + box.innerHTML)) { out.push(`${p.id} step ${k}: bad text ${say}`); break; }
        } catch (e) { out.push(`${p.id} step ${k}: ${e.message}`); break; }
        steps++;
      }
    }
    box.remove();
    return { out, steps };
  });
  drawn.out.forEach(x => bad.push('watch: ' + x));
  // the less common node kinds get their own pictures: links under a list, next links per level, a graph, a quad tree
  const kinds = await page.evaluate(async () => {
    const W = window.LR_I150.watch, want = {'copy-with-random': '.iw-rnd', 'link-each-level': '.iw-lv li', 'copy-the-graph': 'svg.al-svg line', 'loop-in-chain': '.al-ll'};
    const out = [], box = document.createElement('div'); document.body.appendChild(box);
    for (const [id, sel] of Object.entries(want)) {
      const p = window.LR_I150.problems.find(x => x.id === id), t = p.tests[0], i = t.lastIndexOf(' -> ');
      const R = await W.trace(p, p.py, JSON.parse(t.slice(0, i)), JSON.parse(t.slice(i + 4)));
      const s = R.steps[R.steps.length - 1];
      box.innerHTML = W.draw(s, null);
      if (!box.querySelector(sel)) out.push(`${id}: the last step draws no ${sel}`);
    }
    box.remove();
    return out;
  });
  kinds.forEach(x => bad.push('watch: ' + x));
  const wsecs = ((Date.now() - t1) / 1000).toFixed(1);
  // Visualize My Code: only the learner's code, and only once there is some
  await page.evaluate(() => { localStorage.removeItem('lr.i150.sort-the-chain'); localStorage.removeItem('lr.i150.code.sort-the-chain.py'); window.LR_I150.open('sort-the-chain', 'mine'); });
  await page.waitForSelector('#ix-tosolve');
  if (await page.locator('[data-src]').count()) bad.push('Visualize My Code must not offer to swap in our solution');
  // Understand Optimal: asks first, then one large live run of our solution
  await page.click('#ix-mt-optimal');
  await page.click('#ix-saw');
  if (!(await page.evaluate(() => JSON.parse(localStorage.getItem('lr.i150.sort-the-chain') || '{}').saw))) bad.push('optimal: seeing the solution should be recorded');
  await page.click('[data-o="watch"]');
  await page.waitForSelector('.al-node', { timeout: 30000 });
  if (await page.locator('.ih-two').count()) bad.push('optimal: no side-by-side comparison by default');
  await page.evaluate(() => window.LR_I150.watch.state.P.act('first'));
  const nodes0 = await page.locator('.iw-canvas .al-node').count();
  if (nodes0 !== 5) bad.push(`optimal: the first test's list should show 5 nodes, not ${nodes0}`);
  for (let k = 0; k < 6; k++) await page.evaluate(() => window.LR_I150.watch.state.P.act('fwd'));
  if (!(await page.locator('.ds-code .ln.active').count())) bad.push('optimal: no line is highlighted');
  if (!/node/.test(await page.locator('.ds-what').innerText())) bad.push('optimal: the sentence should say which node moved: ' + await page.locator('.ds-what').innerText());
  const ran = +(await page.locator('.ds-ctr [data-c="lines"]').innerText());
  if (!(ran > 0)) bad.push('optimal: lines run is not counted');
  await page.evaluate(() => window.LR_I150.watch.state.P.act('last'));
  if (!/expected answer/.test(await page.locator('.iw-end').innerText())) bad.push('optimal: the end should check the answer');
  await page.click('[data-a="side"]');
  if (!(await page.locator('.ds-ws.noside').count())) bad.push('the code panel should fold away');
  await page.click('[data-a="side"]');
  // your own input, checked against our answer
  await page.click('[data-t="own"]');
  await page.fill('.iw-form input', '[4, 8');
  await page.click('.iw-form [type="submit"]');
  if (!/not valid JSON/.test(await page.locator('.iw-form .al-err').innerText())) bad.push('optimal: bad JSON should be explained');
  await page.fill('.iw-form input', '[15, 4, 8]');
  await page.click('.iw-form [type="submit"]');
  await page.waitForFunction(() => window.LR_I150.watch.state.P && window.LR_I150.watch.state.custom && document.querySelector('.iw-canvas .al-node'), null, { timeout: 30000 });
  await page.evaluate(() => window.LR_I150.watch.state.P.act('last'));
  if (!/\[4, 8, 15\][\s\S]*expected answer/.test(await page.locator('.iw-end').innerText())) bad.push('optimal: your input should run and be checked: ' + await page.locator('.iw-end').innerText());
  await page.click('[data-o="cost"]');
  await page.waitForSelector('.iw-tab', { timeout: 30000 });
  if (await page.locator('.iw-tab tbody tr').count() !== 6) bad.push('optimal: the work should be counted on every test');
  if (await page.locator('.ix-brute[open]').count() || !(await page.locator('.ix-brute').count())) bad.push('optimal: the brute force should be a closed section');
  // a wrong answer: debugging help, then the learner's own code traced on the failing test
  await page.click('#ix-mt-solve');
  await page.fill('#ix-code', 'def sort_chain(head):\n    return head\n');
  await page.click('#ix-run');
  await page.waitForSelector('.ix-rh:not(:has(.ix-spin))', { timeout: 30000 });
  if (!(await page.locator('.ix-dbg').count())) bad.push('a failing test should offer debugging help');
  await page.click('#ix-dbg-more');
  if (await page.locator('.ix-dbg .on').count() !== 1) bad.push('one debugging hint at a time');
  if (!(await page.locator('#ix-dbg-ask').count())) bad.push('a failing test should offer to ask for help');
  await page.click('details.ix-t[open] [data-wt]');
  await page.waitForFunction(() => window.LR_I150.watch.state.P && document.querySelector('.iw-end'), null, { timeout: 30000 });
  if (!/\/sort-the-chain\/visualize$/.test(page.url())) bad.push('Visualize My Code should have its own address: ' + page.url());
  await page.evaluate(() => window.LR_I150.watch.state.P.act('last'));
  const end = await page.locator('.iw-end').innerText();
  if (!/expected answer is/.test(end)) bad.push('visualize: a wrong answer should show the expected one');
  if (!/returned/.test(end)) bad.push('visualize: the end should say what the code returned: ' + end);
  if (!/Your code/.test(await page.locator('.ds-codep .al-ph').innerText())) bad.push('visualize: the code shown must be the learner\'s');
  // where it went wrong: the line that last changed the returned variable, with a step to go to
  await page.evaluate(() => { localStorage.removeItem('lr.i150.best-trade'); window.LR_I150.open('best-trade', 'solve'); });
  await page.waitForSelector('#ix-code');
  await page.fill('#ix-code', 'def best_trade(prices):\n    best = 0\n    lo = min(prices)\n    for p in prices:\n        best = max(best, p - lo)\n    return best\n');
  await page.click('#ix-sub');
  await page.waitForSelector('.ix-rh:not(:has(.ix-spin))', { timeout: 30000 });
  await page.click('#ix-dbg-watch');
  await page.waitForFunction(() => window.LR_I150.watch.state.P && document.querySelector('.iw-end'), null, { timeout: 30000 });
  await page.evaluate(() => window.LR_I150.watch.state.P.act('last'));
  const why = await page.locator('.iw-why').innerText().catch(() => '');
  if (!/last changed by line 5/.test(why)) bad.push('visualize: should name the line that last changed the answer: ' + why);
  const at = await page.evaluate(() => window.LR_I150.watch.state.P.i);
  await page.click('.iw-why [data-go]');
  if (!(await page.evaluate(i => window.LR_I150.watch.state.P.i < i, at))) bad.push('visualize: "Go to that step" should move the player back');
  // correct but slow: counted against ours, and the comparison opens only when asked
  await page.click('#ix-mt-solve');
  await page.fill('#ix-code', 'def best_trade(prices):\n    best = 0\n    for i in range(len(prices)):\n        for j in range(i + 1, len(prices)):\n            best = max(best, prices[j] - prices[i])\n    return best\n');
  await page.click('#ix-sub');
  await page.waitForSelector('.ix-rh.win', { timeout: 30000 });
  await page.waitForSelector('#ix-cmp', { timeout: 60000 });
  if (!/lines and our solution/.test(await page.locator('.ix-eff').innerText())) bad.push('slow: the extra work should be counted');
  if (await page.locator('.ih-two').count()) bad.push('slow: the comparison must wait until asked');
  await page.click('#ix-cmp');
  await page.waitForSelector('.ih-two .iw-canvas', { timeout: 60000 });
  // Stop ends a run at once, and the judge works again after it
  await page.click('#ix-mt-solve');
  await page.fill('#ix-code', 'def best_trade(prices):\n    while True:\n        pass\n');
  await page.click('#ix-run');
  await page.waitForSelector('#ix-stop'); await page.waitForTimeout(300);
  const ts = Date.now(); await page.click('#ix-stop');
  await page.waitForSelector('.ix-rh:not(:has(.ix-spin))');
  if (!/You stopped the run/.test(await page.locator('.ix-rh').innerText()) || Date.now() - ts > 2000) bad.push('Stop should end the run at once');
  // your own input in Solve, checked against our answer
  await page.fill('#ix-code', 'def best_trade(prices):\n    return 0\n');
  await page.click('#ix-owntog');
  await page.fill('#ix-own input', '[1, 5]');
  await page.click('#ix-own [type="submit"]');
  await page.waitForSelector('.ix-rh:not(:has(.ix-spin))', { timeout: 60000 });
  if (!/different answer/.test(await page.locator('.ix-rh').innerText()) || !/expected[\s\S]*4/.test(await page.locator('.ix-t').innerText())) bad.push('own input: the expected answer should come from our solution');

  // 7. phone
  const phone = await ctx.newPage();
  phone.on('pageerror', e => errors.push(e.message));
  await phone.setViewportSize({ width: 390, height: 844 });
  await phone.goto('https://lr.test/#/dsa/150/where-it-goes/solve');
  await phone.evaluate(() => localStorage.removeItem('lr.i150.left'));
  await phone.reload();
  await phone.waitForSelector('#ix-code');
  const w = await phone.evaluate(() => document.documentElement.scrollWidth);
  if (w > 390) bad.push(`phone: the problem page scrolls sideways (${w}px)`);
  if (await phone.locator('#ds-guide').isVisible()) bad.push('phone: the problem panel should start folded');
  await phone.click('#ix-lefttog');
  const s = await phone.locator('#ds-guide').boundingBox(), e = await phone.locator('#ds-main').boundingBox();
  if (!(s && s.y < e.y)) bad.push('phone: the opened problem panel should come before the editor');
  await phone.evaluate(() => localStorage.setItem('lr.i150.pair-for-target', JSON.stringify({ saw: 1 })));
  await phone.goto('https://lr.test/#/dsa/150/pair-for-target/optimal');
  await phone.waitForSelector('[data-o="watch"]'); await phone.click('[data-o="watch"]');
  await phone.waitForSelector('.iw-canvas .al-cell', { timeout: 30000 });
  const w2 = await phone.evaluate(() => document.documentElement.scrollWidth);
  if (w2 > 390) bad.push(`phone: the live simulation scrolls sideways (${w2}px)`);
  await phone.click('#ix-mt-problem');

  // the "also on LeetCode" link names the problem that asks the same question
  const link = await phone.evaluate(() => { const a = document.querySelector('.ix-also a'); return a && a.href; });
  const slug = await phone.evaluate(() => window.LR_I150.problems.find(p => p.id === 'pair-for-target').leetcode);
  if (link !== `https://leetcode.com/problems/${slug}/`) bad.push('the problem page should link its LeetCode counterpart: ' + link);
  if (!/not affiliated/.test(await phone.locator('.ix-also').innerText())) bad.push('the LeetCode reference should say we are not affiliated');

  // retired problems: an open plan task and an unfinished interview test move to the replacement once, on load
  await phone.evaluate(() => {
    localStorage.setItem('lr.plan', JSON.stringify({ tasks: [
      { kind: 'i150', ref: 'running-total', title: 'Running totals', sub: 'Important 150 · Easy', mins: 20, date: '2026-12-07', done: 0 },
      { kind: 'i150', ref: 'flip-the-chain', title: 'Flip the chain', sub: 'Important 150 · Easy', mins: 20, date: '2026-12-06', done: 1765000000000 }] }));
    localStorage.setItem('lr.i150.test', JSON.stringify({ ids: ['running-total', 'best-trade'], res: { 'running-total': { tries: 1 } }, at: Date.now(), end: Date.now() + 3600000, mins: 45 }));
  });
  const fresh = await ctx.newPage();
  fresh.on('pageerror', e => errors.push(e.message));
  await fresh.goto('https://lr.test/#/dsa/150');
  await fresh.waitForSelector('.ds-body');
  const moved = await fresh.evaluate(() => [JSON.parse(localStorage.getItem('lr.plan')).tasks.map(t => t.ref + ':' + t.title), JSON.parse(localStorage.getItem('lr.i150.test'))]);
  if (moved[0].join('|') !== 'last-word-length:Length of Last Word|flip-the-chain:Reverse Linked List') bad.push('retired: the open plan task should move to its replacement, the finished one keep its record (with today\'s name): ' + moved[0]);
  if (moved[1].ids.join(',') !== 'last-word-length,best-trade' || 'running-total' in moved[1].res) bad.push('retired: the unfinished test should move to the replacement: ' + JSON.stringify(moved[1]));
  await fresh.evaluate(() => { localStorage.removeItem('lr.plan'); localStorage.removeItem('lr.i150.test'); });

  await browser.close();
  errors.forEach(x => bad.push('page error: ' + x));
  if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
  console.log(`Important 150: ${rows} problems; all 150 reference solutions pass in the browser judge (${secs} s); all 150 recorded and drawn in Watch it run (${drawn.steps} steps, ${wsecs} s); errors, the time limit, the ladder, Java, the interview test, the watch panel and the phone layout checked`);
})();
