// The LLM page's extra tabs (#/llms/interview, later Practice and Playground). Checks:
//   1. the tab bar shows only tabs whose code exists, and each tab has its own address that reloads to it,
//   2. Interview prep lists every question, filters by level and area, reveals a strong answer, keeps the learner's
//      answer, ticks and rating, and a lesson link opens that lesson,
//   3. the same questions are the "LLMs" topic of the Interview section and share the learner's progress,
//   4. phone width: nothing overflows sideways.
// Set SHOTS=dir to save screenshots.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
const SHOTS = process.env.SHOTS;
let fails = 0;
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails++; };

async function site(browser, opts) {
  const ctx = await browser.newContext(opts);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
  await ctx.route('http://lr.test/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: html }));
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  return { ctx, page, errors };
}

(async () => {
  const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  const { page, errors } = await site(browser, { viewport: { width: 1440, height: 900 }, deviceScaleFactor: SHOTS ? 2 : 1 });
  await page.goto('http://lr.test/#/llms');
  await page.waitForSelector('#llms .ds-mods');

  // 1
  const tabs = await page.$$eval('#llms [data-lmtab]', b => b.map(x => x.dataset.lmtab));
  ok(tabs[0] === 'learn' && tabs.includes('interview'), `the tab bar shows Learn and Interview prep (${tabs.join(', ')})`);
  await page.click('#llms [data-lmtab="interview"]');
  await page.waitForSelector('#lm-root .sqi-q');
  ok(await page.evaluate(() => location.hash === '#/llms/interview'), 'Interview prep has its own address');
  await page.reload();
  await page.waitForSelector('#lm-root .sqi-q');
  ok(await page.$eval('#llms [data-lmtab="interview"]', b => b.getAttribute('aria-selected') === 'true'), 'reloading #/llms/interview opens the tab again');

  // 2
  const ids = await page.evaluate(() => LR_LLM_INTERVIEW.ids());
  const shown = await page.$$eval('#lm-root .sqi-q', x => x.length);
  ok(ids.length >= 100 && shown === ids.length, `every question is listed (${shown} of ${ids.length})`);
  await page.click('#lm-root [data-lmilv="Senior"]');
  const lv = await page.$$eval('#lm-root .sqi-q .sqp-lv', x => [...new Set(x.map(e => e.textContent))]);
  ok(lv.length === 1 && lv[0] === 'Senior', 'the level filter keeps only senior questions');
  await page.click('#lm-root [data-lmilv="all"]');
  await page.click('#lm-root [data-lmiarea="RAG"]');
  const areas = await page.$$eval('#lm-root .sqi-g h2', x => x.map(e => e.firstChild.textContent.trim()));
  ok(areas.length === 1 && areas[0] === 'RAG', 'the area filter keeps one area');
  await page.click('#lm-root [data-lmiarea="all"]');
  const q = ids[0];
  await page.click(`#lm-root [data-lmiopen="${q}"]`);
  await page.fill(`#lm-root [data-lmians="${q}"]`, 'Text is cut into tokens, each token is a number.');
  await page.$eval(`#lm-root [data-lmians="${q}"]`, t => t.dispatchEvent(new Event('change')));
  await page.click(`#lm-root [data-lmishow="${q}"]`);
  ok(await page.isVisible(`#lmi-${q} .sqi-a`) && (await page.$$(`#lmi-${q} .sqi-pts input`)).length >= 3, 'Show a strong answer reveals the answer and its points');
  ok(await page.$eval(`#lm-root [data-lmians="${q}"]`, t => t.value.startsWith('Text is cut')), 'the learner\'s answer stays after the reveal');
  await page.check(`#lmi-${q} .sqi-pts input >> nth=0`);
  await page.click(`#lmi-${q} [data-lmirate][data-r="good"]`);
  const st = await page.evaluate(id => ({ a: JSON.parse(localStorage.getItem('lr.iq.ans'))[id], r: JSON.parse(localStorage.getItem('lr.iq.rate'))[id] }), q);
  ok(st.a && st.a.t && st.a.shown && st.a.ticks.length === 1 && st.r.r === 'good', 'answer, ticks and rating are saved');
  ok((await page.textContent('#lm-root .sqp-lede')).includes('1 of 1 rated'), 'the summary counts the rating');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'llm-interview.png') });
  const see = await page.$eval(`#lmi-${q} [data-lmisee]`, b => b.dataset.lmisee);
  await page.click(`#lmi-${q} [data-lmisee]`);
  await page.waitForSelector('#lm-player .nq-canvas');
  ok(await page.evaluate(id => LR_LLM.state.id === id && location.hash.startsWith('#/llms/' + id), see), `the lesson link opens ${see}`);

  // 3
  await page.evaluate(() => { location.hash = '#/interview/llm'; });
  await page.waitForTimeout(600);
  const iq = await page.evaluate(() => { const v = [...document.querySelectorAll('section')].find(s => s.offsetParent && /interview/i.test(s.id)); return v ? { id: v.id, text: v.textContent } : null; });
  ok(iq && iq.text.includes('LLMs'), `the Interview section has an LLMs topic (${iq && iq.id})`);
  ok(iq && /1 of \d+ practised/.test(iq.text), 'the LLMs topic shows the progress saved on the LLM page');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'interview-llm.png') });

  // 4
  const s = await site(browser, { viewport: { width: 375, height: 800 }, isMobile: true });
  await s.page.goto('http://lr.test/#/llms/interview');
  await s.page.waitForSelector('#lm-root .sqi-q');
  await s.page.click(`#lm-root [data-lmiopen="${ids[5]}"]`);
  await s.page.click(`#lm-root [data-lmishow="${ids[5]}"]`);
  const over = await s.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  ok(over <= 1, `phone: nothing overflows sideways (${over}px)`);
  if (SHOTS) await s.page.screenshot({ path: path.join(SHOTS, 'llm-interview-phone.png') });
  ok(!errors.length && !s.errors.length, 'no page errors' + (errors.length || s.errors.length ? ': ' + [...errors, ...s.errors].join(' | ') : ''));
  await browser.close();
  process.exit(fails ? 1 : 0);
})();
