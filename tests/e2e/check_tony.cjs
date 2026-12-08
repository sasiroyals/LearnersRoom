// Checks Tony, the engineering mentor (#/tony, src/js/33-36), in a real browser. The Anthropic API is replaced by a
// scripted stand-in for THIS TEST ONLY (the page itself always calls the real API through the official SDK). The
// headless browser has no WebGPU, so the on-device model cannot run here; the test checks that Tony says so plainly
// and that everything that needs no model works for real. The model itself is evaluated on a real device with the
// harness in docs/tony/. The test checks:
//   1. the Tony tab and welcome screen (six ways in, no key, no "connect" step); #/coach opens Tony,
//   2. knowledge-base search against the labelled questions in tests/tony/retrieval.json (hit@1, recall@3 floors),
//      and that the locks preview hides premium content from Tony's search, quizzes and plans,
//   3. library answers: provenance label, sources that open real content, nothing sent anywhere,
//   4. Test my knowledge: the site's own questions, graded against the stored answer, kept in lr.tony.quiz,
//      and the misses come back in the learning plan, which changes My Plan only after "Add to My Plan",
//   5. Ask Tony on an Important 150 problem: the site's hint ladder one rung at a time (recorded as help), a real
//      judge run (Pyodide from PYODIDE_DIR or, in CI, the CDN); on an architecture challenge: the simulator's real results,
//   6. with the learner's own key switched on: the generated answer carries the retrieved passages as numbered
//      sources, citations become links only when they point at a real passage, HTML is escaped, the student's code
//      is fenced as data, and an API error is shown as an error,
//   7. the settings page says why the on-device model is unavailable here, and the key is never synced,
//   8. a coding mock interview on the Interview page still sends real judge results and writes a scorecard,
//   9. phone and dark layouts do not scroll sideways, and nothing throws.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const SDK = fs.readFileSync(path.join(ROOT, 'assets', 'vendor', 'anthropic-sdk-1.17.0.mjs'));
const PYO = process.env.PYODIDE_DIR;
/* the interview's test run uses the real judge: Pyodide from PYODIDE_DIR, or from the CDN in CI */
const JUDGE = !!(PYO || process.env.CI);
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.zip': 'application/zip' };
const KEY = 'sk-ant-test-0000000000000000wxyz';

/* a Messages API stream, as the API sends it */
function sse(text, { model = 'claude-opus-5-5', stop = 'end_turn' } = {}) {
  const ev = (type, data) => `event: ${type}\ndata: ${JSON.stringify(Object.assign({ type }, data))}\n\n`;
  let out = ev('message_start', { message: { id: 'msg_t', type: 'message', role: 'assistant', model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } } });
  out += ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
  for (let i = 0; i < text.length; i += 40) out += ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: text.slice(i, i + 40) } });
  out += ev('content_block_stop', { index: 0 });
  out += ev('message_delta', { delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 20 } });
  out += ev('message_stop', {});
  return out;
}
/* SDK 1.x sends the key as a bearer token (API version 2026-10-21); older versions used x-api-key */
const authOf = req => { const h = req.headers(); return h['x-api-key'] || (h.authorization || '').replace(/^Bearer /, ''); };
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };

