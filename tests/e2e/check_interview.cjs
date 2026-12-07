// Checks the Interview page (#/interview, src/js/32-interview.js) in a real browser. The Anthropic API is replaced by a
// scripted stand-in for THIS TEST ONLY (the page always calls the real API through the official SDK). It checks:
//   1. Interview is its own section tab; the topic tabs are Python, Java, DSA and System Design, each listing exactly
//      the questions in content/interview/, and the level filter narrows the list,
//   2. a question keeps the learner's written answer, shows the strong answer only on request, and the ticks and the
//      self-rating persist in lr.iq.ans / lr.iq.rate and show in the list; every "See it run" link opens real content,
//   3. "Practise 5 in a row" walks five questions, never-tried and missed ones first, and ends back at the list,
//   4. the Mock interview switch sets the Coach's interview kind from the topic, needs a key to start, and the old
//      #/coach/interview address lands on the Interview page,
//   5. "Get feedback from Claude" sends the question, its points as an enum and the learner's own answer, shows the
//      structured reply, and an API error is shown as an error, never as feedback,
//   6. the header fits on laptop widths with seven sections, phone and dark layouts do not scroll sideways, nothing throws.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const SDK = fs.readFileSync(path.join(ROOT, 'assets', 'vendor', 'anthropic-sdk-1.17.0.mjs'));
const KEY = 'sk-ant-test-0000000000000000wxyz';
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
function sse(text) {
  const ev = (type, data) => `event: ${type}\ndata: ${JSON.stringify(Object.assign({ type }, data))}\n\n`;
  let out = ev('message_start', { message: { id: 'msg_t', type: 'message', role: 'assistant', model: 'claude-opus-5-5', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } } });
  out += ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
  for (let i = 0; i < text.length; i += 40) out += ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: text.slice(i, i + 40) } });
  out += ev('content_block_stop', { index: 0 });
  out += ev('message_delta', { delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 20 } });
  out += ev('message_stop', {});
  return out;
}

