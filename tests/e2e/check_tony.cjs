// Checks Tony, the engineering mentor (#/tony, src/js/33-36), in a real browser. Tony uses no AI model: every answer
// comes from the Learners Room library or from one of the site's own tools, and nothing is sent anywhere. The test checks:
//   1. the Tony tab and welcome screen (six ways in, no key, no "connect" step, no model code on the page); #/coach opens Tony,
//   2. knowledge-base search against the labelled questions in tests/tony/retrieval.json (hit@1, recall@3 floors),
//      and that the locks preview hides premium content from Tony's search, quizzes and plans,
//      every labelled question is answered from the library and every out-of-library question gets "not covered"
//      (LR2-FUNC-003); complexity figures come only from the lesson that names the algorithm (merge sort: O(n log n)),
//   3. library answers: provenance label, sources that open real content; a question the library cannot answer
//      offers topics or the nearest lessons instead of making something up,
//   4. Test my knowledge: the site's own questions, graded against the stored answer, kept in lr.tony.quiz,
//      and the misses come back in the learning plan, which changes My Plan only after "Add to My Plan",
//   5. Ask Tony on an Important 150 problem: the site's hint ladder one rung at a time, the same ladder and counter as the
//      problem page (LR2-FUNC-004), a solution request pointing to Understand Optimal, the problem's
//      own common mistakes and target complexity, a real judge run (Pyodide from PYODIDE_DIR or, in CI, the CDN);
//      a failed run handed over by the problem page; on an architecture challenge: the simulator's real results,
//   6. the "Your data" page says Tony uses no model and deletes conversations,
//   7. phone and dark layouts do not scroll sideways, no request leaves the page, and nothing throws.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const PYO = process.env.PYODIDE_DIR;
/* the interview's test run uses the real judge: Pyodide from PYODIDE_DIR, or from the CDN in CI */
const JUDGE = !!(PYO || process.env.CI);
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.zip': 'application/zip' };

