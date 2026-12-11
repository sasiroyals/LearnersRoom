// The ML page's Interview prep tab (#/learnml/interview, src/js/52-ml-9c-interview.js) and the ML topic of the
// Interview section (#/interview/ml). Checks:
//   1. the ML page has an Interview prep tab with its own address, which survives a reload,
//   2. every question is listed; the level and area filters work; a question opens, keeps the learner's answer,
//      reveals the strong answer with its points; ticks and the rating are saved and counted,
//   3. a lesson link opens that ML lesson, an exercise link opens that exercise,
//   4. the Interview section has an ML topic with the same questions and the progress saved on the ML page,
//   5. Tony's knowledge base has the ML lessons, exercises and questions, and finds them (both spellings),
//   6. phone: no sideways scroll; no page errors.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

let fails = 0;
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails++; };
async function site(browser, opts) {
  const ctx = await browser.newContext(opts);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
  await require('./lib/site.cjs').routeSite(ctx, 'https://lr.test');
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  return { page, errors };
}

const { loadAll } = require('./lib/site.cjs');
(async () => {
  const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  const { page, errors } = await site(browser, { viewport: { width: 1440, height: 900 } });
  // 1
  await page.goto('https://lr.test/#/learnml');
  await page.waitForSelector('#learnml [data-tab="interview"]');
  const tabs = await page.$$eval('#learnml .ds-tabs [data-tab]', b => b.map(x => x.dataset.tab));
  ok(tabs.join() === 'learn,play,practice,interview', `the tab bar shows Learn, Playground, Exercises and Interview prep (${tabs.join(', ')})`);
  await page.click('#learnml [data-tab="interview"]');
  await page.waitForSelector('#ml-root .sqi-q');
  ok(page.url().endsWith('#/learnml/interview'), 'Interview prep has its own address');
  await page.reload();
  await page.waitForSelector('#ml-root .sqi-q');
  ok(await page.$eval('#learnml [data-tab="interview"]', b => b.getAttribute('aria-selected') === 'true'), 'reloading #/learnml/interview opens the tab again');
  // 2
  const ids = await page.evaluate(() => LR_ML_INTERVIEW.ids());
  ok(ids.length >= 100 && await page.$$eval('#ml-root .sqi-q', x => x.length) === ids.length, `every question is listed (${ids.length})`);
  await page.click('#ml-root [data-mlilv="Senior"]');
  const lv = await page.$$eval('#ml-root .sqi-q .sqp-lv', x => [...new Set(x.map(e => e.textContent))]);
  ok(lv.length === 1 && lv[0] === 'Senior', 'the level filter keeps only senior questions');
  await page.click('#ml-root [data-mlilv="all"]');
  await page.click('#ml-root [data-mliarea="Evaluation"]');
  const areas = await page.$$eval('#ml-root .sqi-g h2', x => x.map(e => e.firstChild.textContent.trim()));
  ok(areas.length === 1 && areas[0] === 'Evaluation', 'the area filter keeps one area');
  await page.click('#ml-root [data-mliarea="all"]');
  const q = 'mli-overfitting';
  await page.click(`#ml-root [data-mliopen="${q}"]`);
  await page.fill(`#ml-root [data-mlians="${q}"]`, 'It learns the noise: training score high, validation low.');
  await page.$eval(`#ml-root [data-mlians="${q}"]`, t => t.dispatchEvent(new Event('change')));
  await page.click(`#ml-root [data-mlishow="${q}"]`);
  ok(await page.isVisible(`#mli-${q} .sqi-a`) && (await page.$$(`#mli-${q} .sqi-pts input`)).length >= 3, 'Show a strong answer reveals the answer and its points');
  ok(await page.$eval(`#ml-root [data-mlians="${q}"]`, t => t.value.startsWith('It learns the noise')), 'the learner\'s answer stays after the reveal');
  await page.check(`#mli-${q} .sqi-pts input >> nth=0`);
  await page.click(`#mli-${q} [data-mlirate][data-r="good"]`);
  const st = await page.evaluate(id => ({ a: JSON.parse(localStorage.getItem('lr.iq.ans'))[id], r: JSON.parse(localStorage.getItem('lr.iq.rate'))[id] }), q);
  ok(st.a && st.a.t && st.a.shown && st.a.ticks.length === 1 && st.r.r === 'good', 'answer, ticks and rating are saved');
  ok((await page.textContent('#ml-root .sqp-lede')).includes('1 of 1 rated'), 'the summary counts the rating');
  // 3
  const refs = await page.$$eval(`#mli-${q} [data-mlisee]`, b => b.map(x => x.dataset.mlisee));
  ok(refs.some(r => r.startsWith('ml/')) && refs.some(r => r.startsWith('mlx/')), `the answer links lessons and exercises (${refs.join(', ')})`);
  const les = refs.find(r => r.startsWith('ml/')).slice(3), ex = refs.find(r => r.startsWith('mlx/')).slice(4);
  await page.click(`#mli-${q} [data-mlisee="ml/${les}"]`);
  await page.waitForTimeout(500);
  ok(page.url().includes('#/learnml/' + les), `the lesson link opens ${les}`);
  await page.goto('https://lr.test/#/learnml/interview');
  await page.waitForSelector('#ml-root .sqi-q');
  if (!(await page.$(`#mli-${q}.open`))) await page.click(`#ml-root [data-mliopen="${q}"]`);
  await page.click(`#mli-${q} [data-mlisee="mlx/${ex}"]`);
  await page.waitForTimeout(500);
  ok(page.url().endsWith('#/learnml/practice/' + ex), `the exercise link opens ${ex}`);
  // 4
  await page.evaluate(() => { location.hash = '#/interview/ml'; });
  await page.waitForTimeout(700);
  const iq = await page.evaluate(() => { const v = [...document.querySelectorAll('section')].find(s => s.offsetParent && /interview/i.test(s.id)); return v ? v.textContent : ''; });
  ok(iq.includes('Machine Learning'), 'the Interview section has an ML topic');
  ok(/1 of \d+ practised/.test(iq), 'the ML topic shows the progress saved on the ML page');
  // 5
  await loadAll(page);   // the split build loads each track on first use; the checks below call several tracks' code
  const tk = await page.evaluate(() => { const K = LR_TONY_KB, docs = K.ready().docs, top = q => { const r = K.search(q, { k: 1 })[0]; return r ? (r.doc || r).ref : ''; };
    return { lessons: docs.filter(d => /^track\/ml-course:[a-z0-9-]+:idea$/.test(d.ref) && !/:(ch|code):/.test(d.ref)).length, ex: docs.filter(d => /^track\/ml-course:(ch|code):/.test(d.ref)).length,
      iq: docs.filter(d => d.kind === 'iq' && d.id.startsWith('mli-')).length,
      q: ['what is overfitting', 'how does the adam optimizer work', 'k means clustering', 'regularization lasso ridge', 'precision and recall'].map(top) }; });
  const nL = await page.evaluate(() => LR_ML.data.lessons.length), nX = await page.evaluate(() => LR_ML.data.challenges.length + LR_ML.data.code.length);
  ok(tk.lessons === nL && tk.ex === 2 * nX && tk.iq === ids.length, `Tony indexes every ML lesson (${tk.lessons}), exercise (${tk.ex / 2}) and interview question (${tk.iq})`);
  ok(tk.q.every(r => r.startsWith('track/ml-course:') || r.startsWith('iq/mli-')), `Tony's top answers to ML questions come from the ML module (${tk.q.join(', ')})`);
  // 6
  const phone = await site(browser, { viewport: { width: 390, height: 844 }, isMobile: true });
  await phone.page.goto('https://lr.test/#/learnml/interview');
  await phone.page.waitForSelector('#ml-root .sqi-q');
  await phone.page.click('#ml-root [data-mliopen="mli-kernel-trick"]');
  await phone.page.click('#ml-root [data-mlishow="mli-kernel-trick"]');
  ok(await phone.page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, 'phone: no sideways scroll');
  await phone.page.goto('https://lr.test/#/interview/ml');
  await phone.page.waitForTimeout(600);
  ok(await phone.page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, 'phone: the Interview section with the ML tab has no sideways scroll');
  const all = [...errors, ...phone.errors];
  ok(all.length === 0, 'no page errors' + (all.length ? ': ' + all.slice(0, 3).join(' | ') : ''));
  await browser.close();
  console.log(fails ? `${fails} check(s) failed` : 'all ML interview checks passed');
  process.exit(fails ? 1 : 0);
})();
