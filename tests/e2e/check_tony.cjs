// Checks Tony, the engineering mentor (#/tony, src/js/33-36), in a real browser. Tony uses no AI model: every answer
// comes from the Learners Room library or from one of the site's own tools, and nothing is sent anywhere. The test checks:
//   1. the Tony tab and welcome screen (six ways in, no key, no "connect" step, no model code on the page); #/coach opens Tony,
//   2. knowledge-base search against the labelled questions in tests/tony/retrieval.json (hit@1, recall@3 floors),
//      and that the locks preview hides premium content from Tony's search, quizzes and plans,
//   3. library answers: provenance label, sources that open real content; a question the library cannot answer
//      offers topics instead of making something up,
//   4. Test my knowledge: the site's own questions, graded against the stored answer, kept in lr.tony.quiz,
//      and the misses come back in the learning plan, which changes My Plan only after "Add to My Plan",
//   5. Ask Tony on an Important 150 problem: the site's hint ladder one rung at a time (recorded as help), the problem's
//      own common mistakes and target complexity, a real judge run (Pyodide from PYODIDE_DIR or, in CI, the CDN);
//      a failed run handed over by the problem page; on an architecture challenge: the simulator's real results,
//   6. the "Your data" page says Tony uses no model and deletes conversations,
//   7. phone and dark layouts do not scroll sideways, no request leaves the page, and nothing throws.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const PYO = process.env.PYODIDE_DIR;
/* the interview's test run uses the real judge: Pyodide from PYODIDE_DIR, or from the CDN in CI */
const JUDGE = !!(PYO || process.env.CI);
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.zip': 'application/zip' };