(async () => {
  const browser = await chromium.launch();
  const bad = [], errors = [], outside = [];
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await require('./lib/site.cjs').routeSite(ctx, 'https://lr.test');
  await ctx.route('https://fonts.googleapis.com/**', r => r.abort());
  await ctx.route('https://fonts.gstatic.com/**', r => r.abort());
  await ctx.route(/cdn\.jsdelivr\.net\/npm\/(?!pyodide)/, r => r.abort());
  if (PYO) await ctx.route('https://cdn.jsdelivr.net/npm/pyodide@0.29.5/**', r => {
    const f = path.join(PYO, new URL(r.request().url()).pathname.split('/').pop());
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream', headers: { 'access-control-allow-origin': '*' } });
  });
  else if (!JUDGE) await ctx.route(/\/assets\/vendor\/pyodide-/, r => r.abort());   // Pyodide is self-hosted since Phase 2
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
  if (/web-llm|anthropic-sdk|api\.anthropic\.com|huggingface\.co|navigator\.gpu/.test(require('./lib/site.cjs').siteText())) bad.push('the page still carries model or AI API code');
  if (await page.evaluate(() => localStorage.getItem('lr.ai.key') || localStorage.getItem('lr.tony.cache'))) bad.push('an old API key or model cache was left in the browser');
  if (await page.evaluate(() => !!(window.LR_TONY_LLM || window.LR_TONY_EVAL))) bad.push('the model hooks are still on the page');

  // 1b. Phase 2 (LR-PERF-001): Tony opens with only its prebuilt search index; the passage text comes in 8 shards
  //     fetched when an answer quotes them, and the tracks only when a quiz, plan or problem needs them.
  //     The index must match what the site's content gives today (build.py + tools/tony_index.cjs).
  if (await page.evaluate(() => !!LR_BUNDLES)) {
    const opened = await page.evaluate(() => [...lrLoaded].sort());
    const extra = opened.filter(b => /^(tony-t\d|(sd|ai)-[pc]-\d+|dsa-l(-\d+)?|i150-p(-\d+)?|(nq|ml|lm)-l(-\d+)?)$/.test(b) || ['dsa', 'i150', 'sd-c', 'ai-c', 'sql', 'ml', 'nosql', 'llm', 'interview', 'build'].includes(b));
    if (!opened.includes('tony-idx') || !opened.includes('tony')) bad.push('Tony opened without its index bundles: ' + opened.join(','));
    if (extra.length) bad.push('opening Tony fetched more than the index: ' + extra.join(','));
    // the answer, not the "Looking it up in the library" bubble (.cx-m.ai.live) shown while a passage shard loads
    const nA = await page.locator('.cx-m.ai:not(.live)').count();
    await page.fill('#cx-text', 'time complexity of merge sort');
    await page.press('#cx-text', 'Enter');
    await page.waitForFunction(n => document.querySelectorAll('.cx-m.ai:not(.live)').length === n, nA + 1);
    const said = await page.locator('.cx-m.ai:not(.live)').last().innerText();
    if (!/O\(n log n\)/.test(said)) bad.push('asked straight after opening, the merge sort answer had no O(n log n): ' + said.slice(0, 160));
    const shards = await page.evaluate(() => [...lrLoaded].filter(b => /^tony-t\d$/.test(b)));
    if (!shards.length || shards.length > 3) bad.push('one answer fetched ' + shards.length + ' passage shards (expected 1 to 3): ' + shards.join(','));
    console.log('lazy: opening Tony loaded ' + opened.join(',') + '; the first answer fetched ' + shards.join(','));
    const fresh = await page.evaluate(async () => { await lrMore(); await Promise.all(Object.keys(LR_BUNDLES).map(lrNeed)); return { built: LR_TONY_IDX && LR_TONY_IDX.ver, now: window.LR_TONY_KB.export().ver }; });
    if (!fresh.built || fresh.built !== fresh.now) bad.push(`content/tony/index.json is stale (built ${fresh.built}, content now ${fresh.now}): run node tools/tony_index.cjs`);
  }

  // 2. search quality on the labelled questions, and the locks preview
  const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'tony', 'retrieval.json'), 'utf8'));
  const ev = await page.evaluate(cases => cases.map(c => ({ q: c.q, expect: c.expect, got: window.LR_TONY_KB.search(c.q, { k: 3 }).map(h => h.doc.ref) })), R.cases);
  const hit1 = ev.filter(e => e.expect.includes(e.got[0])).length / ev.length, rec3 = ev.filter(e => e.got.some(g => e.expect.includes(g))).length / ev.length;
  if (hit1 < R.floors.hit1 || rec3 < R.floors.recall3) bad.push(`search quality fell: hit@1 ${hit1.toFixed(2)} (floor ${R.floors.hit1}), recall@3 ${rec3.toFixed(2)} (floor ${R.floors.recall3}); misses: ` + ev.filter(e => !e.got.some(g => e.expect.includes(g))).map(e => `${e.q} -> ${e.got.join(',')}`).join('; '));
  // the library's floor (LR2-FUNC-003): every labelled question is answered from the library, every question it has
  // nothing on gets the "not covered" reply, and complexity is quoted only from the passage that names the algorithm
  const floor = await page.evaluate(([cases, neg, miss]) => { const T = window.LR_TONY; return { refused: cases.map(c => c.q).filter(q => T.library(q).kind !== 'library'), answered: neg.filter(q => T.library(q).kind !== 'none'), misses: miss.filter(q => T.library(q).kind !== 'none') }; }, [R.cases, R.negative, R.known_misses || []]);
  if (R.negative.length < 10) bad.push('the retrieval set needs at least 10 out-of-library questions');
  if (floor.refused.length) bad.push('labelled questions got "not covered": ' + floor.refused.join('; '));
  if (floor.answered.length) bad.push('out-of-library questions were answered from the library: ' + floor.answered.join('; '));
  // Phase 3 gate: "unsure" (a close match, not quoted) leads with the best match; requests and small talk are refused
  // before the library is searched; study questions that start with the same words are not
  const g3 = await page.evaluate(([uns, ns, keep]) => { const T = window.LR_TONY, K = window.LR_TONY_KB;
    return { uns: uns.map(u => { const a = T.library(u.q); return { q: u.q, kind: a.kind, first: a.near && a.near[0] && a.near[0].ref, want: u.first }; }),
      ns: ns.map(q => ({ q, kind: T.library(q).kind, off: !!T.library(q).off })), keep: keep.filter(q => K.notStudy(q)) }; }, [R.unsure || [], R.not_study || [], R.study_not_refused || []]);
  if ((R.unsure || []).length < 3 || (R.not_study || []).length < 8) bad.push('the retrieval set needs its Phase 3 gate cases (unsure, not_study)');
  g3.uns.filter(u => u.kind !== 'unsure' || u.first !== u.want).forEach(u => bad.push(`"${u.q}" should be unsure leading with ${u.want}, got ${u.kind} ${u.first}`));
  g3.ns.filter(x => x.kind !== 'none' || !x.off).forEach(x => bad.push(`"${x.q}" is not a study question but got ${x.kind}`));
  if (g3.keep.length) bad.push('study questions taken for requests or small talk: ' + g3.keep.join('; '));
  console.log(`search: hit@1 ${hit1.toFixed(2)}, recall@3 ${rec3.toFixed(2)} on ${ev.length} questions; ${R.negative.length - floor.answered.length} of ${R.negative.length} out-of-library questions refused; known misses still answered: ${floor.misses.length} of ${(R.known_misses || []).length}`);
  // Phase 2 A3: the frozen held-out set (tests/tony/heldout.json), written after the search stopped changing and run
  // once. Reported every run; the floors only stop it getting worse. Tuning to it needs a fresh held-out set.
  const H = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'tony', 'heldout.json'), 'utf8'));
  const ho = await page.evaluate(([sup, out]) => { const T = window.LR_TONY, K = window.LR_TONY_KB;
    const e = sup.map(([q, ex]) => ({ q, ex, got: K.search(q, { k: 3 }).map(h => h.doc.ref), kind: T.library(q).kind }));
    return { top1: e.filter(x => x.ex.includes(x.got[0])).length, top3: e.filter(x => x.got.some(g => x.ex.includes(g))).length, refused: e.filter(x => x.kind === 'none').map(x => x.q),
      answered: out.filter(q => T.library(q).kind !== 'none') }; }, [H.supported, H.outside]);
  console.log(`held-out: right first answer ${ho.top1} of ${H.supported.length}, in the top 3 ${ho.top3} of ${H.supported.length}; supported questions told "not covered" ${ho.refused.length} of ${H.supported.length}; outside questions answered from the library ${ho.answered.length} of ${H.outside.length}`);
  const F = H.measured.floors;
  if (ho.top1 < F.top1 || ho.top3 < F.top3) bad.push(`held-out search fell: top-1 ${ho.top1} (floor ${F.top1}), top-3 ${ho.top3} (floor ${F.top3})`);
  if (ho.refused.length > F.not_covered_max) bad.push(`held-out supported questions told "not covered": ${ho.refused.join('; ')}`);
  if (ho.answered.length > F.outside_answered_max) bad.push(`held-out outside questions answered from the library: ${ho.answered.join('; ')}`);
  const cost = await page.evaluate(() => { const T = window.LR_TONY, f = q => { const a = T.complexity(q); return a ? a.parts[0].ref + ' | ' + a.parts[0].text : null; };
    return { merge: f('time complexity of merge sort'), quick: f('what is the time complexity of quick sort'), bfs: f('space complexity of breadth first search'), heap: f('how fast is inserting into a heap'), none: f('time complexity of quantum teleportation') }; });
  if (!cost.merge || !cost.merge.startsWith('dsa/merge-sort |') || !/O\(n log n\)/.test(cost.merge)) bad.push('"time complexity of merge sort" is not the merge sort lesson\'s O(n log n): ' + cost.merge);
  if (!cost.quick || !cost.quick.startsWith('dsa/quick-sort |')) bad.push('quick sort complexity came from ' + cost.quick);
  if (!cost.bfs || !cost.bfs.startsWith('dsa/graph-bfs |')) bad.push('BFS complexity came from ' + cost.bfs);
  if (!cost.heap || !cost.heap.startsWith('dsa/heap-insert |')) bad.push('heap insert complexity came from ' + cost.heap);
  if (cost.none) bad.push('a complexity question about something the site does not teach quoted a figure: ' + cost.none);
  const kbSize = await page.evaluate(() => window.LR_TONY_KB.size);
  const locked = await page.evaluate(() => { window.LR_ACCESS.previewLocks(true); const hits = window.LR_TONY_KB.search('consistent hashing ring', { k: 10 }).concat(window.LR_TONY_KB.search('dynamic programming knapsack', { k: 10 })); const leak = hits.filter(h => !window.LR_ACCESS.canSee(h.doc.kind, h.doc.id, h.doc.tier)).length; const tiers = hits.map(h => h.doc.tier); window.LR_ACCESS.previewLocks(false); return { leak, tiers }; });
  if (locked.leak || locked.tiers.includes('premium')) bad.push('with locks on, Tony\'s search returned premium content: ' + locked.tiers.join(','));

  // a source in a track split into per-lesson bundles (Phase 2B) opens its lesson from the passage id alone (kbOpen),
  // without reading the other lessons' text; a fresh page so no lesson bundle is loaded yet. The console-error hook
  // above catches any lesson field read before its bundle arrived.
  {
    const p2 = await ctx.newPage(); const errs2 = [];
    p2.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED|net::/.test(m.text())) errs2.push(m.text()); });
    await p2.goto('https://lr.test/#/tony'); await p2.waitForFunction(() => window.LR_TONY_KB);
    await p2.evaluate(() => { window.LR_TONY_KB.ready(); window.LR_TONY_KB.open('track/ml-course:gradient-descent:idea').go(); });
    await p2.waitForFunction(() => document.body.dataset.mode === 'learnml' && location.hash.includes('gradient-descent'), null, { timeout: 15000 }).catch(() => bad.push('a Tony source for an ML lesson did not open that lesson: ' + p2.url()));
    if (errs2.length) bad.push('opening an ML lesson from Tony logged errors: ' + errs2.join(' | '));
    await p2.close();
  }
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
  // a real-sounding question the library has nothing on: "not covered", no quoted passage, the nearest things to open
  const nLib = await page.locator('.tn-lib').count();
  await page.fill('#cx-text', 'tell me about quantum computing');
  await page.press('#cx-text', 'Enter');
  await page.waitForFunction(n => document.querySelectorAll('.cx-m.ai').length === n, nAi + 2);
  const qc = await page.locator('.cx-m.ai').last().innerText();
  if (!/did not find that in the Learners Room library/.test(qc)) bad.push('an out-of-library question did not get the "not covered" reply: ' + qc.slice(0, 120));
  if (await page.locator('.tn-lib').count() !== nLib || /From the Learners Room library/.test(qc)) bad.push('an out-of-library question was answered with a library quote');

  // unsure: no quote, says it is not sure, and offers the closest item first
  await page.fill('#cx-text', R.unsure[0].q);
  await page.press('#cx-text', 'Enter');
  await page.waitForFunction(n => document.querySelectorAll('.cx-m.ai').length === n, nAi + 3);
  const un = await page.locator('.cx-m.ai').last().innerText();
  if (!/not sure the Learners Room library answers exactly that/.test(un) || await page.locator('.tn-lib').count() !== nLib) bad.push('an unsure question did not get the "not sure" reply without a quote: ' + un.slice(0, 120));
  // a request that is not a study question
  await page.fill('#cx-text', 'book me a flight to london');
  await page.press('#cx-text', 'Enter');
  await page.waitForFunction(n => document.querySelectorAll('.cx-m.ai').length === n, nAi + 4);
  const off = await page.locator('.cx-m.ai').last().innerText();
  if (!/outside what I can help with/.test(off) || await page.locator('.tn-lib').count() !== nLib) bad.push('a request to book a flight was not refused as outside: ' + off.slice(0, 120));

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
  const tHint = await page.locator('.cx-m.ai').last().innerText(), nRungs = await page.evaluate(id => window.LR_I150.rungs(window.LR_I150.problems.find(p => p.id === id)).length, 'pair-for-target');
  if (!tHint.includes(P150.hints[0])) bad.push('the first hint is not the site\'s first hint');
  if (!tHint.includes(`Hint 1 of ${nRungs}`)) bad.push(`Tony counts hints differently from the problem page (${nRungs} rungs): ` + tHint.slice(0, 80));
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
  // one ladder (LR2-FUNC-004): the hint taken in Tony is the one the problem page shows, and its next is the same rung
  await page.evaluate(() => { location.hash = '#/dsa/150/pair-for-target/solve'; });
  await page.waitForSelector('#ix-ladder', { state: 'attached' });
  const pageNext = await page.evaluate(() => (document.querySelector('#ix-ladder #ix-more') || {}).textContent || '');
  if (pageNext.trim() !== `Show hint 2 of ${nRungs}`) bad.push('the problem page does not continue Tony\'s hint ladder: ' + pageNext);
  // "just give me the solution": a pointer to Understand Optimal, not the mistakes list again
  await page.evaluate(() => { location.hash = '#/tony'; }); await page.waitForSelector('#cx-text');
  await page.evaluate(() => window.LR_TONY.askAbout('i150', 'pair-for-target'));
  await page.waitForSelector('.cx-chip.on:has-text("' + P150.title + '")');
  await page.fill('#cx-text', 'just give me the solution'); await page.press('#cx-text', 'Enter');
  await page.waitForSelector('.cx-m.ai:has-text("Understand Optimal")');
  const solMsg = await page.locator('.cx-m.ai').last().innerText();
  if (/The usual reasons/.test(solMsg)) bad.push('a solution request got the common mistakes list');
  await page.locator('.cx-m.ai').last().locator('[data-act]').first().click();
  await page.waitForFunction(() => /\/optimal$/.test(location.hash));
  await page.fill('#cx-text', '').catch(() => {});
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
