// Checks the second batch of playground parts, in a real browser:
//   scheduler (a minute's jobs at :00 vs spread; leader and standby), circuit breaker (opens on a failing
//   dependency; fallback vs fail fast; frees callers' connections), service registry (dead instances are
//   dropped after the health check), change data capture (indexing off the user's path), geo index (cell size
//   sets the work per search), data warehouse (partitioning, loads apart from reports, reports on production),
//   the wiring rules, the side panel settings, design files, and the new challenge scenarios.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**', r => r.abort());
  await page.route(/cdn\.jsdelivr\.net/, r => r.abort());
  await page.setContent(html);
  await page.evaluate(() => { location.hash = '#/build'; });
  await page.waitForSelector('#bd-rig svg');
  const bad = [];
  const ok = (cond, msg) => { if (!cond) bad.push(msg); };
  const X = (f, a) => page.evaluate(f, a);

  const parts = await page.$$eval('.bd-part', bs => bs.map(b => b.dataset.add));
  ['cron', 'breaker', 'registry', 'cdc', 'geo', 'dwh'].forEach(k => ok(parts.includes(k), `library is missing ${k}`));
  await page.fill('#bd-pal-q', 'circuit');
  ok((await page.$$eval('.bd-part:not([hidden])', bs => bs.map(b => b.dataset.add))).includes('breaker'), 'searching "circuit" does not find the breaker');
  await page.fill('#bd-pal-q', '');

  /* the model, straight from RigModel */
  const R = await X(() => {
    const S = (nodes, edges, rps, reads, extra) => window.LR_RIG.RigModel.solve(Object.assign({ nodes, edges, rps, reads }, extra || {}));
    const u = { id: 'u', kind: 'client' }, out = {};
    const cr = (spread, t, queue, n) => S([u, { id: 'c', kind: 'cron', jobs: 60000, spread, n: n || 2 }, queue ? { id: 'q', kind: 'queue', n: 2 } : null, { id: 'w', kind: 'worker', n: 10 }, { id: 'd', kind: 'nosql', n: 3 }].filter(Boolean),
      queue ? [['c', 'q'], ['q', 'w'], ['w', 'd']] : [['c', 'w'], ['w', 'd']], 0, .5, { t });
    out.cBurst = cr(false, 0); out.cQuiet = cr(false, 5); out.cSpread = cr(true, 0); out.cQ = cr(false, 0, true);
    const br = (withBr, down, fb, n) => S([u, { id: 'a', kind: 'app', n: n || 6 }, { id: 'c', kind: 'cache' }, { id: 'd', kind: 'sql', replicas: 1 }, withBr ? { id: 'b', kind: 'breaker', fallback: fb } : null, { id: 'x', kind: 'ext', cap: 5000, down }].filter(Boolean),
      [['u', 'a'], ['a', 'c'], ['c', 'd'], ['a', 'd'], withBr ? ['a', 'b'] : ['a', 'x'], withBr ? ['b', 'x'] : null].filter(Boolean), 6000, .8);
    out.bUp = br(false, 0); out.bDirect = br(false, 1); out.bFast = br(true, 1, false); out.bFb = br(true, 1, true); out.bBrUp = br(true, 0, true);
    const ds = (reg, downFor, ttl) => S([u, { id: 'a', kind: 'app', n: 10 }, { id: 'inv', kind: 'app', n: 6, down: 1, downFor }, { id: 'd', kind: 'nosql', n: 3 }, reg ? { id: 'r', kind: 'registry', n: 3, ttl } : null].filter(Boolean),
      [['u', 'a'], ['a', 'inv'], ['inv', 'd'], reg ? ['a', 'r'] : null].filter(Boolean), 3000, .8);
    out.dNone = ds(false, 20); out.dEarly = ds(true, 2, 5); out.dLate = ds(true, 8, 5);
    const cd = (cdc, down) => S([u, { id: 'a', kind: 'app', n: 10 }, { id: 'd', kind: 'nosql', n: 3 }, cdc ? { id: 'cdc', kind: 'cdc' } : null, cdc ? { id: 'k', kind: 'kafka' } : null, cdc ? { id: 'w', kind: 'worker', n: 8 } : null, { id: 's', kind: 'search', n: 3, shards: 2, down }].filter(Boolean),
      [['u', 'a'], ['a', 'd'], ['a', 's'], cdc ? ['d', 'cdc'] : null, cdc ? ['cdc', 'k'] : null, cdc ? ['k', 'w'] : null, cdc ? ['w', 's'] : null].filter(Boolean), 2000, .5);
    out.xDual = cd(false, 3); out.xCdc = cd(true, 3); out.xCdcUp = cd(true, 0);
    out.geo = [0, 1, 2, 3, 4].map(cell => S([u, { id: 'a', kind: 'app', n: 20 }, { id: 'g', kind: 'geo', n: 4, cell }], [['u', 'a'], ['a', 'g']], 1000, .9, { radius: 1, density: 500 }));
    const wh = (dwh, part, loaded) => S([u, { id: 'a', kind: 'app', n: 20 }, { id: 'd', kind: 'sql', replicas: 2 }, dwh ? { id: 'w', kind: 'dwh', n: 6, part } : null,
      loaded ? { id: 'cdc', kind: 'cdc' } : null, loaded ? { id: 'k', kind: 'kafka' } : null, loaded ? { id: 'l', kind: 'worker', n: 4 } : null].filter(Boolean),
      [['u', 'a'], ['a', 'd'], dwh ? ['a', 'w'] : null, loaded ? ['d', 'cdc'] : null, loaded ? ['cdc', 'k'] : null, loaded ? ['k', 'l'] : null, loaded ? ['l', 'w'] : null].filter(Boolean), 5000, .8, { olap: .0004, scan: 400, days: 7, keep: 365 });
    out.wNone = wh(false); out.wFull = wh(true, false, true); out.wPart = wh(true, true, true); out.wEmpty = wh(true, true, false);
    const pick = M => ({ err: M.errPct, p50: M.p50, p95: M.p95, node: Object.fromEntries(Object.entries(M.node).map(([k, r]) => [k, { offered: r.offered, served: r.served, failed: r.failed, util: r.util, held: r.held, open: r.open, facts: r.facts }])) });
    return Object.fromEntries(Object.entries(out).map(([k, M]) => [k, Array.isArray(M) ? M.map(pick) : pick(M)]));
  });
  /* scheduler */
  ok(Math.abs(R.cBurst.node.w.offered - 60000) < 1 && R.cBurst.err > 90, `cron: 60,000 jobs at :00 should all land in one second and overload 10 workers: ${R.cBurst.node.w.offered}, ${R.cBurst.err}%`);
  ok(R.cQuiet.node.w.offered === 0, `cron: nothing should start at :05 when jobs are not spread: ${R.cQuiet.node.w.offered}`);
  ok(Math.abs(R.cSpread.node.w.offered - 1000) < 1 && R.cSpread.err < 1, `cron: spread jobs should arrive at 1,000 a second: ${R.cSpread.node.w.offered}, ${R.cSpread.err}%`);
  ok(R.cQ.node.q.held > 50000 && R.cQ.err < 1, `cron: a queue should hold the :00 burst instead of failing it: held ${R.cQ.node.q.held}, ${R.cQ.err}%`);
  /* circuit breaker and connection pools */
  ok(R.bUp.err < 1 && R.bBrUp.err < 1 && !R.bBrUp.node.b.open, `breaker: closed when the provider is healthy: ${R.bUp.err}%, ${R.bBrUp.err}%, open ${R.bBrUp.node.b.open}`);
  ok(R.bDirect.err > 25, `breaker: without one, 2 s timeouts should hold the app servers' connections and fail reads too: ${R.bDirect.err}%`);
  ok(R.bFast.node.b.open && Math.abs(R.bFast.err - 20) < 1, `breaker: open and failing fast should fail only the writes (20%): ${R.bFast.err}%`);
  ok(R.bFb.node.b.open && R.bFb.err < 1, `breaker: with a fallback nothing should fail: ${R.bFb.err}%`);
  ok(R.bDirect.node.a.facts.some(f => f[0] === 'Held by slow calls'), 'breaker: the app servers should explain that slow calls hold their connections');
  /* service registry */
  ok(R.dNone.err > 10, `registry: without one a dead instance keeps a sixth of the calls: ${R.dNone.err}%`);
  ok(R.dEarly.err > 10 && R.dLate.err < 1, `registry: calls stop going to the dead instance only after the health check (5 s): ${R.dEarly.err}% at 2 s, ${R.dLate.err}% at 8 s`);
  ok(R.dNone.node.inv.facts.some(f => f[0] === 'Sent to dead instances'), 'registry: the callee should say calls went to dead instances');
  /* change data capture */
  ok(R.xDual.err > 40, `cdc: writing to a dead index inside the request should fail the writes as well as the searches: ${R.xDual.err}%`);
  ok(Math.abs(R.xCdc.err - 50) < 1 && R.xCdc.node.k.held > 0, `cdc: with a change feed only the searches fail and the edits wait in Kafka: ${R.xCdc.err}%, held ${R.xCdc.node.k.held}`);
  ok(Math.abs(R.xCdcUp.node.s.offered - 2000) < 1 && R.xCdcUp.err < 1, `cdc: the index should get the searches from the app and every edit from the indexers: ${R.xCdcUp.node.s.offered}`);
  /* geo index: 1 km searches at 500 per km² are cheapest with 1.2 km cells */
  const gu = R.geo.map(M => M.node.g.util);
  ok(gu[2] === Math.min(...gu) && gu[0] > gu[2] * 10 && gu[3] > gu[2] * 2, `geo: 1.2 km cells should be cheapest for a 1 km search: ${gu.map(x => x.toFixed(2))}`);
  ok(R.geo[0].p95 > R.geo[2].p95, `geo: checking thousands of points should be slower: ${R.geo[0].p95} vs ${R.geo[2].p95}`);
  /* data warehouse */
  ok(R.wNone.node.d.util > 1 && R.wNone.err > 5, `dwh: 400 GB reports on the production database should overload it: ${R.wNone.node.d.util}, ${R.wNone.err}%`);
  ok(R.wFull.node.w.util > 10 && R.wPart.node.w.util < .8, `dwh: partitioning by day should cut the work about 52 times: ${R.wFull.node.w.util} -> ${R.wPart.node.w.util}`);
  ok(R.wFull.node.w.served >= 999, `dwh: loads should not fail behind slow reports: ${R.wFull.node.w.served}`);
  ok(R.wPart.node.d.util < .8 && R.wPart.err < .1, `dwh: with a warehouse the shop's database should only see shop traffic: ${R.wPart.node.d.util}, ${R.wPart.err}%`);
  ok(R.wEmpty.node.w.offered < 2 && R.wPart.node.w.offered > 1000, `dwh: only loaders fill the warehouse: ${R.wEmpty.node.w.offered} vs ${R.wPart.node.w.offered}`);

  /* wiring rules, in the editor */
  const W = await X(() => {
    const L = window.LR_BUILD, B = L.state.B;
    B.nodes = [{ id: 'users', kind: 'client', x: 80, y: 280 }]; B.edges = [];
    const add = (k, x, y) => { L.state.sel = null; L.add(k, x, y, false); return L.state.sel; };
    const id = { app: add('app', 340, 280), db: add('nosql', 480, 280), cdc: add('cdc', 620, 280), k: add('kafka', 760, 280), w: add('worker', 760, 400), cr: add('cron', 200, 420),
      br: add('breaker', 480, 420), x: add('ext', 620, 420), reg: add('registry', 340, 120), g: add('geo', 480, 120), dw: add('dwh', 620, 120), s: add('search', 760, 120) };
    const can = (a, b) => L.canLink(id[a] || a, id[b] || b).ok;
    return { dbCdc: can('db', 'cdc'), dbK: can('db', 'k'), appCdc: can('app', 'cdc'), cdcK: can('cdc', 'k'), cdcW: can('cdc', 'w'), crK: can('cr', 'k'), crDb: can('cr', 'db'), appCr: can('app', 'cr'),
      appBr: can('app', 'br'), brX: can('br', 'x'), appReg: can('app', 'reg'), regAny: can('reg', 'app'), appG: can('app', 'g'), gAny: can('g', 'app'), wDw: can('w', 'dw'), dwAny: can('dw', 'app'), wS: can('w', 's'), id };
  });
  [['dbCdc', true], ['dbK', false], ['appCdc', false], ['cdcK', true], ['cdcW', false], ['crK', true], ['crDb', false], ['appCr', false], ['appBr', true], ['brX', true], ['appReg', true], ['regAny', false],
    ['appG', true], ['gAny', false], ['wDw', true], ['dwAny', false], ['wS', true]].forEach(([k, v]) => ok(W[k] === v, `wiring rule ${k} should be ${v}`));
  const one = await X(i => { const L = window.LR_BUILD; L.state.B.edges.push([i.br, i.x]); return L.canLink(i.br, i.s).ok; }, W.id);
  ok(one === false, 'a breaker should guard only one dependency');

  /* side panel: each part shows its own settings, and they change the model */
  const choose = async id => { await page.click(`#bd-bars [data-pick="${id}"]`); };
  for (const [k, need] of [['cr', ['n', 'jobs']], ['br', []], ['reg', ['n', 'ttl']], ['cdc', ['n']], ['g', ['n', 'cell', 'radius', 'density']], ['dw', ['n', 'olap']]]) {
    await choose(W.id[k]);
    const sets = await page.$$eval('#bd-side [data-set]', rs => rs.map(r => r.dataset.set));
    ok(need.every(x => sets.includes(x)) && sets.length === need.length, `side panel for ${k} shows ${sets}, expected ${need}`);
  }
  for (const [k, seg] of [['cr', 'spread'], ['br', 'fallback'], ['dw', 'part']]) {
    await choose(W.id[k]);
    await page.click(`#bd-side [data-seg="${seg}"][data-v="1"]`);
    ok((await X(([i, s]) => window.LR_BUILD.state.B.nodes.find(n => n.id === i)[s], [W.id[k], seg])) === true, `choosing ${seg} did not set it`);
    ok((await page.getAttribute(`#bd-side [data-seg="${seg}"][data-v="1"]`, 'aria-checked')) === 'true', `the ${seg} button is not shown as chosen`);
  }
  await choose(W.id.g);
  await page.$eval('#bd-side [data-set="cell"]', r => { r.value = 3; r.dispatchEvent(new Event('input', { bubbles: true })); });
  ok((await X(i => window.LR_BUILD.state.B.nodes.find(n => n.id === i).cell, W.id.g)) === 3, 'the cell size slider did not set cell');
  ok((await page.textContent('#bd-v-cell')).includes('150 m'), 'the cell size label did not update: ' + await page.textContent('#bd-v-cell'));
  await choose(W.id.reg);
  await page.$eval('#bd-side [data-set="ttl"]', r => { r.value = 4; r.dispatchEvent(new Event('input', { bubbles: true })); });
  ok((await page.textContent('#bd-v-ttl')) === '4 s', 'the health check label did not update');
  /* design files keep the new settings */
  const kept = await X(() => { const L = window.LR_BUILD; const v = L.check({ nodes: [{ id: 'u', kind: 'client', x: 80, y: 280 }, { id: 'c', kind: 'cron', jobs: 60000, spread: true }, { id: 'q', kind: 'queue' }, { id: 'a', kind: 'app' },
    { id: 'b', kind: 'breaker', fallback: true }, { id: 'x', kind: 'ext' }, { id: 'r', kind: 'registry', ttl: 3 }, { id: 'g', kind: 'geo', cell: 1, radius: 5, density: 1000 }, { id: 'w', kind: 'dwh', part: true, olap: .001 }],
    edges: [['u', 'a'], ['c', 'q'], ['q', 'a'], ['a', 'b'], ['b', 'x'], ['a', 'r'], ['a', 'g'], ['a', 'w']] });
    const by = Object.fromEntries(v.design.nodes.map(n => [n.id, n])); return [by.c.jobs, by.c.spread, by.b.fallback, by.r.ttl, by.g.cell, by.g.radius, by.g.density, by.w.part, by.w.olap, v.design.edges.length, v.dropped]; });
  ok(kept.join() === '60000,true,true,3,1,5,1000,true,0.001,8,0', 'a design file lost settings of the new parts: ' + kept);

  /* challenge scenarios: an outside API outage and a search index outage */
  const sc = await X(() => {
    const E = window.LR_CH_ENGINE, T = { rps: 2000, peak: 2000, spike: 2000, reads: .5 };
    const D = { nodes: [{ id: 'u', kind: 'client' }, { id: 'a', kind: 'app', n: 6 }, { id: 'x', kind: 'ext', cap: 2000 }, { id: 's', kind: 'search', n: 3, shards: 2 }, { id: 'd', kind: 'nosql', n: 3 }], edges: [['u', 'a'], ['a', 'x'], ['a', 's'], ['a', 'd']] };
    const e = E.run(D, T, 'extfail'), i = E.run(D, T, 'indexfail'), n = E.run(D, T, 'normal');
    return { e: e.avail, i: i.avail, n: n.avail, eLine: E.scen.extfail.line(T), iLine: E.scen.indexfail.line(T) };
  });
  ok(sc.n > 99.9 && sc.e < 90 && sc.i < 90, `extfail and indexfail should hurt a design that depends on them: ${sc.n}, ${sc.e}, ${sc.i}`);
  ok(/circuit breaker/.test(sc.eLine) && /catch up/.test(sc.iLine), 'scenario stories do not explain themselves');

  if (errors.length) bad.push(...errors.map(e => 'page error: ' + e));
  await browser.close();
  console.log('Playground parts, second batch: scheduler, circuit breaker, service registry, change data capture, geo index and data warehouse modelled, wired, configured, saved and scenario-tested');
  if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
})();