(async () => {
  const browser = await chromium.launch();
  const bad = [], errors = [], outside = [];
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.route('https://lr.test/**', r => r.fulfill({ body: html, contentType: 'text/html' }));
  await ctx.route('https://fonts.googleapis.com/**', r => r.abort());
  await ctx.route('https://fonts.gstatic.com/**', r => r.abort());
  await ctx.route(/cdn\.jsdelivr\.net\/npm\/(?!pyodide)/, r => r.abort());
  if (PYO) await ctx.route('https://cdn.jsdelivr.net/npm/pyodide@0.29.5/**', r => {
    const f = path.join(PYO, new URL(r.request().url()).pathname.split('/').pop());
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream', headers: { 'access-control-allow-origin': '*' } });
  });
  else if (!JUDGE) await ctx.route(/cdn\.jsdelivr\.net\/npm\/pyodide/, r => r.abort());
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED|net::/.test(m.text())) errors.push('console: ' + m.text()); });
  /* every request that is not the page itself, the fonts or the Python judge counts as leaving the page */
  page.on('request', r => { const u = r.url(); if (!/^https:\/\/lr\.test\/|^data:|^blob:|fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net\/npm\/pyodide/.test(u)) outside.push(u); });
  await page.goto('https://lr.test/#/');
  await page.evaluate(() => { localStorage.setItem('lr.ai.key', 'sk-ant-old'); localStorage.setItem('lr.tony.cache', '{}'); });
  await page.goto('https://lr.test/#/coach'); await page.reload();
  await page.waitForSelector('.tn-hello');

  // 1. the tab, the welcome screen, the old address
  if (!/^#\/tony/.test(await page.evaluate(() => location.hash))) bad.push('#/coach did not open Tony: ' + await page.evaluate(() => location.hash));
  if ((await page.locator('.modes [data-mode="tony"]').innerText()).trim() !== 'Tony') bad.push('the header tab is not called Tony');
  const cards = await page.locator('.tn-card b').allInnerTexts();
  if (cards.join('|') !== 'Teach me|Coding mentor|Interview me|Review my design|Test my knowledge|My learning plan') bad.push('welcome cards: ' + cards.join('|'));
  if (!/Hey, I'm Tony\./.test(await page.locator('.tn-hello h1').innerText())) bad.push('the welcome heading is missing');
  if (await page.locator('text=Connect the Coach').count() || await page.locator('.cx-connect').count()) bad.push('the old "connect" step is still shown');
  if (/web-llm|anthropic-sdk|api\.anthropic\.com|huggingface\.co|navigator\.gpu/.test(html)) bad.push('the page still carries model or AI API code');
  if (await page.evaluate(() => localStorage.getItem('lr.ai.key') || localStorage.getItem('lr.tony.cache'))) bad.push('an old API key or model cache was left in the browser');
  if (await page.evaluate(() => !!(window.LR_TONY_LLM || window.LR_TONY_EVAL))) bad.push('the model hooks are still on the page');

  // 2. search quality on the labelled questions, and the locks preview
  const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'tony', 'retrieval.json'), 'utf8'));
  const ev = await page.evaluate(cases => cases.map(c => ({ q: c.q, expect: c.expect, got: window.LR_TONY_KB.search(c.q, { k: 3 }).map(h => h.doc.ref) })), R.cases);
  const hit1 = ev.filter(e => e.expect.includes(e.got[0])).length / ev.length, rec3 = ev.filter(e => e.got.some(g => e.expect.includes(g))).length / ev.length;
  if (hit1 < R.floors.hit1 || rec3 < R.floors.recall3) bad.push(`search quality fell: hit@1 ${hit1.toFixed(2)} (floor ${R.floors.hit1}), recall@3 ${rec3.toFixed(2)} (floor ${R.floors.recall3}); misses: ` + ev.filter(e => !e.got.some(g => e.expect.includes(g))).map(e => `${e.q} -> ${e.got.join(',')}`).join('; '));
  const kbSize = await page.evaluate(() => window.LR_TONY_KB.size);
  const locked = await page.evaluate(() => { window.LR_ACCESS.previewLocks(true); const hits = window.LR_TONY_KB.search('consistent hashing ring', { k: 10 }).concat(window.LR_TONY_KB.search('dynamic programming knapsack', { k: 10 })); const leak = hits.filter(h => !window.LR_ACCESS.canSee(h.doc.kind, h.doc.id, h.doc.tier)).length; const tiers = hits.map(h => h.doc.tier); window.LR_ACCESS.previewLocks(false); return { leak, tiers }; });
  if (locked.leak || locked.tiers.includes('premium')) bad.push('with locks on, Tony\'s search returned premium content: ' + locked.tiers.join(','));

  // 3. a library answer: labelled, with real sources, and nothing sent anywhere
  await page.fill('#cx-text', 'what is a hash table');
  await page.press('#cx-text', 'Enter');
  await page.waitForSelector('.tn-prov:has-text("From the Learners Room library")');
  if (!await page.locator('.tn-lib .tn-src').count()) bad.push('the library answer has no source to open');
  if (outside.length) bad.push('a library answer sent a request: ' + outside[0]);
  await page.locator('.tn-lib .tn-src').first().click();
  await page.waitForFunction(() => document.body.dataset.mode !== 'tony');
  await page.evaluate(() => { location.hash = '#/tony'; }); await page.waitForSelector('#cx-text');
  // something the library does not hold: Tony says so and offers topics, it does not invent an answer
  const nAi = await page.locator('.cx-m.ai').count();
  await page.fill('#cx-text', 'qwxzv blorptangle frobnicator');
  await page.press('#cx-text', 'Enter');
  await page.waitForSelector('.cx-m.ai:has-text("did not find that in the Learners Room library")');
  if (await page.locator('.cx-m.ai').count() !== nAi + 1) bad.push('an unknown question gave more than one reply');
  if (!await page.locator('.cx-m.ai').last().locator('[data-act]').count()) bad.push('an unknown question offered no topics');

  // 4. Test my knowledge, graded against the stored answers, then the plan
  await page.click('#tn-new');
  await page.click('[data-start="quiz"]');
  await page.click('[data-act]:has-text("Big-O")');
  await page.waitForSelector('.tn-quiz');
  const qn = await page.locator('.tn-q').count();
  for (let j = 0; j < qn; j++) await page.locator('.tn-q').nth(j).locator('.tn-opt').first().click();
  await page.waitForSelector('.tn-score');
  const quiz = await page.evaluate(() => JSON.parse(localStorage.getItem('lr.tony.quiz') || '{}'));
  const shownScore = +(await page.locator('.tn-score b').innerText()).split(' ')[0];
  const realScore = Object.values(quiz).filter(o => o.ok).length;
  /* the grading itself, re-done here from the lesson data: the first option is right only where the stored answer says so */
  const expectScore = await page.evaluate(() => { const C = window.LR_TONY.state.chat.msgs.find(m => m.card && m.card.type === 'quiz').card; return C.qs.filter(id => { const [ref, n] = id.split('#'), [k, lid] = ref.split('/'); if (k === 'dsa') { const L = window.LR_DSA.lessons.find(x => x.id === lid), q = L.quiz[+n]; return (typeof q.a === 'number' ? q.a : q.opts.indexOf(q.a)) === 0; } return false; }).length; });
  if (expectScore !== realScore) bad.push(`grading disagrees with the lesson data: ${realScore} vs ${expectScore}`);
  if (Object.keys(quiz).length !== qn) bad.push('quiz answers were not all recorded: ' + Object.keys(quiz).length + ' of ' + qn);
  if (shownScore !== realScore) bad.push(`quiz score ${shownScore} does not match the stored answers (${realScore})`);
  const missed = Object.values(quiz).filter(o => !o.ok).map(o => o.ref);
  await page.click('#tn-new'); await page.click('[data-start="plan"]');
  await page.waitForSelector('.cx-ptasks');
  if (await page.evaluate(() => !!localStorage.getItem('lr.plan'))) bad.push('the plan changed My Plan before "Add"');
  const planRefs = await page.locator('.cx-ptasks .tn-src').evaluateAll(bs => bs.map(b => b.dataset.ref));
  if (missed.length && !missed.some(r => planRefs.includes(r))) bad.push('the quiz misses did not come back in the plan');
  await page.evaluate(() => { const X = window.LR_PLAN, T = X.pd.today(); const P = { role: 'job', goals: ['interview'], topics: ['py', 'dsa'], level: 'some', mins: 60, days: [0, 1, 2, 3, 4, 5, 6], rest: [], start: T, target: X.pd.add(T, 90), tasks: [] }; X.build(P); X.plan = P; X.save(); });
  await page.click('#tn-new'); await page.click('[data-start="plan"]');
  await page.waitForSelector('[data-padd]');
  const first = await page.locator('.cx-ptasks .tn-src').first().getAttribute('data-ref');
  await page.click('[data-padd]');
  const inPlan = await page.evaluate(ref => { const [k, id] = ref.split('/'); const P = JSON.parse(localStorage.getItem('lr.plan')); const open = P.tasks.filter(t => !t.done).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.ord - b.ord); return open[0] && open[0].kind === k && open[0].ref === id; }, first);
  if (!inPlan) bad.push('"Add to My Plan" did not put the first task into the stored plan');

  // 5. Ask Tony on a problem: hint ladder and a real judge run
  await page.evaluate(() => { location.hash = '#/dsa/150/pair-for-target/solve'; });
  await page.waitForSelector('#ix-code');
  const P150 = await page.evaluate(() => window.LR_I150.problems.find(p => p.id === 'pair-for-target'));
  await page.fill('#ix-code', 'def pair_sum(nums, target):\n    return [-1, -1]  # my attempt\n');
  await page.waitForTimeout(400);
  await page.click('#cx-ask-p');
  await page.waitForSelector('.cx-chip.on:has-text("' + P150.title + '")');
  await page.click('[data-act] >> nth=1');
  await page.waitForSelector('.cx-m.ai:has-text("Hint 1 of")');
  if (!(await page.locator('.cx-m.ai').last().innerText()).includes(P150.hints[0])) bad.push('the first hint is not the site\'s first hint');
  if ((await page.evaluate(() => JSON.parse(localStorage.getItem('lr.i150.pair-for-target') || '{}').stuck)) !== 1) bad.push('the hint was not recorded as help on the problem');
  await page.locator('[data-act]:has-text("Common mistakes here")').first().click();
  await page.waitForSelector('.cx-m.ai:has-text("The usual reasons")');
  const mt = await page.locator('.cx-m.ai').last().innerText();
  if (!P150.mistakes.every(m => mt.includes(m.replace(/[*`]/g, '').slice(0, 30)))) bad.push('the common mistakes are not the problem\'s own list');
  await page.locator('[data-act]:has-text("What complexity to aim for")').first().click();
  await page.waitForSelector('.cx-m.ai:has-text("Aim for")');
  if (!(await page.locator('.cx-m.ai').last().innerText()).includes(P150.time)) bad.push('the target complexity is not the problem\'s own');
  // a typed "why does it fail" with no model: the problem's own mistakes again, with no second copy of the question
  const nMe = await page.locator('.cx-m.me').count();
  await page.fill('#cx-text', 'why does my code fail?'); await page.press('#cx-text', 'Enter');
  await page.waitForFunction(n => document.querySelectorAll('.cx-m.me').length === n + 1 && /The usual reasons/.test([...document.querySelectorAll('.cx-m.ai')].pop().textContent), nMe);
  // a failed run handed over by the problem page: the failing case is shown
  await page.evaluate(() => window.LR_TONY.askAbout('i150', 'pair-for-target', { code: 'def f(a, t):\n    return [0, 0]  # failed version', lang: 'py', input: '[2, 7], 9', expected: '[0, 1]', actual: '[0, 0]', step: 'step 3: i=1' }));
  await page.waitForSelector('.cx-m.ai:has-text("step 3: i=1")');
  if (!(await page.locator('.cx-m.ai').last().innerText()).includes('[0, 1]')) bad.push('the failed run\'s expected value is not shown');
  if (JUDGE) {
    await page.locator('[data-act]:has-text("Run my code")').last().click();
    await page.waitForSelector('.tn-run', { timeout: 120000 });
    const rl = await page.locator('.tn-run b').innerText();
    if (!new RegExp(`^0 of ${P150.tests.length} tests pass`).test(rl)) bad.push('the judge result is not the real one: ' + rl);
  }
  // on an architecture challenge: the simulator's own results
  await page.evaluate(() => { location.hash = '#/build/c/url-shortener'; });
  await page.waitForSelector('#ch-coach');
  await page.evaluate(() => { const C = window.LR_CH.by['url-shortener'], d = C.bad[0]; window.LR_BUILD.open({ nodes: d.nodes.map(n => Object.assign({}, n)), edges: d.edges.map(e => [...e]), rps: C.traffic.rps, reads: C.traffic.reads }, 'test'); });
  await page.click('#ch-run'); await page.waitForFunction(() => !window.LR_CH.state.chBusy && document.querySelector('.ch-sum'), null, { timeout: 90000 });
  const mine = await page.evaluate(() => { const E = window.LR_CH.state.chRes.E; return { passed: E.passed, total: E.total, ids: window.LR_CH.state.B.nodes.map(n => n.id), f: E.checks.find(c => !c.pass).label }; });
  await page.click('#ch-coach');
  await page.waitForSelector('.tn-checks');
  if (!(await page.locator('.tn-prov.tool').last().innerText()).includes(`${mine.passed} of ${mine.total} tests pass`)) bad.push('the design review does not show the simulator\'s real result');
  if (await page.locator('.tn-checks li.bad').count() !== mine.total - mine.passed) bad.push('failing checks do not match the simulator');

  // 6. Your data
  await page.evaluate(() => { location.hash = '#/tony'; }); await page.waitForSelector('#tn-set');
  await page.click('#tn-set');
  await page.waitForSelector('#tn-wipe');
  const setText = await page.locator('#coach').innerText();
  if (!/does not use an AI model/.test(setText)) bad.push('the data page does not say Tony uses no model');
  if (/API key|WebGPU|download/i.test(setText.replace(/nothing to download/i, ''))) bad.push('the data page still talks about keys, WebGPU or downloads');
  await page.click('#tn-sback');

  // 7. layouts
  await page.evaluate(() => { location.hash = '#/tony'; }); await page.waitForSelector('#cx-text');
  for (const [w, h, theme] of [[390, 844, 'light'], [390, 844, 'dark'], [900, 800, 'dark']]) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
    for (const v of ['welcome', 'chat', 'settings']) {
      if (v === 'welcome') { await page.click('#tn-sback').catch(() => {}); await page.waitForSelector('#tn-new'); await page.click('#tn-new').catch(() => {}); }
      if (v === 'chat') await page.click('[data-start="quiz"]');
      if (v === 'settings') await page.click('#tn-set');
      await page.waitForTimeout(150);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (sw > 1) bad.push(`${v} at ${w}px (${theme}) scrolls sideways by ${sw}px`);
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.click('#tn-wipe');
  if (await page.evaluate(() => JSON.parse(localStorage.getItem('lr.tony.chats') || '[]').length)) bad.push('"Delete all Tony conversations" left conversations behind');
  if (outside.length) bad.push('requests left the page: ' + [...new Set(outside)].slice(0, 3).join(', '));

  errors.forEach(e => bad.push('page error: ' + e));
  await browser.close();
  if (bad.length) { console.log(bad.map(b => 'FAIL ' + b).join('\n')); process.exit(1); }
  console.log(`tony: ${kbSize} knowledge passages, search hit@1 ${hit1.toFixed(2)} recall@3 ${rec3.toFixed(2)} on ${ev.length} labelled questions, no model, no request left the page${JUDGE ? ', code judged with real Pyodide' : ' (set PYODIDE_DIR, or run in CI, to also judge code)'}; all checks pass`);
})();