(async () => {
  const browser = await chromium.launch();
  const bad = [], errors = [], calls = [];
  let reply = () => ({ status: 200, body: sse('Hello.') });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.route('https://lr.test/**', r => {
    const p = new URL(r.request().url()).pathname;
    if (p.endsWith('.mjs')) return r.fulfill({ body: SDK, contentType: 'text/javascript' });
    r.fulfill({ body: html, contentType: 'text/html' });
  });
  await ctx.route('https://fonts.googleapis.com/**', r => r.abort());
  await ctx.route('https://fonts.gstatic.com/**', r => r.abort());
  await ctx.route(/cdn\.jsdelivr\.net\/npm\/(?!pyodide)/, r => r.abort());
  if (PYO) await ctx.route('https://cdn.jsdelivr.net/npm/pyodide@0.29.5/**', r => {
    const f = path.join(PYO, new URL(r.request().url()).pathname.split('/').pop());
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream', headers: { 'access-control-allow-origin': '*' } });
  });
  else if (!JUDGE) await ctx.route(/cdn\.jsdelivr\.net\/npm\/pyodide/, r => r.abort());
  await ctx.route('https://api.anthropic.com/**', async r => {
    const req = r.request();
    if (req.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    const url = new URL(req.url());
    if (url.pathname.startsWith('/v1/models/')) {
      const ok = authOf(req) === KEY;
      return r.fulfill({ status: ok ? 200 : 401, headers: CORS, contentType: 'application/json', body: JSON.stringify(ok ? { id: url.pathname.split('/').pop(), type: 'model', display_name: 'Claude Opus 5.5' } : { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }) });
    }
    const body = JSON.parse(req.postData());
    calls.push({ body, headers: req.headers() });
    const R = reply(body);
    r.fulfill({ status: R.status, headers: CORS, contentType: R.status === 200 ? 'text/event-stream' : 'application/json', body: R.body });
  });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED|net::/.test(m.text())) errors.push('console: ' + m.text()); });
  let outside = 0;
  await ctx.route(/huggingface\.co|raw\.githubusercontent\.com/, r => { outside++; r.abort(); });
  await page.goto('https://lr.test/#/coach');
  await page.waitForSelector('.tn-hello');

  // 1. the tab, the welcome screen, the old address
  if (!/^#\/tony/.test(await page.evaluate(() => location.hash))) bad.push('#/coach did not open Tony: ' + await page.evaluate(() => location.hash));
  if ((await page.locator('.modes [data-mode="tony"]').innerText()).trim() !== 'Tony') bad.push('the header tab is not called Tony');
  const cards = await page.locator('.tn-card b').allInnerTexts();
  if (cards.join('|') !== 'Teach me|Coding mentor|Interview me|Review my design|Test my knowledge|My learning plan') bad.push('welcome cards: ' + cards.join('|'));
  if (!/Hey, I'm Tony\./.test(await page.locator('.tn-hello h1').innerText())) bad.push('the welcome heading is missing');
  if (await page.locator('text=Connect the Coach').count() || await page.locator('.cx-connect').count()) bad.push('the old "connect" step is still shown');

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
  if (calls.length || outside) bad.push('a library answer sent a request');
  await page.locator('.tn-lib .tn-src').first().click();
  await page.waitForFunction(() => document.body.dataset.mode !== 'tony');
  await page.evaluate(() => { location.hash = '#/tony'; }); await page.waitForSelector('#cx-text');
  // a question that needs an explanation: with no model, Tony says so and offers the closest passages
  await page.fill('#cx-text', 'why is merge sort stable but quick sort not');
  await page.press('#cx-text', 'Enter');
  await page.waitForSelector('.cx-note:has-text("With Tony\'s model on")');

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

  // 6. the learner's own key: generation with numbered sources and checked citations
  await page.click('#tn-set');
  await page.waitForSelector('#tn-key');
  if (!/WebGPU|graphics adapter|secure/.test(await page.locator('#coach .ds-card').first().innerText())) bad.push('settings do not say why the on-device model is unavailable');
  if (!await page.locator('#tn-useclaude[disabled]').count()) bad.push('Claude can be switched on without a key');
  await page.click('#tn-key');
  await page.fill('#cx-key', 'not-a-key'); await page.click('#cx-ksave');
  if (!/start with sk-ant-/.test(await page.locator('#cx-kres').innerText())) bad.push('a malformed key was not flagged');
  await page.fill('#cx-key', 'sk-ant-wrong'); await page.click('#cx-ksave');
  await page.waitForSelector('#cx-kres.bad:has-text("not saved")');
  if (await page.evaluate(() => localStorage.getItem('lr.ai.key'))) bad.push('a rejected key was saved');
  await page.fill('#cx-key', KEY); await page.click('#cx-ksave');
  await page.waitForSelector('#tn-useclaude:not([disabled])', { timeout: 5000 });
  await page.check('#tn-useclaude');
  const src10 = fs.readFileSync(path.join(ROOT, 'src', 'js', '10-auth.js'), 'utf8');
  const m = src10.match(/const SYNC = \/(.+)\/;/);
  if (!m) bad.push('the sync pattern in 10-auth.js was not found: re-check that lr.ai.key stays out');
  else if (new RegExp(m[1]).test('lr.ai.key')) bad.push('the API key would be synced to the account');
  await page.click('#tn-sback');
  await page.click('#tn-new');
  reply = () => ({ status: 200, body: sse('A hash table keeps buckets [1]. Lookups are O(1) on average [2]. Not real [9].\n\n<img src=x onerror="window.__xss=1">\n\n- one\n- **two**') });
  await page.fill('#cx-text', 'explain how hash tables resolve collisions and why resizing matters');
  await page.press('#cx-text', 'Enter');
  await page.waitForSelector('.tn-prov.gen');
  const c1 = calls[calls.length - 1], sys1 = c1.body.system.map(b => b.text).join('\n');
  if (!/SOURCES \(from the Learners Room library\):\n\[1\] /.test(sys1)) bad.push('the retrieved passages were not sent as numbered sources');
  if (!/You are Tony/.test(sys1)) bad.push('Tony\'s persona is not in the system prompt');
  const gen = page.locator('.cx-m.ai').last();
  if (await page.evaluate(() => window.__xss)) bad.push('HTML in a reply ran');
  if (!(await gen.innerHTML()).includes('&lt;img')) bad.push('HTML in a reply was not escaped');
  /* glossary passages have no page to open, so their citation stays plain text */
  const openable = [1, 2].filter(n => { const line = (sys1.match(new RegExp('^\\[' + n + '\\] .*$', 'm')) || [''])[0]; return line && !/glossary,/.test(line); }).length;
  const cites = await gen.locator('.cx-ref.tn-cite').count();
  if (cites !== openable) bad.push(`citations [1] and [2] should give ${openable} links and [9] should be dropped: got ${cites}`);
  if ((await gen.innerText()).includes('[9]')) bad.push('a citation to a passage that does not exist was kept');
  if (!/with your key/.test(await gen.locator('.tn-prov').innerText())) bad.push('the generated answer does not say which model wrote it');
  // the same question again comes from this browser's cache, labelled
  const before = calls.length;
  await page.fill('#cx-text', 'explain how hash tables resolve collisions and why resizing matters');
  await page.press('#cx-text', 'Enter');
  await page.waitForSelector('.tn-prov:has-text("saved answer")');
  if (calls.length !== before) bad.push('a cached answer still called the API');
  // the student's code is fenced as data in the coding mentor
  await page.evaluate(() => window.LR_TONY.askAbout('i150', 'pair-for-target'));
  await page.waitForSelector('.cx-chip.on');
  reply = () => ({ status: 200, body: sse('Look at what you return on line 2.') });
  await page.fill('#cx-text', 'why does my code fail?'); await page.press('#cx-text', 'Enter');
  await page.waitForSelector('.cx-m.ai:has-text("line 2")');
  const s3 = calls[calls.length - 1].body.system.map(b => b.text).join('\n');
  if (!/STUDENT_CODE \(python\):\n<<<\n[\s\S]*# my attempt/.test(s3)) bad.push('the learner\'s code was not sent fenced as data');
  if (/Reference Python solution/.test(s3)) bad.push('the reference solution was sent although the learner did not ask for it');
  // a failed run handed over by the problem page: the failing case is shown, and its code is what Tony reads
  await page.evaluate(() => window.LR_TONY.askAbout('i150', 'pair-for-target', { code: 'def f(a, t):\n    return [0, 0]  # failed version', lang: 'py', input: '[2, 7], 9', expected: '[0, 1]', actual: '[0, 0]', step: 'step 3: i=1' }));
  await page.waitForSelector('.cx-m.ai:has-text("step 3: i=1")');
  reply = () => ({ status: 200, body: sse('Trace what happens when i is 1.') });
  await page.fill('#cx-text', 'what went wrong?'); await page.press('#cx-text', 'Enter');
  await page.waitForSelector('.cx-m.ai:has-text("i is 1")');
  const s4 = calls[calls.length - 1].body.system.map(b => b.text).join('\n');
  if (!/STUDENT_CODE \(python, the version that failed\):\n<<<\n[\s\S]*failed version/.test(s4) || !/expected \[0, 1\], got \[0, 0\]; the trace first differs at step 3: i=1/.test(s4)) bad.push('the failed run from the problem page did not reach Tony');
  if (/# my attempt/.test(s4)) bad.push('the saved code was sent next to the failed version');
  // an error is an error
  reply = () => ({ status: 429, body: JSON.stringify({ type: 'error', error: { type: 'rate_limit_error', message: 'Number of requests has exceeded your rate limit' } }) });
  await page.fill('#cx-text', 'and what about the complexity of a nested loop version?'); await page.press('#cx-text', 'Enter');
  await page.waitForSelector('.cx-m.ai .cx-note:has-text("rate")', { timeout: 20000 });
  if (await page.locator('.tn-prov.gen + p:has-text("exceeded")').count()) bad.push('an error was shown as a reply');

  // 8. coding mock interview: on its own page now, the Interview tab, with DSA as the topic
  reply = () => ({ status: 200, body: sse('Hi, I am your interviewer. Have a read of the problem and tell me your first thoughts.') });
  await page.click('.modes [data-mode="interview"]');
  await page.click('[data-iqt="dsa"]');
  await page.click('[data-iqv="mock"]');
  if (await page.evaluate(() => window.LR_COACH.state.ivSetup.kind) !== 'coding') bad.push('the DSA topic did not set up a coding interview');
  await page.click('[data-opt="level"][data-val="Easy"]');
  await page.click('[data-opt="topic"][data-val="arrays"]');
  await page.click('[data-opt="mins"][data-val="20"]');
  await page.click('#cx-start');
  await page.waitForSelector('.cx-m.ai:not(.live):has-text("first thoughts")');
  const live = await page.evaluate(() => JSON.parse(localStorage.getItem('lr.cx.live')));
  const prob = await page.evaluate(id => window.LR_I150.problems.find(p => p.id === id), live.ref);
  if (!prob || prob.level !== 'Easy' || prob.topic !== 'arrays') bad.push('the interview problem does not match the choices: ' + live.ref);
  const brief = calls[calls.length - 1].body.system.map(b => b.text).join('\n');
  if (!brief.includes(prob.story)) bad.push('the interviewer was not given the real problem');
  await page.fill('#cx-code', prob.py);
  if (JUDGE) {
    await page.click('#cx-runall');
    await page.waitForFunction(() => /pass/.test(document.querySelector('#cx-runout').textContent), null, { timeout: 120000 });
    const ro = await page.locator('#cx-runout').innerText();
    if (!new RegExp(`${prob.tests.length} of ${prob.tests.length} tests pass`).test(ro)) bad.push('the reference solution did not pass in the interview: ' + ro);
  }
  reply = () => ({ status: 200, body: sse('Good. What is the complexity?') });
  await page.fill('#cx-text', 'I keep a running value and walk once.');
  await page.press('#cx-text', 'Enter');
  await page.waitForSelector('.cx-m.ai:not(.live):has-text("complexity?")');
  const c5 = calls[calls.length - 1], last = c5.body.messages[c5.body.messages.length - 1];
  const lastText = last.content.map(b => b.text).join('\n');
  if (!/^\[0:\d\d of 20:00\]/.test(lastText)) bad.push('the elapsed time was not sent');
  if (!lastText.includes(prob.py.split('\n')[0])) bad.push('the candidate code was not sent');
  if (JUDGE && !/ran the code on the site's judge: \d+ of \d+ tests pass/.test(lastText)) bad.push('the real test run was not sent');
  if (last.content.some(b => 'ctx' in b)) bad.push('internal fields leaked into the request');
  if (c5.body.output_config.effort !== 'low') bad.push('interviewer turns should use low effort');
  if (!await page.locator('.cx-m.me:has-text("I keep a running value")').count()) bad.push('the candidate message is not shown');
  // finish: a structured scorecard
  const card = { verdict: 'Hire', summary: 'Clear and correct.', dimensions: [
      { name: 'Problem understanding', score: 3, evidence: 'Restated the task.' }, { name: 'Approach and algorithm', score: 4, evidence: 'Single pass.' },
      { name: 'Code correctness', score: 4, evidence: 'All tests passed.' }, { name: 'Complexity analysis', score: 0, evidence: 'Not discussed.' },
      { name: 'Testing and edge cases', score: 2, evidence: 'Did not test empty input.' }, { name: 'Communication', score: 3, evidence: 'Explained steps.' },
      { name: 'Made up dimension', score: 4, evidence: 'x' } ],
    strengths: ['Fast to a working answer'], improvements: ['State complexity before coding'],
    next: [{ kind: 'dsa', ref: 'big-o', why: 'Complexity practice' }, { kind: 'i150', ref: 'invented-problem', why: 'x' }] };
  let sawFormat = null;
  reply = body => { sawFormat = body.output_config; return { status: 200, body: sse(JSON.stringify(card)) }; };
  await page.click('#cx-finish');
  await page.waitForSelector('.cx-rep');
  if (!(sawFormat && sawFormat.format && sawFormat.format.type === 'json_schema' && sawFormat.effort === 'high')) bad.push('the scorecard was not requested as structured output at high effort');
  const fb = calls[calls.length - 1].body.messages[0].content;
  if (!fb.includes('I keep a running value')) bad.push('the transcript was not sent for feedback');
  if (await page.locator('.cx-dim').count() !== 6) bad.push('dimensions not filtered to the real six: ' + await page.locator('.cx-dim').count());
  if (!await page.locator('.cx-dim:has-text("Complexity analysis") .cx-score em:has-text("Not enough evidence")').count()) bad.push('a 0 score should read "not enough evidence"');
  const hasBigO = await page.evaluate(() => !!window.LR_COACH.ref('dsa', 'big-o'));
  if (await page.locator('.cx-next .cx-ref').count() !== (hasBigO ? 1 : 0)) bad.push('next steps should keep only real content');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('lr.coach.iv') || '[]'));
  const liveAfter = await page.evaluate(() => JSON.parse(localStorage.getItem('lr.cx.live') || 'null'));
  if (saved.length !== 1 || saved[0].verdict !== 'Hire' || liveAfter) bad.push('the scorecard was not saved, or the live interview was not cleared');
  // an "interview" task on My Plan counts the coach interview as done
  const counted = await page.evaluate(() => window.LR_COACH.planCounts({ kind: 'interview', date: window.LR_PLAN.pd.today() }));
  if (!counted) bad.push('My Plan did not count the coach interview');

  // 9. layouts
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
  // removing the key
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.click('#tn-key'); await page.click('#cx-kdel');
  if (await page.evaluate(() => localStorage.getItem('lr.ai.key'))) bad.push('the key was not removed');

  errors.forEach(e => bad.push('page error: ' + e));
  await browser.close();
  if (bad.length) { console.log(bad.map(b => 'FAIL ' + b).join('\n')); process.exit(1); }
  console.log(`tony: ${kbSize} knowledge passages, search hit@1 ${hit1.toFixed(2)} recall@3 ${rec3.toFixed(2)} on ${ev.length} labelled questions, ${calls.length} API calls checked${JUDGE ? ', code judged with real Pyodide' : ' (set PYODIDE_DIR, or run in CI, to also judge code)'}; all checks pass`);
})();
