// Checks the AI Engineering Coach in a real browser. The Anthropic API is replaced by a scripted stand-in for THIS TEST
// ONLY (the page itself always calls the real API through the official SDK in assets/vendor). The test checks:
//   1. without a key the Coach says so and sends nothing; the settings page checks a key with Anthropic before saving it,
//      keeps it out of account sync, and removes it again,
//   2. Ask streams a reply through the SDK with the right model, effort, fallback and prompt caching, sends the learner's
//      real progress only when sharing is on, renders Markdown safely, and turns catalog links into working buttons
//      (links to IDs that do not exist stay plain text),
//   3. an API error is shown as an error, never as a reply, and the learner's message goes back into the composer,
//   4. "Ask the Coach" on an Important 150 problem brings the problem and the learner's code; on an architecture
//      challenge it brings the learner's own design and the real results of its last test run,
//   5. a coding mock interview (on the Interview page, DSA topic) sends the candidate's code and REAL judge results (Pyodide from PYODIDE_DIR or, in CI, the CDN),
//      and finishing writes a scorecard from a structured reply, saved in lr.coach.iv and counted by My Plan,
//   6. the study plan keeps only content that exists and puts it at the front of My Plan, where it persists,
//   7. phone and dark layouts do not scroll sideways, and nothing throws.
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
  await page.goto('https://lr.test/#/coach');
  await page.waitForSelector('.cx-connect');

  // 1. no key: nothing is sent, the settings open
  await page.fill('#cx-text', 'hello');
  await page.press('#cx-text', 'Enter');
  await page.waitForSelector('#cx-keyf');
  if (calls.length) bad.push('a message was sent without a key');
  await page.fill('#cx-key', 'not-a-key'); await page.click('#cx-ksave');
  if (!/start with sk-ant-/.test(await page.locator('#cx-kres').innerText())) bad.push('a malformed key was not flagged');
  await page.fill('#cx-key', 'sk-ant-wrong'); await page.click('#cx-ksave');
  await page.waitForSelector('#cx-kres.bad:has-text("not saved")');
  if (await page.evaluate(() => localStorage.getItem('lr.ai.key'))) bad.push('a rejected key was saved');
  await page.fill('#cx-key', KEY); await page.click('#cx-ksave');
  await page.waitForSelector('#cx-kres.good');
  await page.waitForSelector('.cx-hello');
  // the real sync pattern, read from 10-auth.js, so a key added to it later is checked too
  const src10 = fs.readFileSync(path.join(ROOT, 'src', 'js', '10-auth.js'), 'utf8');
  const m = src10.match(/const SYNC = \/(.+)\/;/);
  if (!m) bad.push('the sync pattern in 10-auth.js was not found: re-check that lr.ai.key stays out');
  else {
    const SYNC = new RegExp(m[1]);
    if (SYNC.test('lr.ai.key')) bad.push('the API key would be synced to the account');
    if (!SYNC.test('lr.coach.chat')) bad.push('the sync pattern no longer carries the coach history');
  }

  // 2. Ask: a streamed reply with links, code and an attempted injection
  reply = () => ({ status: 200, body: sse('Use a hash map. See [Two prices](lr:i150/pair-for-target) and [nothing](lr:i150/no-such-id).\n\n```python\nseen = {}\n```\n\n<img src=x onerror="window.__xss=1">\n\n- one\n- **two**') });
  await page.fill('#cx-text', 'How do I find two numbers that add up to a target?');
  await page.press('#cx-text', 'Enter');
  await page.waitForSelector('.cx-m.ai:not(.live) .cx-code');
  const c1 = calls[calls.length - 1];
  if (c1.body.model !== 'claude-opus-5-5') bad.push('default model is ' + c1.body.model);
  if (!c1.body.stream) bad.push('the reply is not streamed');
  if (!(c1.body.output_config && c1.body.output_config.effort === 'medium')) bad.push('effort not set');
  if (c1.body.fallbacks !== 'default' || !/server-side-fallback-2026-07-01/.test(c1.headers['anthropic-beta'] || '')) bad.push('refusal fallback not requested');
  if (authOf({ headers: () => c1.headers }) !== KEY) bad.push('the key was not sent to Anthropic');
  const sys = c1.body.system.map(b => b.text).join('\n');
  if (!(c1.body.system[0].cache_control && /Site catalog/.test(c1.body.system[0].text))) bad.push('the catalog is not in a cached system block');
  if (!/Important 150: 0 of 150 solved/.test(sys)) bad.push('the progress summary was not sent while sharing is on');
  const ai = page.locator('.cx-m.ai').last();
  if (await page.evaluate(() => window.__xss)) bad.push('HTML in a reply ran');
  if (!(await ai.innerHTML()).includes('&lt;img')) bad.push('HTML in a reply was not escaped');
  if (await ai.locator('.cx-ref').count() !== 1) bad.push('expected exactly one working catalog link (the invented ID must stay text)');
  if (await ai.locator('li b').count() !== 1) bad.push('list or bold not rendered');
  // sharing off: no progress in the next request; the conversation so far goes with it
  await page.click('#cx-share');
  reply = () => ({ status: 200, body: sse('Second answer.') });
  await page.fill('#cx-text', 'And the complexity?'); await page.press('#cx-text', 'Enter');
  await page.waitForSelector('.cx-m.ai:not(.live):has-text("Second answer.")');
  const c2 = calls[calls.length - 1];
  if (/Important 150: \d+ of 150 solved/.test(c2.body.system.map(b => b.text).join('\n'))) bad.push('progress was sent with sharing off');
  if (c2.body.messages.length !== 3 || c2.body.messages[1].role !== 'assistant') bad.push('the conversation history was not sent: ' + c2.body.messages.length);
  if (!await page.locator('.cx-list .cx-li.on').count()) bad.push('the conversation is not listed');
  // the link opens the real problem
  await page.locator('.cx-m.ai .cx-ref').first().click();
  await page.waitForSelector('.ix-doc');   // a problem not tried yet opens on its Problem mode
  await page.click('#ix-go');
  await page.waitForSelector('#ix-code');
  if (!/#\/dsa\/150\/pair-for-target/.test(page.url())) bad.push('the link did not open the problem: ' + page.url());

  // 4. Ask the Coach from the problem page
  await page.fill('#ix-code', 'def pair_sum(nums, target):\n    return [-1, -1]  # my attempt\n');
  await page.click('#cx-ask-p');
  await page.waitForSelector('.cx-chip.on');
  reply = () => ({ status: 200, body: sse('Look at what you return.') });
  await page.click('.cx-start >> nth=0');
  await page.waitForSelector('.cx-m.ai:not(.live):has-text("Look at what you return.")');
  const c3 = calls[calls.length - 1], s3 = c3.body.system.map(b => b.text).join('\n');
  if (!s3.includes('# my attempt') || !s3.includes('Important 150 #')) bad.push('the problem and the learner\'s code were not attached');

  // 4b. Ask the Coach from an architecture challenge brings the learner's own design and its real test results
  await page.evaluate(() => { location.hash = '#/build/c/url-shortener'; });
  await page.waitForSelector('#ch-coach');
  await page.evaluate(() => { const C = window.LR_CH.by['url-shortener'], d = C.bad[0]; window.LR_BUILD.open({ nodes: d.nodes.map(n => Object.assign({}, n)), edges: d.edges.map(e => [...e]), rps: C.traffic.rps, reads: C.traffic.reads }, 'test'); });
  await page.click('#ch-run'); await page.waitForFunction(() => !window.LR_CH.state.chBusy && document.querySelector('.ch-sum'), null, { timeout: 90000 });
  const mine = await page.evaluate(() => { const E = window.LR_CH.state.chRes.E, f = E.checks.find(c => !c.pass); return { ids: window.LR_CH.state.B.nodes.map(n => n.id), f: f.label, m: window.LR_CH_ENGINE.fmt(f.metric, f.measured), passed: E.passed, total: E.total }; });
  await page.click('#ch-coach');
  await page.waitForSelector('.cx-chip.on');
  if (!(await page.$eval('.cx-chip.on', e => e.textContent)).includes('your design')) bad.push('the design chip is missing');
  const starts = await page.$$eval('.cx-start', bs => bs.map(b => b.textContent));
  if (!starts[0].includes(mine.f)) bad.push('the first starter does not name the failing test: ' + starts[0]);
  reply = () => ({ status: 200, body: sse('Your app server is the bottleneck. Try [the challenge](lr:build/url-shortener) again after one change.') });
  await page.click('.cx-start >> nth=0');
  await page.waitForSelector('.cx-m.ai:not(.live):has-text("bottleneck")');
  const s4 = calls[calls.length - 1].body.system.map(b => b.text).join('\n');
  if (!s4.includes('The architecture the learner is building') || !mine.ids.every(id => s4.includes('- ' + id + ':'))) bad.push('the learner\'s parts were not sent to the coach');
  if (!s4.includes(`Test results (${mine.passed} of ${mine.total} pass)`) || !s4.includes(`FAIL ${mine.f}`) || !s4.includes('measured ' + mine.m)) bad.push('the real test results were not sent to the coach');
  if (!s4.includes('lr:build/url-shortener |') && !s4.includes('url-shortener | ')) bad.push('challenges are not in the coach catalog');
  await page.click('.cx-m.ai .cx-ref[data-ref="build/url-shortener"]');
  await page.waitForFunction(() => location.hash === '#/build/c/url-shortener');
  await page.evaluate(() => { location.hash = '#/coach'; }); await page.waitForSelector('#cx-text');

  // 3. an error is an error
  reply = () => ({ status: 429, body: JSON.stringify({ type: 'error', error: { type: 'rate_limit_error', message: 'Number of requests has exceeded your rate limit' } }) });
  await page.fill('#cx-text', 'This one fails'); await page.press('#cx-text', 'Enter');
  await page.waitForSelector('.cx-err', { timeout: 20000 });
  if (await page.locator('.cx-m.ai:has-text("exceeded")').count()) bad.push('an error was shown as a reply');
  if (await page.inputValue('#cx-text') !== 'This one fails') bad.push('the failed message did not go back into the composer');

  // 5. coding mock interview: on its own page now, the Interview tab, with DSA as the topic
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

  // 6. study plan into My Plan
  await page.evaluate(() => {
    const X = window.LR_PLAN, T = X.pd.today();
    const P = { role: 'job', goals: ['interview'], topics: ['py', 'dsa'], level: 'some', mins: 60, days: [0, 1, 2, 3, 4, 5, 6], rest: [], start: T, target: X.pd.add(T, 90), tasks: [] };
    X.build(P); X.plan = P; X.save();
  });
  const ids = await page.evaluate(() => ({ i: window.LR_I150.problems[5].id }));
  reply = body => {
    const days = body.output_config.format.schema.properties.tasks.items.properties.day.enum;
    return { status: 200, body: sse(JSON.stringify({ headline: 'Arrays first', summary: 'You have not started arrays.', tasks: [
      { day: days[0], kind: 'i150', ref: ids.i, why: 'Start with arrays.' }, { day: days[1], kind: 'i150', ref: 'does-not-exist', why: 'x' } ] })) };
  };
  await page.click('.modes [data-mode="coach"]');
  if (await page.locator('[data-cv="interview"]').count()) bad.push('the Coach still has its own interview tab');
  await page.click('[data-cv="plan"]');
  await page.click('#cx-pgo');
  await page.waitForSelector('.cx-pres');
  if (await page.locator('.cx-ptasks li').count() !== 1) bad.push('the plan kept an item that does not exist');
  await page.click('#cx-padd');
  const pl = await page.evaluate(id => { const P = window.LR_PLAN.plan; const t = P.tasks.find(t => t.kind === 'i150' && t.ref === id); const first = P.tasks.filter(t => !t.done).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.ord - b.ord)[0]; return { t, first, stored: JSON.parse(localStorage.getItem('lr.plan')).tasks.some(x => x.ref === id) }; }, ids.i);
  if (!pl.t || pl.first.ref !== ids.i || !pl.stored) bad.push('the plan task is not first in My Plan, or did not persist');

  // 7. layouts
  await page.click('[data-cv="ask"]');
  for (const [w, h, theme] of [[390, 844, 'light'], [390, 844, 'dark'], [900, 800, 'dark']]) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
    for (const v of ['ask', 'plan']) {
      await page.click(`[data-cv="${v}"]`);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (sw > 1) bad.push(`${v} at ${w}px scrolls sideways by ${sw}px`);
    }
  }
  // settings: remove the key
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.click('#cx-conn'); await page.click('#cx-kdel');
  if (await page.evaluate(() => localStorage.getItem('lr.ai.key'))) bad.push('the key was not removed');

  errors.forEach(e => bad.push('page error: ' + e));
  await browser.close();
  if (bad.length) { console.log(bad.map(b => 'FAIL ' + b).join('\n')); process.exit(1); }
  console.log(`coach: ${calls.length} API calls checked${JUDGE ? ', interview code judged with real Pyodide' : ' (set PYODIDE_DIR, or run in CI, to also judge the interview code)'}; all checks pass`);
})();
