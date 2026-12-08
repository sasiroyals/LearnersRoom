// The LLM page's extra tabs (#/llms/play, #/llms/practice, #/llms/interview). Checks:
//   1. the tab bar shows only tabs whose code exists, and each tab has its own address that reloads to it,
//   2. Interview prep lists every question, filters by level and area, reveals a strong answer, keeps the learner's
//      answer, ticks and rating, and a lesson link opens that lesson,
//   3. the same questions are the "LLMs" topic of the Interview section and share the learner's progress,
//   4. Practice lists all 50 exercises by level, filters by kind, opens one at its own address, shows the rules, fails a
//      common mistake with the rule it missed, passes the reference answer and keeps it solved; in the browser every
//      exercise's reference answer passes and its common mistake fails,
//   5. Playground: the teaching model's odds follow the prompt and the sampling settings, attention is drawn, the model
//      writes on and stops at a full stop; the tokenizer cuts text and falls back to bytes with no merges; search ranks
//      passages and refuses an off-topic question; the MCP console's bookings change the shop until it is reset,
//   6. phone width: nothing overflows sideways.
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
  ok(tabs.join() === 'learn,play,practice,interview', `the tab bar shows Learn, Playground, Practice and Interview prep (${tabs.join(', ')})`);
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
  await page.evaluate(() => { location.hash = '#/llms/practice'; });
  await page.waitForSelector('#lm-root .nqp-item');
  const P = await page.evaluate(() => LR_LLM_PRACTICE.problems.map(p => ({ id: p.id, level: p.level, kind: p.kind })));
  const items = await page.$$eval('#lm-root [data-lmp]', b => b.map(x => x.dataset.lmp));
  const nlv = l => P.filter(p => p.level === l).length;
  ok(P.length === 50 && items.length === 50 && nlv('easy') === 15 && nlv('medium') === 20 && nlv('hard') === 15, `Practice lists 50 exercises (${nlv('easy')} easy, ${nlv('medium')} medium, ${nlv('hard')} hard)`);
  await page.click('#lm-root [data-lmpf="kind"][data-v="search"]');
  const ks = await page.$$eval('#lm-root [data-lmp]', b => b.map(x => x.dataset.lmp));
  ok(ks.length > 0 && ks.every(id => P.find(p => p.id === id).kind === 'search'), `the kind filter keeps only search exercises (${ks.length})`);
  await page.click('#lm-root [data-lmpf="kind"][data-v="all"]');
  const all = await page.evaluate(() => LR_LLM_PRACTICE.problems.map(p => { const a = LR_LLM_PRACTICE.judge(p, p.solution), b = LR_LLM_PRACTICE.judge(p, p.wrong); return { id: p.id, a: a.ok, b: b.ok, err: a.err }; }));
  const badP = all.filter(x => !x.a || x.b);
  ok(!badP.length, 'in the browser every reference answer passes and every common mistake fails' + (badP.length ? ': ' + JSON.stringify(badP) : ''));
  const one = 'lp-m02-house';
  await page.click(`#lm-root [data-lmp="${one}"]`);
  await page.waitForSelector('#lmp-ed');
  ok(await page.evaluate(id => location.hash === '#/llms/practice/' + id, one), 'an exercise has its own address');
  ok((await page.$$('#lm-root .lmp-rules li')).length >= 3, 'the rules are listed before the first try');
  await page.fill('#lmp-ed', 'ben ran in the');
  await page.click('#lmp-check');
  ok(await page.isVisible('#lmp-out .nqp-v.bad') && (await page.$$('#lmp-out .lmp-checks li.no')).length >= 1 && (await page.$$('#lmp-out .lm-odd')).length >= 5, 'a common mistake fails, names the rule it missed and shows the odds');
  await page.fill('#lmp-ed', 'the cat ran in the');
  await page.click('#lmp-check');
  ok(await page.isVisible('#lmp-out .nqp-v.ok'), 'the right prompt is solved');
  ok(await page.evaluate(id => JSON.parse(localStorage.getItem('lr.llm.prob'))[id].solved === true, one), 'solved is saved');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'llm-practice-one.png') });
  await page.reload();
  await page.waitForSelector('#lmp-ed');
  ok(await page.$eval('#lmp-ed', t => t.value === 'the cat ran in the') && await page.isVisible('#lm-root .nqp-ans pre'), 'reloading keeps the answer, and a solved exercise shows the reference answer');
  for (const id of ['lp-h08-first-free-day', 'lp-h12-cited-answer', 'lp-m10-puncture', 'lp-m09-shouting']) {
    await page.evaluate(i => LR_LLM_PRACTICE.open(i), id);
    await page.waitForSelector('#lmp-ed');
    await page.fill('#lmp-ed', await page.evaluate(i => LR_LLM_PRACTICE.problems.find(p => p.id === i).wrong, id));
    await page.click('#lmp-check');
    ok(await page.isVisible('#lmp-out .nqp-v.bad'), `${id}: the common mistake fails in the page`);
    if (SHOTS && id === 'lp-h08-first-free-day') await page.screenshot({ path: path.join(SHOTS, 'llm-practice-plan.png') });
  }
  await page.click('#lm-root [data-lmples]');
  await page.waitForSelector('#lm-player .nq-canvas');
  ok(await page.evaluate(() => LR_LLM.state.id && location.hash.startsWith('#/llms/' + LR_LLM.state.id)), 'a lesson link opens the lesson');
  await page.evaluate(() => { location.hash = '#/llms/practice'; });
  await page.waitForSelector('#lm-root .nqp-item');
  ok(await page.$$eval('#lm-root .nqp-item.done', x => x.length) === 1, 'the list marks the solved exercise');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'llm-practice.png') });

  // 5
  await page.evaluate(() => { location.hash = '#/llms/play'; });
  await page.waitForSelector('#lpl-odds .lm-odd');
  ok(await page.evaluate(() => location.hash.startsWith('#/llms/play') && LR_LLM_PLAY.state.c === 'model'), 'the Playground opens on the teaching model');
  await page.fill('#lpl-text', 'the dog found its');
  const firstW = await page.$eval('#lpl-odds .lm-odd .lm-ow', e => e.textContent);
  ok(firstW === 'bone', `"the dog found its" puts bone first (${firstW})`);
  await page.$eval('#lpl-k', e => { e.value = 1; e.dispatchEvent(new Event('input')); });
  const cut = await page.$$eval('#lpl-odds .lm-odd.cut', x => x.length), live = await page.$$eval('#lpl-odds .lm-odd:not(.cut)', x => x.length);
  ok(live === 1 && cut >= 5, `top-k 1 leaves one word that can be drawn (${live} kept, ${cut} greyed)`);
  await page.$eval('#lpl-k', e => { e.value = 0; e.dispatchEvent(new Event('input')); });
  ok((await page.$$('#lpl-att .lm-hx')).length > 0, 'the attention grid is drawn');
  await page.click('[data-lplh="1"]');
  ok(await page.$eval('[data-lplh="1"]', b => b.getAttribute('aria-checked') === 'true'), 'head 2 can be picked');
  await page.fill('#lpl-text', 'the bird');
  await page.click('#lpl-greedy');
  await page.waitForFunction(() => /full stop|context is full/.test(document.querySelector('#lpl-genst').textContent), null, { timeout: 8000 });
  const wrote = await page.$$eval('#lpl-words .lm-tok b', x => x.map(e => e.textContent).join(' '));
  ok(/the bird found its nest \.$/.test(wrote), `Likeliest word only writes on to the full stop (${wrote})`);
  await page.fill('#lpl-text', 'the pizza is');
  ok((await page.textContent('#lpl-words')).includes('does not know'), 'a word the model does not know is named, not guessed');
  if (SHOTS) { await page.fill('#lpl-text', 'maya ate the'); await page.screenshot({ path: path.join(SHOTS, 'llm-play-model.png') }); }
  await page.click('[data-lplc="tokens"]');
  await page.waitForSelector('#lpl-tok');
  ok(await page.evaluate(() => location.hash === '#/llms/play/tokens'), 'the tokenizer console has its own address');
  await page.fill('#lpl-tok', 'The baker baked bread before');
  ok(await page.$$eval('#lpl-tokout .lm-tok', x => x.length) === 5, '"The baker baked bread before" is 5 tokens');
  await page.$eval('#lpl-m', e => { e.value = 0; e.dispatchEvent(new Event('input')); });
  ok(await page.$$eval('#lpl-tokout .lm-tok', x => x.length) === 28, 'with no merges every byte is its own token (28)');
  if (SHOTS) { await page.$eval('#lpl-m', e => { e.value = 120; e.dispatchEvent(new Event('input')); }); await page.screenshot({ path: path.join(SHOTS, 'llm-play-tokens.png') }); }
  await page.click('[data-lplc="search"]');
  await page.waitForSelector('#lpl-q');
  await page.click('[data-lplm="bm25"]');
  await page.fill('#lpl-q', 'puncture');
  ok((await page.textContent('#lpl-hits .lpl-hit b')).includes('Damage'), 'keyword search finds the damage article for "puncture"');
  await page.fill('#lpl-q', 'Can I bring my dog on the bike?');
  ok(await page.isVisible('#lpl-ans .lpl-a.ok') && (await page.textContent('#lpl-ans')).includes('Dogs and pets'), 'a help-centre question gets an answer with its source');
  await page.fill('#lpl-q', 'Who won the football?');
  ok(await page.isVisible('#lpl-ans .lpl-a.bad'), 'an off-topic question is refused');
  if (SHOTS) { await page.fill('#lpl-q', 'How late can I bring the bike back?'); await page.click('[data-lplm="hybrid"]'); await page.screenshot({ path: path.join(SHOTS, 'llm-play-search.png') }); }
  await page.click('[data-lplc="tools"]');
  await page.waitForSelector('#lpl-req');
  const free = () => page.$eval('#lpl-shop [data-k="2027-05-01-city"]', e => e.textContent);
  ok(await free() === '2 of 12', 'the shop starts with 2 city bikes free on 1 May');
  await page.click('[data-lplr="3"]');
  await page.click('#lpl-send');
  ok((await page.textContent('#lpl-log .np-say')).startsWith('Booked B-1002') && await free() === '0 of 12', 'booking through MCP takes the bikes off the calendar');
  await page.click('#lpl-send');
  ok(await page.isVisible('#lpl-log .np-res.bad') && (await page.textContent('#lpl-log .np-say')).includes('Only 0'), 'booking again is refused as a tool error');
  await page.fill('#lpl-req', '{"jsonrpc": "2.0", "id": 9, "method": "bikes/list"}');
  await page.click('#lpl-send');
  ok((await page.textContent('#lpl-log .np-say')).includes('-32601'), 'an unknown method is a protocol error');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'llm-play-tools.png') });
  await page.click('#lpl-reset');
  ok(await free() === '2 of 12', 'Reset puts the shop back');
  await page.click('[data-lplc="model"]');
  await page.click('#lpl-gen');
  await page.click('#llms [data-lmtab="learn"]');
  await page.waitForTimeout(1200);

  // 6
  const s = await site(browser, { viewport: { width: 375, height: 800 }, isMobile: true });
  await s.page.goto('http://lr.test/#/llms/interview');
  await s.page.waitForSelector('#lm-root .sqi-q');
  await s.page.click(`#lm-root [data-lmiopen="${ids[5]}"]`);
  await s.page.click(`#lm-root [data-lmishow="${ids[5]}"]`);
  let over = await s.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  ok(over <= 1, `phone: Interview prep does not overflow sideways (${over}px)`);
  await s.page.goto('http://lr.test/#/llms/practice/lp-h08-first-free-day');
  await s.page.waitForSelector('#lmp-ed');
  await s.page.click('#lmp-check');
  over = await s.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  ok(over <= 1, `phone: an exercise does not overflow sideways (${over}px)`);
  for (const c of ['model', 'tokens', 'search', 'tools']) {
    await s.page.goto('http://lr.test/#/llms/play/' + c);
    await s.page.waitForSelector('#lpl-body .np-main');
    over = await s.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    ok(over <= 1, `phone: the ${c} console does not overflow sideways (${over}px)`);
  }
  if (SHOTS) await s.page.screenshot({ path: path.join(SHOTS, 'llm-interview-phone.png') });
  ok(!errors.length && !s.errors.length, 'no page errors' + (errors.length || s.errors.length ? ': ' + [...errors, ...s.errors].join(' | ') : ''));
  await browser.close();
  process.exit(fails ? 1 : 0);
})();
