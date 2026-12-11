// Checks the Interview page (#/interview, src/js/32-interview.js and the rule-based mock interview in 31-interviewer.js)
// in a real browser. No AI model is used and no request leaves the page. It checks:
//   1. Interview is its own section tab; the topic tabs are Python, Java, DSA, System Design, SQL, NoSQL, LLMs and ML, each listing exactly
//      the questions in content/interview/, and the level filter narrows the list,
//   2. a question keeps the learner's written answer, shows the strong answer only on request, and the ticks and the
//      self-rating persist in lr.iq.ans / lr.iq.rate and show in the list; every "See it run" link opens real content,
//   3. "Practise 5 in a row" walks five questions, never-tried and missed ones first, and ends back at the list,
//   4. every bank point and problem mistake can be matched when said word for word; "Check my key points" matches the question's own points in the learner's answer, ticks the ones found, and
//      says plainly that it is term matching,
//   5. the Mock interview switch sets the interview kind from the topic and starts with no key; the old
//      #/coach/interview address lands on the Interview page,
//   6. a coding interview: clarifying questions are answered from the problem's rules, a non-optimal complexity gets
//      one push, hints come from the problem's ladder and are counted, "done" needs a full test run (real Pyodide from
//      PYODIDE_DIR or, in CI, the CDN), edge cases come from the problem's known mistakes, and the scorecard's
//      six scores carry evidence from what happened; My Plan counts it,
//   7. a system design interview walks requirements to trade-off and a concept round (a bank question on a concept the
//      design leans on, with a follow-up chosen from the missed points), answering questions from the problem's own Q&A,
//      and a Python interview asks the bank's questions with their follow-ups; both write a scorecard,
//   8. the header fits on laptop widths, phone and dark layouts do not scroll sideways, nothing throws.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const PYO = process.env.PYODIDE_DIR;
const JUDGE = !!(PYO || process.env.CI);
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.zip': 'application/zip' };
(async () => {
  const browser = await chromium.launch();
  const bad = [], errors = [], outside = [];
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await require('./lib/site.cjs').routeSite(ctx, 'https://lr.test');
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.route(/cdn\.jsdelivr\.net\/npm\/(?!pyodide)/, r => r.abort());
  if (PYO) await ctx.route('https://cdn.jsdelivr.net/npm/pyodide@0.29.5/**', r => {
    const f = path.join(PYO, new URL(r.request().url()).pathname.split('/').pop());
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream', headers: { 'access-control-allow-origin': '*' } });
  });
  else if (!JUDGE) await ctx.route(/\/assets\/vendor\/pyodide-/, r => r.abort());   // Pyodide is self-hosted since Phase 2
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { const u = r.url(); if (!/^https:\/\/lr\.test\/|^data:|^blob:|fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net\/npm\/pyodide/.test(u)) outside.push(u); });
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED|net::/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.goto('https://lr.test/#/');
  await page.waitForSelector('.modes [data-mode="interview"]');

  // 1. the section tab, topics and lists
  await page.click('.modes [data-mode="interview"]');
  await page.waitForSelector('.iq-list');
  if (!/^#\/interview\/py$/.test(await page.evaluate(() => location.hash))) bad.push('the Interview tab did not open #/interview/py');
  const data = await page.evaluate(() => window.LR_IQ.data.map(t => ({ key: t.key, ids: t.q.map(q => q.id), levels: t.q.map(q => q.level) })));
  const tabs = await page.locator('[data-iqt]').evaluateAll(b => b.map(x => x.querySelector('.cx-tl').textContent));
  if (tabs.join('|') !== 'Python|Java|DSA|System Design|SQL|NoSQL|LLMs|ML|AI Design') bad.push('topic tabs: ' + tabs.join('|'));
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

  // 4. Check my key points, by term matching. First: every point the interviewer listens for can be matched at all
  //    when it is said word for word (a point with no usable terms could never be credited)
  await page.evaluate(() => Promise.all([lrNeed('mock'), lrNeed('i150'), lrNeed('i150-p')]));   // the scorer and the coding problems with their text (i150-p brings every problem's bundle, as the coding interview does)
  const unmatchable = await page.evaluate(() => {
    const C = window.LR_COACH, out = [];
    window.LR_IQ.data.forEach(t => t.q.forEach(q => q.points.forEach(p => { if (!C.covers(p, p)) out.push(q.id + ': ' + p); })));
    window.LR_I150.problems.forEach(p => p.mistakes.forEach(m => { if (!C.covers(m, m)) out.push(p.id + ': ' + m); }));
    return out;
  });
  if (unmatchable.length) bad.push('points that can never be matched: ' + unmatchable.slice(0, 5).join(' | '));
  /* every problem rule, asked about word for word, is the interviewer's answer */
  const misRules = await page.evaluate(() => { const out = []; window.LR_I150.problems.forEach(p => p.rules.forEach(r => { const a = window.LR_COACH.rule('Is it true that ' + r.replace(/\.$/, '') + '?', p.rules); if (a !== r) out.push(`${p.id}: ${r} -> ${a}`); })); return out; });
  if (misRules.length) bad.push('clarifying questions answered with the wrong rule: ' + misRules.slice(0, 3).join(' | '));
  await page.goto('https://lr.test/#/interview/dsa/dq-cycle'); await page.waitForSelector('.iq-ask');
  const Q = await page.evaluate(() => window.LR_IQ.data.find(t => t.key === 'dsa').q.find(q => q.id === 'dq-cycle'));
  await page.fill('#iq-text', '');
  await page.click('#iq-fb');
  if (await page.locator('.iq-fbc').count()) bad.push('key points were checked with no answer written');
  await page.fill('#iq-text', Q.points[0] + '. That is the whole idea.');
  await page.click('#iq-fb');
  await page.waitForSelector('.iq-fbc');
  const fbText = await page.locator('.iq-fbc').innerText();
  const fbs = await page.evaluate(() => window.LR_IQ.answer('dq-cycle'));
  if (!fbs.fb || !fbs.fb.cov[0]) bad.push('the first point, written word for word, was not found');
  if (fbs.fb && fbs.fb.cov.filter(Boolean).length === Q.points.length && Q.points.length > 2) bad.push('every point was found in an answer that states only one');
  if (!(fbs.ticks || []).includes(0)) bad.push('a found point was not ticked');
  if (!new RegExp(`\\d of ${Q.points.length}`).test(fbText) || !/matching/.test(fbText)) bad.push('the key-point check does not show the count or say it is term matching: ' + fbText);

  // Phase 2B step 8: one word of a point is not the point. The check says it could not judge that point; it does not
  // earn it, and it does not call it "not found" either.
  {
    const qw = new Set(Q.q.toLowerCase().match(/[a-z]+/g));
    const i = Q.points.findIndex(p => (p.toLowerCase().match(/[a-z]{5,}/g) || []).filter(w => !qw.has(w)).length >= 2);
    const word = (Q.points[i].toLowerCase().match(/[a-z]{5,}/g) || []).filter(w => !qw.has(w))[0];
    await page.fill('#iq-text', `I remember the word ${word} from the lesson, but I am not sure about the rest.`);
    await page.click('#iq-fb'); await page.waitForTimeout(300);
    const t2 = await page.locator('.iq-fbc').innerText(), f2 = (await page.evaluate(() => window.LR_IQ.answer('dq-cycle'))).fb;
    if (!f2 || f2.cov[i] || !(f2.un || []).includes(i) || !/Could not judge/.test(t2)) bad.push(`one word ("${word}") of point ${i} was not reported as "could not judge": ` + JSON.stringify(f2) + ' ' + t2);
  }
  // 5. mock interview, set by the topic, no key
  await page.goto('https://lr.test/#/interview/java'); await page.waitForSelector('.iq-list');
  await page.click('[data-iqv="mock"]');
  if (await page.evaluate(() => window.LR_COACH.state.ivSetup.kind) !== 'java') bad.push('the Java topic did not set a Java interview');
  if (await page.locator('#cx-start[disabled]').count() || await page.locator('.cx-connect').count()) bad.push('the interview still asks for a key or a model');
  if (/API key|Anthropic|Claude/.test(await page.locator('#iq-mock').innerText())) bad.push('the mock interview still mentions a key or Claude');
  await page.click('[data-iqt="sd"]');
  if (await page.evaluate(() => window.LR_COACH.state.ivSetup.kind) !== 'system') bad.push('the System Design topic did not set a design interview');
  if (await page.evaluate(() => location.hash) !== '#/interview/sd/mock') bad.push('the mock interview has no address of its own');
  await page.goto('https://lr.test/#/coach/interview'); await page.waitForTimeout(800);
  if (await page.evaluate(() => document.body.dataset.mode) !== 'interview') bad.push('#/coach/interview did not land on the Interview page');

  const ai = () => page.locator('.cx-m.ai').last().innerText();
  const say = async t => { const n = await page.locator('.cx-m.ai').count(); await page.fill('#cx-text', t); await page.press('#cx-text', 'Enter'); await page.waitForFunction(n => document.querySelectorAll('.cx-m.ai').length > n, n); return ai(); };
  const live = () => page.evaluate(() => JSON.parse(localStorage.getItem('lr.cx.live')));

  // 6. a coding interview
  await page.goto('https://lr.test/#/interview/dsa/mock'); await page.waitForSelector('#cx-start');
  if (await page.evaluate(() => window.LR_COACH.state.ivSetup.kind) !== 'coding') bad.push('the DSA topic did not set up a coding interview');
  await page.click('[data-opt="level"][data-val="Easy"]');
  await page.click('[data-opt="topic"][data-val="arrays"]');
  await page.click('[data-opt="mins"][data-val="20"]');
  await page.click('#cx-start');
  await page.waitForSelector('.cx-m.ai:has-text("in your own words")');
  const L0 = await live();
  const prob = await page.evaluate(id => window.LR_I150.problems.find(p => p.id === id), L0.ref);
  if (!prob || prob.level !== 'Easy' || prob.topic !== 'arrays') bad.push('the interview problem does not match the choices: ' + L0.ref);
  if (!(await page.locator('.cx-brief').innerText()).includes(prob.story.slice(0, 40))) bad.push('the problem is not shown in the room');
  let r = await say('Is it true that ' + prob.rules[0].replace(/\.$/, '') + '?');
  if (!r.includes(prob.rules[0])) bad.push('a clarifying question was not answered from the problem\'s rules: ' + r);
  r = await say('So I am given the input described on the left and I need to return the answer for it, handling every case in the rules.');
  if (!/approach/.test(r)) bad.push('restating the problem did not move on to the approach');
  r = await say('A brute force with two nested loops, O(n^2) time and O(1) space.');
  const optimal = (await page.evaluate(s => window.LR_COACH.bigO(s)[0], prob.time)) === 'o(n^2)';
  if (!optimal && !/do better/.test(r)) bad.push('a non-optimal approach was not pushed once: ' + r);
  if (!optimal) r = await say(`One pass, keeping what I need as I go: ${prob.time} time and ${prob.space} space.`);
  if (!/code it|Go ahead/.test(r)) bad.push('the optimal approach did not move on to coding: ' + r);
  r = await say('hint');
  if (!r.includes(prob.hints[0])) bad.push('the hint is not the problem\'s first hint');
  r = await say('done');
  if (!/run it on all the tests/i.test(r)) bad.push('"done" was accepted with no test run: ' + r);
  await page.fill('#cx-code', prob.py); await page.dispatchEvent('#cx-code', 'input');
  if (JUDGE) {
    await page.click('#cx-runall');
    await page.waitForFunction(() => /pass/.test(document.querySelector('#cx-runout').textContent), null, { timeout: 120000 });
    const ro = await page.locator('#cx-runout').innerText();
    if (!new RegExp(`${prob.tests.length} of ${prob.tests.length} tests pass`).test(ro)) bad.push('the reference solution did not pass in the interview: ' + ro);
    await page.waitForSelector('.cx-m.ai:has-text("edge cases")');
    r = await say('An empty input, a single element, and duplicates.');
    if (!/common slip|covers the ones/.test(r)) bad.push('edge cases did not come from the known mistakes: ' + r);
    if (/common slip/.test(r) && !prob.mistakes.some(m => r.includes(m.slice(0, 25)))) bad.push('the edge case asked about is not one of the problem\'s mistakes');
    if (/common slip/.test(r)) r = await say('Yes, my code handles that because it checks every index once before returning.');
    r = await say(`${prob.time} time and ${prob.space} space.`);
    if (!/Finish/.test(r)) bad.push('the interview did not wrap up after the complexity answer: ' + r);
  }
  await page.click('#cx-finish');
  await page.waitForSelector('.cx-rep');
  const dims = await page.locator('.cx-dim b').allInnerTexts();
  if (dims.join('|') !== 'Problem understanding|Approach and algorithm|Code correctness|Complexity analysis|Testing and edge cases|Relevance and clarity') bad.push('coding dimensions: ' + dims.join('|'));
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('lr.coach.iv') || '[]'));
  const R1 = saved[saved.length - 1];
  if (!R1 || R1.method !== 'rules' || R1.ref !== prob.id || (R1.help || {}).hints !== 1) bad.push('the scorecard was not saved with its method and the hint count: ' + JSON.stringify(R1 && { m: R1.method, h: R1.help }));
  if (R1 && !R1.dims.every(d => d.score >= 0 && d.score <= 4 && d.evidence)) bad.push('a score has no evidence');
  if (R1 && R1.dims.find(d => d.name === 'Problem understanding').score < 3) bad.push('asking and restating did not count for problem understanding');
  if (JUDGE && R1 && R1.dims.find(d => d.name === 'Code correctness').score !== 4) bad.push('passing every test did not give full marks for correctness');
  if (R1 && R1.dims.find(d => d.name === 'Approach and algorithm').evidence.indexOf('1 hint') < 0) bad.push('the hint was not counted against the approach');
  if (!/Assisted: 1 hint/.test(await page.locator('.cx-rep').innerText())) bad.push('the report does not show the hint');
  const nextRefs = await page.locator('.cx-next .cx-ref').count();
  if (R1 && nextRefs !== R1.next.length) bad.push('next steps should all open real content');
  if (await page.evaluate(() => JSON.parse(localStorage.getItem('lr.cx.live') || 'null'))) bad.push('the live interview was not cleared');
  await page.evaluate(() => lrNeed('plan'));   // My Plan reads the interview log when it is opened
  if (!await page.evaluate(() => window.LR_COACH.planCounts({ kind: 'interview', date: window.LR_PLAN.pd.today() }))) bad.push('My Plan did not count the mock interview');

  // 7. system design, then Python
  await page.goto('https://lr.test/#/interview/sd/mock'); await page.waitForSelector('#cx-start');
  await page.click('#cx-start');
  await page.waitForSelector('.cx-m.ai:has-text("Let\'s design")');
  const rq = await page.evaluate(() => { const L = JSON.parse(localStorage.getItem('lr.cx.live')); return window.LR_COACH.sdReq(L.ref); });
  if (rq && rq.questions && rq.questions.length) {
    r = await say(rq.questions[0].q);
    if (!r.includes(rq.questions[0].a.slice(0, 30))) bad.push('a design clarifying question was not answered from the problem\'s Q&A: ' + r);
  }
  r = await say((rq && rq.functional || []).join('. ') + '. ' + (rq && rq.nonfunctional || []).join('. '));
  if (!/rough numbers/.test(r)) bad.push('requirements did not move on to estimates: ' + r);
  r = await say('About 10k requests a second at peak, 100 million items, 5 TB of data a year, reads 100 times writes.');
  if (!/entities/.test(r)) bad.push('estimates did not move on to the data model');
  r = await say('A users table and an items table, with POST /items and GET /items/{id}.');
  if (!/high-level/.test(r)) bad.push('the data model did not move on to the design');
  r = await say('Clients go through a load balancer to stateless app servers, which read through a cache in front of a sharded database.');
  for (let i = 0; i < 4 && !/concept question/.test(r) && !/Finish/.test(r); i++) r = await say('I would use a cache with a short time to live because it cuts reads on the database, but stale data is the cost; replicas help too.');
  // the concept round: a bank question on a concept this design leans on; a partial answer gets a follow-up chosen
  // from the missed points (never reading a missed point out), the rest of the points then wrap up
  if (!/concept question/.test(r)) bad.push('the design interview did not ask a concept question: ' + r.slice(0, 160));
  else {
    const CQ = await page.evaluate(() => { const L = JSON.parse(localStorage.getItem('lr.cx.live')); return { id: L.cq, ref: L.ref, leans: window.LR_COACH.conceptsOf(L.ref) }; });
    const cq = await page.evaluate(id => window.LR_IQ.data.find(t => t.key === 'sd').q.find(q => q.id === id), CQ.id);
    if (!cq || !r.includes(cq.q)) bad.push('the concept question is not from the bank: ' + CQ.id);
    else {
      if (CQ.leans.length && !cq.see.some(s => CQ.leans.includes(s.replace('sd/', '')))) bad.push(`${CQ.id} is not about a concept ${CQ.ref} leans on (${CQ.leans.join(', ')})`);
      r = await say(cq.points[0] + '.');
      if (/Finish/.test(r)) bad.push('a partial concept answer got no follow-up');
      if (cq.points.slice(1).some(pt => r.includes(pt))) bad.push('the follow-up read a missed point out: ' + r);
      r = await say(cq.points.slice(1).join('. ') + '.');
    }
  }
  // every bank question's probe, for a one-point answer, is about a missed point and never reads it out
  const probes = await page.evaluate(() => window.LR_IQ.data.find(t => t.key === 'sd').q.map(q => ({ id: q.id, pts: q.points, follow: q.follow, p: window.LR_COACH.probe(q.id, q.points[0] + '.') })));
  probes.forEach(x => { if (!x.p) bad.push(`${x.id}: no follow-up for a one-point answer`); else if (x.pts.slice(1).some(pt => x.p.includes(pt))) bad.push(`${x.id}: the follow-up reads a point out: ${x.p}`); });
  if (!/Finish/.test(r)) bad.push('the design interview did not reach the wrap-up');
  await page.click('#cx-finish'); await page.waitForSelector('.cx-rep');
  const sdDims = await page.locator('.cx-dim').count();
  const R2 = await page.evaluate(() => { const a = JSON.parse(localStorage.getItem('lr.coach.iv')); return a[a.length - 1]; });
  const cd = R2.dims.find(d => d.name === 'Concept knowledge');
  if (!cd || cd.score < 3 || !/after the follow-up/.test(cd.evidence)) bad.push('the concept round is not scored from the answer and its follow-up: ' + JSON.stringify(cd));
  if (!R2.next.some(n => n.kind === 'iq')) bad.push('the design scorecard does not link the concept question');
  if (R2.kind !== 'system' || sdDims !== R2.dims.length || !R2.dims.find(d => d.name === 'Estimates and constraints' && d.score >= 3)) bad.push('the design scorecard is missing, or four numbers with units did not score: ' + JSON.stringify(R2.dims.map(d => d.name + ':' + d.score)));

  await page.goto('https://lr.test/#/interview/py/mock'); await page.waitForSelector('#cx-start');
  await page.click('[data-opt="mins"][data-val="20"]');
  await page.click('#cx-start');
  await page.waitForSelector('.cx-m.ai:has-text("Question 1 of")');
  const PL = await live();
  if (PL.kind !== 'python' || PL.qs.length !== 3) bad.push('a 20 minute Python interview should ask 3 questions: ' + PL.qs.length);
  const IQ = await page.evaluate(ids => ids.map(id => window.LR_IQ.data.find(t => t.key === 'py').q.find(q => q.id === id)), PL.qs);
  r = await say(IQ[0].points.join('. ') + '.');
  if (!/Question 2 of/.test(r)) bad.push('a full answer still got a follow-up: ' + r);
  r = await say('I am not sure.');
  const plain = x => String(x).replace(/[`*_\s]/g, '');
  if (IQ[1].follow && !plain(r).includes(plain(IQ[1].follow).slice(0, 25))) bad.push('a weak answer did not get the question\'s own follow-up: ' + r);
  if (IQ[1].follow) r = await say('Still not sure.');
  r = await say(IQ[2].answer);
  if (!/Finish/.test(r) && !/follow|\?/.test(r)) bad.push('the last question did not wrap up');
  if (!/Finish/.test(r)) r = await say('That is all I know.');
  await page.click('#cx-finish'); await page.waitForSelector('.cx-rep');
  const R3 = await page.evaluate(() => { const a = JSON.parse(localStorage.getItem('lr.coach.iv')); return a[a.length - 1]; });
  if (R3.kind !== 'python' || !R3.strengths.some(x => x.includes(IQ[0].q.slice(0, 20)))) bad.push('a fully covered question is not listed as a strength');
  if (!R3.improve.some(x => x.includes(IQ[1].q.slice(0, 20)))) bad.push('a missed question is not listed to work on');

  // 8. layouts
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

  if (outside.length) bad.push('requests left the page: ' + [...new Set(outside)].slice(0, 3).join(', '));
  errors.forEach(e => bad.push('page error: ' + e));
  await browser.close();
  if (bad.length) { console.log(bad.map(b => 'FAIL ' + b).join('\n')); process.exit(1); }
  const n = data.reduce((s, t) => s + t.ids.length, 0);
  console.log(`interview: ${n} questions in ${data.length} topics, coding, design and Python interviews scored by rules${JUDGE ? ' with real Pyodide runs' : ' (set PYODIDE_DIR, or run in CI, to also judge code)'}; no request left the page; all checks pass`);
})();
