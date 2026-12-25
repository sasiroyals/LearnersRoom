// Checks Interview Challenges in a real browser:
//   the engine: every challenge's reference and alternative designs pass every test, every broken design and an
//   empty canvas fail, runs are deterministic, and an unanswered request counts as a failure;
//   the page: the Free playground / Interview challenges tabs, library filters and routes, the brief tabs,
//   progressive hints that persist, an empty start, running the tests from the button, the assessment, the stale
//   warning, watching a test live on the canvas, the two-step reference with its comparison and flow stepper,
//   progress in the library, and that the free playground's own design is left alone.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const { loadAll } = require('./lib/site.cjs');
(async () => {
    const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**', r => r.abort());
  await page.route(/cdn\.jsdelivr\.net/, r => r.abort());
  /* served from a real origin so localStorage works and progress can be checked */
  await require('./lib/site.cjs').routeSite(page, 'https://learnersroom.test');
  await page.goto('https://learnersroom.test/#/build');
  await page.waitForSelector('#bd-rig svg');
  await loadAll(page);   // the split build loads each track on first use; the checks below call several tracks' code
  const bad = [];
  const X = (f, a) => page.evaluate(f, a);

  /* ---------- the engine, on every challenge ---------- */
  const eng = await X(() => {
    const E = window.LR_CH_ENGINE, out = [];
    for (const C of E.data) {
      const ev = d => E.evaluate(C, { nodes: d.nodes, edges: d.edges });
      const fails = e => e.checks.filter(c => !c.pass).map(c => `${c.id}=${E.fmt(c.metric, c.measured)}`).join(', ');
      const r1 = ev(C.reference), r2 = ev(C.reference);
      if (!r1.ok) out.push(`${C.id}: the reference fails ${fails(r1)}`);
      if (JSON.stringify(r1.checks.map(c => c.measured)) !== JSON.stringify(r2.checks.map(c => c.measured))) out.push(`${C.id}: two runs of the same design differ`);
      (C.alt || []).forEach(a => { const e = ev(a); if (!e.ok) out.push(`${C.id}: alternative "${a.name}" fails ${fails(e)}`); });
      (C.bad || []).forEach(b => { const e = ev(b); if (e.ok) out.push(`${C.id}: broken design "${b.name}" passes`); });
      const empty = ev({ nodes: [{ id: 'users', kind: 'client', x: 90, y: 280 }], edges: [] });
      if (empty.ok || empty.checks.some(c => c.metric === 'avail' && c.pass)) out.push(`${C.id}: an empty canvas passes an availability test`);
      /* a load balancer with nothing behind it answers nobody */
      const lone = ev({ nodes: [{ id: 'users', kind: 'client', x: 90, y: 280 }, { id: 'lb', kind: 'lb', x: 300, y: 280, n: 2 }], edges: [['users', 'lb']] });
      if (lone.checks.some(c => c.metric === 'avail' && c.pass)) out.push(`${C.id}: a lone load balancer passes an availability test`);
    }
    return { out, n: E.data.length };
  });
  bad.push(...eng.out);

  /* ---------- the traffic shapes hard challenges use (RigModel.solve: hot, fanout, scatter; paused consumers) ---------- */
  const shapes = await X(() => {
    const out = [], near = (a, b) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), RigModel = window.LR_RIG.RigModel;
    const U = { id: 'u', kind: 'client' };
    /* hot key: 10 NoSQL nodes at 15,000 each, 25% on one key -> usable 150,000 / (10 x 0.25 + 0.75) */
    const h = RigModel.solve({ nodes: [U, { id: 'w', kind: 'web', n: 100 }, { id: 'd', kind: 'nosql', n: 10 }], edges: [['u', 'w'], ['w', 'd']], rps: 40000, reads: 0, hot: 0.25 });
    if (!near(h.node.d.util, 40000 / (150000 / 3.25))) out.push('hot key utilisation ' + h.node.d.util);
    const h0 = RigModel.solve({ nodes: [U, { id: 'w', kind: 'web', n: 100 }, { id: 'd', kind: 'nosql', n: 10 }], edges: [['u', 'w'], ['w', 'd']], rps: 40000, reads: 0 });
    if (!near(h0.node.d.util, 40000 / 150000)) out.push('without a hot key the spread should be even: ' + h0.node.d.util);
    /* a CDN is not affected by a hot key */
    const c = RigModel.solve({ nodes: [U, { id: 'c', kind: 'cdn', hit: 1 }], edges: [['u', 'c']], rps: 300000, reads: 1, hot: 0.9 });
    if (!near(c.node.c.util, 300000 / 400000)) out.push('a CDN was slowed by a hot key');
    /* fan-out: 1,000 writes a second into a cache become 5,000; a queue in between is not multiplied */
    const f = RigModel.solve({ nodes: [U, { id: 'a', kind: 'app', n: 10 }, { id: 'k', kind: 'cache' }], edges: [['u', 'a'], ['a', 'k']], rps: 1000, reads: 0, fanout: 5 });
    if (!near(f.node.k.writes, 5000)) out.push('fan-out writes ' + f.node.k.writes);
    const fq = RigModel.solve({ nodes: [U, { id: 'a', kind: 'app', n: 10 }, { id: 'q', kind: 'queue' }, { id: 'w', kind: 'worker', n: 10 }, { id: 'k', kind: 'cache' }], edges: [['u', 'a'], ['a', 'q'], ['q', 'w'], ['w', 'k']], rps: 1000, reads: 0, fanout: 5 });
    if (!near(fq.node.q.writes, 1000) || !near(fq.node.k.writes, 5000)) out.push('fan-out through a queue: queue ' + fq.node.q.writes + ', cache ' + fq.node.k.writes);
    /* a lost copy is 1/fanout of a request: half the copies lost -> about half the posts' worth failed, not 2.5x */
    const fl = RigModel.solve({ nodes: [U, { id: 'a', kind: 'app', n: 10 }, { id: 'k', kind: 'cache', cap: 2500 }], edges: [['u', 'a'], ['a', 'k']], rps: 1000, reads: 0, fanout: 5 });
    if (fl.failed > 1000 || fl.failed < 400) out.push('failed fan-out copies counted as ' + fl.failed + ' of 1,000 requests');
    /* scatter: every read asks every shard, so 4 shards add no read capacity; writes still spread */
    const sc = RigModel.solve({ nodes: [U, { id: 'w', kind: 'web', n: 100 }, { id: 'd', kind: 'nosql', n: 2, shards: 4 }], edges: [['u', 'w'], ['w', 'd']], rps: 20000, reads: 1, scatter: true });
    if (!near(sc.node.d.util, 20000 / 30000)) out.push('scatter read utilisation ' + sc.node.d.util);
    /* a consumer whose database is down stops taking jobs: they wait in the queue */
    const pz = RigModel.solve({ nodes: [U, { id: 'a', kind: 'app', n: 10 }, { id: 'q', kind: 'queue' }, { id: 'w', kind: 'worker', n: 10 }, { id: 'd', kind: 'sql', down: 1 }], edges: [['u', 'a'], ['a', 'q'], ['q', 'w'], ['w', 'd']], rps: 1000, reads: 0 });
    if (!near(pz.node.q.held, 1000) || pz.failed > 1) out.push('paused consumers: held ' + pz.node.q.held + ', failed ' + pz.failed);
    const E = window.LR_CH_ENGINE, hard = E.data.filter(C => C.level === 'hard' && (C.source || 'interview') === 'interview');
    return { out, hard: hard.length, shaped: hard.filter(C => C.traffic.hot || C.traffic.fanout > 1 || C.traffic.scatter).length };
  });
  bad.push(...shapes.out);
  if (shapes.hard < 25) bad.push(`only ${shapes.hard} hard challenges`);
  if (shapes.shaped < 8) bad.push(`only ${shapes.shaped} hard challenges use a traffic shape`);

  /* ---------- the tabs and the library ---------- */
  await X(() => localStorage.setItem('lr.build', JSON.stringify({ nodes: [{ id: 'users', kind: 'client', x: 80, y: 280, label: 'Users' }, { id: 'lb', kind: 'lb', x: 270, y: 280 }], edges: [['users', 'lb']], rps: 2000, reads: 0.9 })));
  const freeBefore = await X(() => localStorage.getItem('lr.build'));
  await page.click('#area-bar [data-step="build"]');
  await page.waitForSelector('.ch-lib');
  if (await X(() => location.hash) !== '#/build/challenges') bad.push('library route: ' + await X(() => location.hash));
  const rows = await page.$$eval('.ch-rows [data-ch]', bs => bs.length);
  if (rows !== eng.n) bad.push(`library shows ${rows} of ${eng.n} challenges`);
  await page.fill('#ch-q', 'rate limit');
  const found = await page.$$eval('.ch-rows [data-ch]', bs => bs.map(b => b.dataset.ch));
  if (!found.includes('rate-limiter') || found.includes('url-shortener')) bad.push('search "rate limit" found ' + found);
  await page.fill('#ch-q', '');
  await page.click('[data-f="st"][data-v="done"]');
  if (!(await page.$('.ds-note'))) bad.push('status filter "Passed" should be empty at first');
  await page.click('[data-f="st"][data-v="all"]');

  /* ---------- one challenge ---------- */
  await page.click('[data-ch="url-shortener"]');
  await page.waitForSelector('#ch-run');
  if (await X(() => location.hash) !== '#/build/c/url-shortener') bad.push('challenge route: ' + await X(() => location.hash));
  const start = await X(() => window.LR_BUILD.state.B.nodes.map(n => n.kind).join());
  if (start !== 'client') bad.push('a challenge should start with only Users, got ' + start);
  for (const t of ['req', 'nums', 'tests', 'hints', 'problem']) {
    await page.click(`[data-bt="${t}"]`);
    const txt = await page.$eval('#ch-bp', e => e.textContent.trim());
    if (txt.length < 60) bad.push(`brief tab ${t} is nearly empty`);
  }
  if (!(await page.$eval('#ch-bp', e => e.textContent)).includes('sho.rt')) bad.push('problem tab lacks the brief');
  await page.click('[data-bt="nums"]');
  if (!(await page.$eval('#ch-bp', e => e.textContent)).includes('12k')) bad.push('numbers tab lacks the peak');
  if (!(await page.$eval('.ch-fixed', e => e.textContent)).includes('99%')) bad.push('reads are not fixed by the challenge');

  /* hints: one at a time, remembered */
  await page.click('[data-bt="hints"]');
  await page.click('#ch-hint'); await page.click('#ch-hint');
  const hints = await page.$$eval('.ch-hl li', l => l.length);
  if (hints !== 2) bad.push('two hint clicks showed ' + hints);
  if ((await X(() => window.LR_CH.progress('url-shortener').hints)) !== 2) bad.push('hints not saved in progress');

  /* tests on an empty canvas fail, with the reason named */
  await page.click('#ch-run');
  await page.waitForFunction(() => window.LR_CH.state.chRes && !window.LR_CH.state.chBusy, null, { timeout: 30000 });
  const sum0 = await page.$eval('.ch-sum', e => e.textContent);
  const NU = await X(() => window.LR_CH_ENGINE.checks(window.LR_CH.by['url-shortener']).length);
  if (new RegExp(`^\\s*${NU} of ${NU}`).test(sum0) || !/^\s*0 of/.test(sum0)) bad.push('an empty canvas passed some tests: ' + sum0);
  if (await page.$('#ch-res .c-ok')) bad.push('an empty canvas shows a passing test');
  if (!(await page.$eval('.ch-assess', e => e.textContent)).includes('Users are not connected')) bad.push('assessment does not say Users are not connected');

  /* the reference design, opened from the saved-designs path the learner would use, passes from the button */
  await X(() => { const C = window.LR_CH.by['url-shortener']; window.LR_BUILD.open({ nodes: C.reference.nodes.map(n => Object.assign({}, n)), edges: C.reference.edges, rps: 4000, reads: 0.99 }, 'test'); });
  await page.waitForSelector('#ch-run');
  await page.click('#ch-run');
  await page.waitForFunction(() => window.LR_CH.state.chRes && !window.LR_CH.state.chBusy, null, { timeout: 30000 });
  const sum1 = await page.$eval('.ch-sum', e => e.textContent);
  if (!new RegExp(`${NU} of ${NU}`).test(sum1)) bad.push('the reference built on the canvas does not pass: ' + sum1);
  const p = await X(() => window.LR_CH.progress('url-shortener'));
  if (!p.solved || p.best !== NU || p.runs !== 2) bad.push('progress after passing: ' + JSON.stringify(p));
  if (!(await X(() => localStorage.getItem('lr.build.ch.url-shortener.d')))) bad.push('challenge design not saved');

  /* a run's chart, and the stale warning after a change */
  await page.click('[data-tl="0"]');
  if (!(await page.$('#ch-tl-0 svg'))) bad.push('the run chart did not open');
  if (!(await page.$eval('#ch-stale', e => e.hidden))) bad.push('stale warning shown before any change');
  await X(() => { const L = window.LR_BUILD; L.state.sel = 'app'; L.remove('cache'); });
  await page.waitForTimeout(400);
  if (await page.$eval('#ch-stale', e => e.hidden)) bad.push('stale warning missing after removing the cache');
  await X(() => window.LR_BUILD.undo());

  /* watch a test live on the canvas */
  await page.click('[data-play="peak"]');
  await page.waitForTimeout(700);
  const bar = await page.$eval('#bd-scenbar', e => e.hidden ? '' : e.textContent);
  if (!bar.includes('Test: Peak traffic')) bad.push('live replay bar: ' + bar);
  await page.click('#bd-stop');
  if (await X(() => !!window.LR_CH.state.chPlay)) bad.push('Stop did not end the replay');

  /* the reference: hidden, two steps to show, comparison and flow */
  if (await page.$('#ch-ref-rig')) bad.push('the reference is visible before asking');
  await page.click('#ch-ref-show');
  if (await page.$('#ch-ref-rig')) bad.push('the reference opened on the first click');
  await page.click('#ch-ref-show');
  await page.waitForSelector('#ch-ref-rig svg');
  const cmpRows = await page.$$eval('.ch-cmp tbody tr', r => r.length);
  if (cmpRows !== NU + 1) bad.push(`comparison rows: ${cmpRows}, expected ${NU + 1} (every test and the total)`);
  const s1 = await page.$eval('.ch-flow p', e => e.textContent);
  await page.click('#chf-fw');
  const s2 = await page.$eval('.ch-flow p', e => e.textContent);
  const k2 = await page.$eval('.ch-flow .lr-steps', e => e.dataset.k);
  if (s1 === s2 || k2 !== '2') bad.push('flow stepper did not move');
  if (!(await page.$('#ch-ref-rig .rig-n.bd-sel'))) bad.push('flow step does not highlight its part');
  if (!(await X(() => window.LR_CH.progress('url-shortener').ref))) bad.push('viewing the reference is not recorded');

  /* back to the library: progress shows; the browser's Back returns to the challenge */
  await page.click('#ch-back');
  await page.waitForSelector('.ch-lib');
  if (!(await page.$('[data-ch="url-shortener"] .ds-st.done'))) bad.push('library does not show the passed challenge');
  if (!(await page.textContent('#area-bar .on .ab-n')).startsWith('1 of ')) bad.push('the bar does not show the passed challenge');
  await page.goBack(); await page.waitForSelector('#ch-run');
  if (await X(() => location.hash) !== '#/build/c/url-shortener') bad.push('Back did not return to the challenge');

  /* the free playground keeps its own design */
  await page.click('#ch-back'); await page.click('#ab-play');
  await page.waitForSelector('#build [data-preset]');
  if (await X(() => location.hash) !== '#/build') bad.push('free route: ' + await X(() => location.hash));
  if (await X(() => localStorage.getItem('lr.build')) !== freeBefore) bad.push('the free playground design was changed by the challenge');
  const freeKinds = await X(() => window.LR_BUILD.state.B.nodes.map(n => n.kind).join());
  if (freeKinds !== 'client,lb') bad.push('free playground shows ' + freeKinds);
  /* in the free playground a load balancer with nothing behind it now drops requests */
  const errPct = await X(() => window.LR_BUILD.solve().errPct);
  if (errPct < 99) bad.push('a lone load balancer answers requests in the free playground: ' + errPct);

  /* from a lesson: the final step of a problem lesson offers "Now build it yourself", which opens an empty canvas */
  await page.evaluate(() => { location.hash = '#/system-design/inventory-hold'; });
  await page.waitForSelector('#sd-arch-chip');
  await page.click('#sd-arch-chip');
  await page.click('[data-artab="5"]');
  const cta = await page.$('#ar-body [data-chgo]');
  if (!cta) bad.push('no "Now build it yourself" on the stock reservation lesson');
  else {
    await cta.click();
    await page.waitForSelector('#ch-run');
    if (await X(() => location.hash) !== '#/build/c/flash-sale-build') bad.push('lesson button opened ' + await X(() => location.hash));
    if (await X(() => window.LR_BUILD.state.B.nodes.length) !== 1) bad.push('the lesson challenge did not start empty');
    if (await page.$('#ch-ref-rig')) bad.push('the lesson challenge shows the reference without asking');
  }
  /* LR2-UX-001: a problem with no challenge of its own offers one that lists it (chat -> a live chat challenge) */
  const lessons = await X(() => ({ chat: (window.LR_CH.forLesson('problem', 'chat') || {}).id, caching: (window.LR_CH.forLesson('concept', 'caching') || {}).id }));
  if (!['live-chat', 'messenger'].includes(lessons.chat)) bad.push('the chat problem offers ' + lessons.chat);
  /* ... and one click from the top of the problem, before stepping through it */
  await page.evaluate(() => { location.hash = '#/system-design/url-shortener'; });
  await page.waitForSelector('.sd-tools [data-chgo]');
  await page.click('.sd-tools [data-chgo]');
  await page.waitForSelector('#ch-run');
  if (await X(() => location.hash) !== '#/build/c/url-shortener') bad.push('"Build it yourself" at the top opened ' + await X(() => location.hash));
  if (!lessons.caching) bad.push('the caching concept offers no challenge');
  await page.click('#ch-back'); await page.waitForSelector('.ch-lib');
  await page.click('#ch-more'); await page.waitForSelector('#ch-morep');
  await page.click('[data-fc="src"][data-v="lesson"]');
  const fromLessons = await page.$$eval('.ch-rows [data-ch]', bs => bs.map(b => b.dataset.ch));
  if (!fromLessons.length || fromLessons.some(id => !id.endsWith('-build'))) bad.push('"After a lesson" filter shows ' + fromLessons);
  if (!(await page.$eval('#ch-more', e => e.textContent)).includes('1')) bad.push('More filters does not count the active filter');
  await page.click('#ch-clear');
  if (await page.$$eval('.ch-rows [data-ch]', bs => bs.length) !== eng.n) bad.push('Clear filters did not bring every challenge back');

  /* practice by company: one section per company with a sourced report, then general practice; filters narrow it */
  await page.click('[data-f="view"][data-v="co"]');
  const byCo = await page.$$eval('.ch-co-g', gs => gs.map(g => ({ co: g.dataset.co, ids: [...g.querySelectorAll('[data-ch]')].map(b => b.dataset.ch), asked: g.querySelectorAll('.ch-asked').length, head: g.querySelector('h2').textContent })));
  const want = await X(() => { const n = {}; window.LR_CH.data.forEach(C => [...new Set((C.reported || []).map(r => r.company))].forEach(c => (n[c] = n[c] || []).push(C.id))); return n; });
  const general = await X(() => window.LR_CH.data.filter(C => !(C.reported || []).length).map(C => C.id));
  if (!Object.keys(want).length) bad.push('no challenge has a sourced company report');
  for (const [co, ids] of Object.entries(want)) {
    const g = byCo.find(x => x.co === co);
    if (!g) { bad.push('company view has no section for ' + co); continue; }
    if (g.ids.slice().sort().join() !== ids.slice().sort().join()) bad.push(`${co} section shows ${g.ids.length}, expected ${ids.length}`);
    if (g.asked < ids.length) bad.push(`${co} rows do not quote how the question was asked`);
  }
  const gen = byCo.find(x => x.co === 'general');
  if (!gen || gen.ids.slice().sort().join() !== general.slice().sort().join()) bad.push('General practice section does not hold exactly the unreported challenges');
  if (gen && gen.asked) bad.push('General practice rows show a company quote');
  if (!gen || !gen.head.includes('1/')) bad.push('General practice progress does not count the passed url-shortener: ' + (gen && gen.head));
  if (await page.$('.ch-co-g img')) bad.push('company view shows a logo');
  if (!(await page.$('#ch-morep'))) await page.click('#ch-more');
  const firstCo = Object.keys(want)[0];
  await page.click(`[data-fc="co"][data-v="${firstCo}"]`);
  const onlyCo = await page.$$eval('.ch-co-g', gs => gs.map(g => g.dataset.co));
  if (onlyCo.join() !== firstCo) bad.push(`company filter ${firstCo} shows sections ${onlyCo}`);
  await page.click(`[data-fc="co"][data-v="${firstCo}"]`);
  await page.click('[data-fc="time"][data-v="short"]');
  const shortMins = await page.$$eval('.ch-rows [data-ch]', bs => bs.map(b => window.LR_CH.by[b.dataset.ch].minutes));
  if (!shortMins.length || shortMins.some(m => m > 35)) bad.push('Time "up to 35 min" shows ' + shortMins);
  await page.click('[data-fc="time"][data-v="all"]');
  await page.click('[data-fc="exp"][data-v="staff"]');
  const staff = await page.$$eval('.ch-rows [data-ch]', bs => bs.map(b => window.LR_CH.by[b.dataset.ch].experience || []));
  if (!staff.length || staff.some(e => !e.includes('staff'))) bad.push('Experience "Staff" shows challenges without staff');
  await page.click('[data-fc="exp"][data-v="all"]');
  await page.click('[data-fc="cc"][data-v="geospatial"]'); await page.click('[data-fc="cc"][data-v="search"]');
  const ccIds = (await page.$$eval('.ch-rows [data-ch]', bs => bs.map(b => b.dataset.ch))).sort();
  const ccWant = (await X(() => window.LR_CH.data.filter(C => (C.concepts || []).some(c => c === 'geospatial' || c === 'search')).map(C => C.id))).sort();
  if (ccIds.join() !== [...new Set(ccWant)].join()) bad.push('Concepts filter (any of geospatial, search) shows ' + ccIds);
  await page.click('#ch-clear');
  await page.click('[data-f="view"][data-v="all"]');

  /* a hard challenge's brief names its traffic shape */
  await page.evaluate(() => { location.hash = '#/build/c/viral-tweets'; });
  await page.waitForFunction(() => location.hash.endsWith('viral-tweets') && document.querySelector('#ch-run'));
  await page.click('[data-bt="nums"]');
  const nums = await page.$eval('#ch-bp', e => e.textContent);
  if (!nums.includes('Hottest key') || !nums.includes('40%')) bad.push('the Numbers tab does not explain the hot key: ' + nums.slice(0, 120));

  /* where a challenge comes from: a sourced report, or general practice */
  await page.evaluate(() => { location.hash = '#/build/c/parking-payments'; });
  await page.waitForSelector('#ch-run');
  const orig = await page.$eval('.ch-orig', e => ({ t: e.textContent, a: [...e.querySelectorAll('a')].map(a => a.href) }));
  if (!orig.t.includes('Reported in interviews') || !orig.t.includes('Amazon') || !orig.t.includes('not affiliated with') || !orig.a.every(h => h.startsWith('https://'))) bad.push('reported origin: ' + orig.t.slice(0, 80));
  await page.evaluate(() => { location.hash = '#/build/c/flash-sale-build'; });
  await page.waitForFunction(() => location.hash.endsWith('flash-sale-build') && document.querySelector('.ch-orig'));
  if (!(await page.$eval('.ch-orig', e => e.textContent)).includes('General interview practice')) bad.push('a challenge without reports is not labelled general practice');

  /* ---------- part 7: guided path, interview mode, daily fix, My Plan ---------- */
  const openDesign = (id, which) => page.evaluate(([id, which]) => { const C = window.LR_CH.by[id], d = which === 'ref' ? C.reference : C.bad[which];
    window.LR_BUILD.open({ nodes: d.nodes.map(n => Object.assign({}, n)), edges: d.edges.map(e => [...e]), rps: C.traffic.rps, reads: C.traffic.reads }, 'test'); }, [id, which]);
  const runOnce = async () => { await page.click('#ch-run'); await page.waitForFunction(() => !window.LR_CH.state.chBusy && document.querySelector('.ch-sum'), null, { timeout: 90000 }); };
  /* guided: the path names the first failing scenario and that test's own fix */
  await page.evaluate(() => { location.hash = '#/build/c/text-sharing'; });
  await page.waitForFunction(() => location.hash.endsWith('text-sharing') && document.querySelector('.ch-guide'));
  if (!(await page.$eval('.ch-guide', e => e.textContent)).includes('Start with')) bad.push('guided path does not say where to start before a run');
  await openDesign('text-sharing', 0); await runOnce();
  const gp = await page.evaluate(() => { const R = window.LR_CH.state.chRes.E, C = window.LR_CH.state.ch, sc = [...new Set(window.LR_CH_ENGINE.checks(C).map(c => c.scen))];
    const first = sc.find(s => R.checks.some(c => c.scen === s && !c.pass)), c = R.checks.find(x => x.scen === first && !x.pass);
    return { text: document.querySelector('.ch-guide').textContent, fix: c.fix, label: c.label, steps: document.querySelectorAll('.ch-path li').length, n: sc.length, play: document.querySelector('.ch-guide [data-play]').dataset.play, first }; });
  if (!gp.text.includes(gp.label) || !gp.text.includes(gp.fix)) bad.push('guided next step does not quote the first failing test and its fix');
  if (gp.steps !== gp.n || gp.play !== gp.first) bad.push('guided path steps or watch button are wrong');
  const h0 = await X(() => window.LR_CH.progress('text-sharing').hints || 0);
  await page.click('#ch-ghint');
  if (await X(() => window.LR_CH.progress('text-sharing').hints || 0) !== h0 + 1 || !(await page.$('.ch-hl'))) bad.push('"Still stuck?" did not open the next hint');
  const guidedSaved = await X(() => localStorage.getItem('lr.build.ch.text-sharing.d'));

  /* interview: fresh canvas, no hints or reference, CH_IV_RUNS runs, a report from the final design */
  await page.click('[data-chm="interview"]'); await page.waitForSelector('#ch-ivgo');
  if (!(await page.$eval('#ch-run', e => e.hidden))) bad.push('Run the tests is offered before the interview starts');
  await page.click('#ch-ivgo'); await page.waitForSelector('#ch-clock');
  if (await X(() => window.LR_CH.state.B.nodes.length) !== 1) bad.push('the interview did not start on an empty canvas');
  if (await X(() => window.LR_CH.progress('text-sharing').iv ? 0 : 1)) bad.push('the running interview is not stored');
  await page.click('[data-bt="hints"]');
  if (await page.$('#ch-hint') || !(await page.$eval('#ch-bp', e => e.textContent)).includes('closed')) bad.push('hints are open during the interview');
  if (await page.$('#ch-ref-show')) bad.push('the reference can be opened during the interview');
  const runs = await X(() => window.LR_CH.ivRuns);
  for (let i = 0; i < runs; i++) await runOnce();
  if (!(await page.$eval('#ch-run', e => e.disabled))) bad.push(`a test run was allowed after ${runs}`);
  if (await X(() => window.LR_CH.progress('text-sharing').iv.runs) !== runs) bad.push('interview runs not counted');
  /* the clock survives a reload */
  await page.reload(); await page.waitForSelector('#ch-clock');
  if (!/^3[0-4]:\d\d$/.test(await page.$eval('#ch-clock', e => e.textContent))) bad.push('interview clock after reload: ' + await page.$eval('#ch-clock', e => e.textContent));
  await openDesign('text-sharing', 'ref');
  await page.click('#ch-ivdone'); await page.waitForSelector('.ch-ivrep', { timeout: 90000 });
  const ivp = await X(() => window.LR_CH.progress('text-sharing'));
  const ivr = ivp.ivs && ivp.ivs[0];
  if (ivp.iv || !ivr || !ivr.ok || ivr.runs !== runs || ivr.passed !== ivr.total) bad.push('interview report wrong: ' + JSON.stringify(ivp));
  if (!(await page.$eval('.ch-ivrep', e => e.textContent)).includes(`${ivr && ivr.passed} of ${ivr && ivr.total}`)) bad.push('interview report does not show the final tests');
  if (!JSON.parse(await X(() => localStorage.getItem('lr.build.ivlog')) || '[]').some(x => x.id === 'text-sharing')) bad.push('finished interview not logged for My Plan');
  if (await X(() => localStorage.getItem('lr.build.ch.text-sharing.d')) !== guidedSaved) bad.push('the interview changed the guided design');
  /* an interview whose time ran out finishes by itself on reopening */
  await page.click('[data-chm="guided"]');
  await page.evaluate(() => { const k = 'lr.build.ch.url-shortener.p', p = JSON.parse(localStorage.getItem(k) || '{}'); p.iv = { start: Date.now() - 36 * 60 * 1000, runs: 1 }; localStorage.setItem(k, JSON.stringify(p)); location.hash = '#/build/c/url-shortener'; });
  await page.waitForSelector('.ch-ivrep', { timeout: 90000 });
  const tu = await X(() => window.LR_CH.progress('url-shortener'));
  if (tu.iv || !tu.ivs || !tu.ivs[0].timeUp || tu.ivs[0].secs !== 35 * 60) bad.push('timed-out interview not finished: ' + JSON.stringify(tu.ivs && tu.ivs[0]));

  await loadAll(page);   // the page was reloaded above; My Plan's code (LR_PLAN) is in its own bundle
  /* daily fix: the date picks a broken design every test is checked to fail; fixing it is recorded and counted */
  const dp = await X(() => { const L = window.LR_CH, T = window.LR_PLAN.pd.today(); const a = L.dailyPick(T), b = L.dailyPick(T), c = L.dailyPick(window.LR_PLAN.pd.add(T, 1));
    const picks = new Set(); for (let i = 0; i < 60; i++) picks.add(JSON.stringify(L.dailyPick(window.LR_PLAN.pd.add(T, i))));
    return { a, same: JSON.stringify(a) === JSON.stringify(b), pool: L.dailyPool.length, all: L.data.reduce((s, C) => s + (C.bad || []).length, 0), spread: picks.size, c }; });
  if (!dp.same || dp.pool !== dp.all || dp.spread < 30) bad.push('daily pick not stable or not spread: ' + JSON.stringify(dp));
  /* plan with system design: today's fix is a task */
  await page.evaluate(() => { const X = window.LR_PLAN, T = X.pd.today(); X.plan = { role: 'job', topics: ['sd'], level: 'some', target: X.pd.add(T, 60), mins: 60, days: [0, 1, 2, 3, 4, 5, 6], rest: [], goals: ['interview'], start: T, tasks: [] }; X.build(X.plan); X.save(); });
  const bt = await X(() => { const P = window.LR_PLAN.plan, t = P.tasks.filter(t => t.kind === 'build'); const fs = P.tasks.findIndex(t => t.kind === 'sd' && t.ref === 'inventory-hold'), fb = P.tasks.findIndex(t => t.kind === 'build' && t.ref === 'flash-sale-build');
    return { n: t.length, passedQueued: t.some(x => window.LR_CH.progress(x.ref).solved), afterLesson: fs >= 0 && fb > fs }; });
  if (!bt.n || bt.passedQueued || !bt.afterLesson) bad.push('My Plan build challenges: ' + JSON.stringify(bt));
  await page.evaluate(() => { location.hash = '#/build/challenges'; }); await page.waitForSelector('#ch-dgo');
  await page.click('#ch-dgo'); await page.waitForFunction(() => location.hash === '#/build/daily' && document.querySelector('.ch-daily-b'));
  const dd = await X(() => ({ n: window.LR_CH.state.B.nodes.length, bad: window.LR_CH.state.ch.bad[window.LR_CH.state.daily.bad].nodes.length, id: window.LR_CH.state.ch.id }));
  if (dd.id !== dp.a.id || dd.n !== dd.bad) bad.push('daily fix did not open with the broken design: ' + JSON.stringify(dd));
  const keepD = await X(() => localStorage.getItem('lr.build.ch.' + window.LR_CH.state.ch.id + '.d'));
  await runOnce();
  if (await page.$('.ch-sum.ok')) bad.push('the daily broken design passes its tests');
  await openDesign(dp.a.id, 'ref'); await runOnce();
  const rec = await X(() => window.LR_CH.dailyLog()[window.LR_PLAN.pd.today()]);
  if (!rec || !rec.solved || rec.runs !== 2 || rec.id !== dp.a.id) bad.push('daily fix not recorded: ' + JSON.stringify(rec));
  if (await X(() => window.LR_CH.dailyStreak()) !== 1) bad.push('daily streak is not 1');
  if (await X(() => localStorage.getItem('lr.build.ch.' + window.LR_CH.state.ch.id + '.d')) !== keepD) bad.push('the daily fix overwrote the challenge design');
  if (!(await page.$eval('.ch-daily-b', e => e.textContent)).includes('Fixed')) bad.push('daily banner does not say fixed');
  await page.evaluate(() => { location.hash = '#/plan'; }); await page.waitForTimeout(400);
  const pt = await X(() => { const T = window.LR_PLAN.pd.today(); return window.LR_PLAN.plan.tasks.filter(t => t.kind === 'daily' && t.ref === T); });
  if (pt.length !== 1 || !pt[0].done) bad.push('My Plan has no finished daily fix today: ' + JSON.stringify(pt));
  const ivDone = await X(() => window.LR_PLAN.plan.tasks.some(t => t.kind === 'interview' && t.done));
  /* a plan interview task on today counts the system design interview finished above */
  await page.evaluate(() => { const X = window.LR_PLAN, T = X.pd.today(); X.plan.tasks.push({ kind: 'interview', title: 'Mock interview', mins: 30, id: 'tiv', ord: 0, date: T, pin: true, done: 0 }); X.save(); location.hash = '#/build/challenges'; });
  await page.waitForSelector('.ch-lib'); await page.evaluate(() => { location.hash = '#/plan'; }); await page.waitForTimeout(400);
  if (!(await X(() => window.LR_PLAN.plan.tasks.find(t => t.id === 'tiv').done)) && !ivDone) bad.push('a finished system design interview does not complete a plan interview task');
  /* yesterday's unfinished daily task is dropped, not carried over */
  await page.evaluate(() => { const X = window.LR_PLAN, Y = X.pd.add(X.pd.today(), -1); X.plan.tasks.push({ kind: 'daily', ref: Y, title: 'old', mins: 15, id: 'told', ord: -1, date: Y, pin: true, done: 0 }); X.save(); location.hash = '#/build/challenges'; });
  await page.waitForSelector('.ch-lib'); await page.evaluate(() => { location.hash = '#/plan'; }); await page.waitForTimeout(400);
  if (await X(() => window.LR_PLAN.plan.tasks.some(t => t.id === 'told'))) bad.push("an unfinished daily fix from yesterday was kept");

  if (errors.length) bad.push('page errors: ' + errors.join(' | '));
  await browser.close();
  if (bad.length) { console.error('Interview challenges FAILED:\n  ' + bad.join('\n  ')); process.exit(1); }
  console.log(`Interview challenges: ${eng.n} challenges evaluated (${shapes.hard} hard interview challenges; traffic shapes checked against their formulas) (reference, alternatives, broken and empty designs), library (by difficulty and by company, every filter), brief, hints, tests, live replay, reference, routes, lesson buttons, guided path, interview mode, daily fix and My Plan checked`);
})();