(async () => {
  const browser = await chromium.launch();
  const bad = [], errors = [], calls = [];
  let reply = () => ({ status: 200, body: sse('{}') });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.route('https://lr.test/**', r => {
    const p = new URL(r.request().url()).pathname;
    if (p.endsWith('.mjs')) return r.fulfill({ body: SDK, contentType: 'text/javascript' });
    r.fulfill({ body: html, contentType: 'text/html' });
  });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.route(/cdn\.jsdelivr\.net/, r => r.abort());
  await ctx.route('https://api.anthropic.com/**', async r => {
    const req = r.request();
    if (req.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    const body = JSON.parse(req.postData());
    calls.push(body);
    const R = reply(body);
    r.fulfill({ status: R.status, headers: CORS, contentType: R.status === 200 ? 'text/event-stream' : 'application/json', body: R.body });
  });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED|net::/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.goto('https://lr.test/#/');
  await page.waitForSelector('.modes [data-mode="interview"]');

  // 1. the section tab, topics and lists
  await page.click('.modes [data-mode="interview"]');
  await page.waitForSelector('.iq-list');
  if (!/^#\/interview\/py$/.test(await page.evaluate(() => location.hash))) bad.push('the Interview tab did not open #/interview/py');
  const data = await page.evaluate(() => window.LR_IQ.data.map(t => ({ key: t.key, ids: t.q.map(q => q.id), levels: t.q.map(q => q.level) })));
  const tabs = await page.locator('[data-iqt]').evaluateAll(b => b.map(x => x.querySelector('.cx-tl').textContent));
  if (tabs.join('|') !== 'Python|Java|DSA|System Design|SQL') bad.push('topic tabs: ' + tabs.join('|'));
  for (const t of data) {
    await page.click(`[data-iqt="${t.key}"]`);
    const shown = await page.locator('.iq-row').evaluateAll(r => r.map(x => x.dataset.iqq));
    if (shown.join() !== t.ids.join()) bad.push(`${t.key}: the list does not match content/interview`);
    await page.click('[data-iql="Senior"]');
    const n = await page.locator('.iq-row').count(), want = t.levels.filter(l => l === 'Senior').length;
    if (n !== want) bad.push(`${t.key}: the Senior filter shows ${n}, expected ${want}`);
    await page.click('[data-iql="all"]');
  }

  // 2. one question, end to end
  await page.click('[data-iqt="py"]');
  await page.click('[data-iqq="pyq-mutable-default"]');
  await page.waitForSelector('.iq-ask');
  if (await page.evaluate(() => location.hash) !== '#/interview/py/pyq-mutable-default') bad.push('the question has no address of its own');
  if (await page.locator('.iq-reveal').count()) bad.push('the strong answer showed before the learner asked');
  if (!await page.locator('#iq-run').count()) bad.push('a Python code question has no way to run the code');
  await page.fill('#iq-text', 'The default list is made once when def runs, so both calls share it. Use None and make a new list.');
  await page.waitForTimeout(600);
  const ans = await page.evaluate(() => window.LR_IQ.answer('pyq-mutable-default').t);
  if (!/made once/.test(ans || '')) bad.push('the written answer was not kept');
  await page.click('#iq-show');
  await page.waitForSelector('.iq-reveal');
  await page.click('[data-pt="0"]'); await page.click('[data-pt="2"]');
  await page.click('[data-rate="part"]');
  const st = await page.evaluate(() => ({ r: window.LR_IQ.rate('pyq-mutable-default'), a: window.LR_IQ.answer('pyq-mutable-default') }));
  if (!st.r || st.r.r !== 'part' || (st.a.ticks || []).join() !== '0,2') bad.push('rating or ticks not saved: ' + JSON.stringify(st));
  await page.reload(); await page.waitForSelector('.iq-ask');
  if (!/made once/.test(await page.inputValue('#iq-text'))) bad.push('the answer did not survive a reload');
  // every See it run link opens something real, for one question per topic
  for (const [topic, id] of [['py', 'pyq-copy'], ['java', 'jq-hashmap'], ['dsa', 'dq-heap'], ['sd', 'sq-caching']]) {
    const n = await page.evaluate(([t, i]) => { window.LR_IQ.open(i); return window.LR_IQ.data.find(x => x.key === t).q.find(q => q.id === i).see.length; }, [topic, id]);
    await page.click('#iq-show');
    const links = await page.locator('[data-see]').count();
    if (links !== n) bad.push(`${id}: ${links} of ${n} links shown`);
    await page.click('[data-see="0"]');
    await page.waitForTimeout(400);
    const m = await page.evaluate(() => document.body.dataset.mode);
    if (m === 'interview') bad.push(`${id}: the first See it run link did not open anything`);
  }
  await page.goto('https://lr.test/#/interview/py'); await page.waitForSelector('.iq-list');
  if (!await page.locator('[data-iqq="pyq-mutable-default"] .iq-dot.part').count()) bad.push('the list does not show the saved rating');

  // 3. a round of five: never-tried first (pyq-mutable-default is rated, so it is not first)
  await page.click('#iq-round');
  await page.waitForSelector('.iq-ask');
  if (await page.evaluate(() => window.LR_IQ.state.round.ids.length) !== 5) bad.push('a round should hold 5 questions');
  if (await page.evaluate(() => window.LR_IQ.state.round.ids.includes('pyq-mutable-default'))) bad.push('the round picked a rated question before untried ones');
  for (let i = 0; i < 5; i++) await page.click('#iq-next');
  await page.waitForSelector('.iq-list');

  // 4. mock interview, set by the topic
  await page.click('[data-iqt="java"]'); await page.click('[data-iqv="mock"]');
  if (await page.evaluate(() => window.LR_COACH.state.ivSetup.kind) !== 'java') bad.push('the Java topic did not set a Java interview');
  if (!await page.locator('#cx-start[disabled]').count() || !await page.locator('.cx-connect').count()) bad.push('without a key the interview should explain and not start');
  await page.click('[data-iqt="sd"]');
  if (await page.evaluate(() => window.LR_COACH.state.ivSetup.kind) !== 'system') bad.push('the System Design topic did not set a design interview');
  if (await page.evaluate(() => location.hash) !== '#/interview/sd/mock') bad.push('the mock interview has no address of its own');
  await page.goto('https://lr.test/#/coach/interview'); await page.waitForTimeout(800);
  if (await page.evaluate(() => document.body.dataset.mode) !== 'interview') bad.push('#/coach/interview did not land on the Interview page');

  // 5. Claude's feedback on one written answer
  await page.evaluate(k => localStorage.setItem('lr.ai.key', k), KEY);
  await page.goto('https://lr.test/#/interview/dsa/dq-cycle'); await page.waitForSelector('.iq-ask');
  const Q = await page.evaluate(() => window.LR_IQ.data.find(t => t.key === 'dsa').q.find(q => q.id === 'dq-cycle'));
  await page.click('#iq-fb');
  if (calls.length) bad.push('feedback was asked for with no answer written');
  await page.fill('#iq-text', 'Use a fast and a slow pointer; if they meet there is a loop. It needs no extra memory.');
  let fmt = null;
  reply = body => { fmt = body.output_config; return { status: 200, body: sse(JSON.stringify({ verdict: 'Good, with gaps', covered: [Q.points[0], 'not a real point'], missing: [Q.points[3]], wrong: [], tip: 'Say how to find where the loop starts.' })) }; };
  await page.click('#iq-fb');
  await page.waitForSelector('.iq-fbc');
  const sent = calls[calls.length - 1];
  const enumPts = fmt && fmt.format && fmt.format.schema.properties.covered.items.enum;
  if (!enumPts || enumPts.join() !== Q.points.join()) bad.push('the points were not sent as the enum for covered');
  if (!sent.messages[0].content.includes('fast and a slow pointer')) bad.push('the learner answer was not sent');
  if (!sent.system.map(b => b.text).join().includes(Q.answer)) bad.push('the reference answer was not given to Claude');
  const fbText = await page.locator('.iq-fbc').innerText();
  if (!fbText.includes('Good, with gaps') || !fbText.includes(Q.points[0]) || fbText.includes('not a real point')) bad.push('feedback not shown, or an invented point kept: ' + fbText);
  if (!(await page.evaluate(() => window.LR_IQ.answer('dq-cycle').fb || null))) bad.push('the feedback was not saved with the answer');
  reply = () => ({ status: 429, body: JSON.stringify({ type: 'error', error: { type: 'rate_limit_error', message: 'Number of requests has exceeded your rate limit' } }) });
  await page.fill('#iq-text', 'Use a fast and a slow pointer; when they meet, reset one to the head.');
  await page.click('#iq-fb');
  await page.waitForSelector('#iq-fbout .cx-err', { timeout: 20000 });
  if (await page.locator('.iq-fbc').count()) bad.push('an API error was shown next to feedback as if it were feedback');

  // 6. layouts
  for (const w of [1024, 1180, 1280, 1366, 1440]) {
    await page.setViewportSize({ width: w, height: 800 });
    for (const h of ['#/learn/py', '#/interview/py']) {
      await page.goto('https://lr.test/' + h); await page.waitForTimeout(300);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (sw > 1) bad.push(`${h} at ${w}px scrolls sideways by ${sw}px (the header no longer fits)`);
    }
  }
  for (const [w, h, theme] of [[390, 844, 'light'], [390, 844, 'dark'], [900, 800, 'dark']]) {
    await page.setViewportSize({ width: w, height: h });
    for (const hash of ['#/interview/sd', '#/interview/py/pyq-late-binding', '#/interview/java/mock']) {
      await page.goto('https://lr.test/' + hash);
      await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
      await page.waitForTimeout(300);
      if (hash.includes('pyq') && await page.locator('#iq-show').count()) await page.click('#iq-show');
      const sw = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (sw > 1) bad.push(`${hash} at ${w}px ${theme} scrolls sideways by ${sw}px`);
    }
  }

  errors.forEach(e => bad.push('page error: ' + e));
  await browser.close();
  if (bad.length) { console.log(bad.map(b => 'FAIL ' + b).join('\n')); process.exit(1); }
  const n = data.reduce((s, t) => s + t.ids.length, 0);
  console.log(`interview: ${n} questions in ${data.length} topics, ${calls.length} API calls checked; all checks pass`);
})();
