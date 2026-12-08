// Checks the playground parts added for interview designs, in a real browser:
//   search index (scatter-gather: copies add query capacity, shards add indexing capacity and a longer tail),
//   WebSocket gateway (users online = check rate x poll interval, only messages go on),
//   stream processor (one write per key per window), external API (quota, latency, outage, queue in front),
//   auth service (session lookup vs signed tokens), the wiring rules, the side panel settings, design files,
//   and the challenge scenarios (zone loss leaves an outside API alone, a slow dependency slows it).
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

  /* every new part is in the library */
  const parts = await page.$$eval('.bd-part', bs => bs.map(b => b.dataset.add));
  ['search', 'ws', 'stream', 'ext', 'auth'].forEach(k => ok(parts.includes(k), `library is missing ${k}`));
  await page.fill('#bd-pal-q', 'websocket');
  ok((await page.$$eval('.bd-part:not([hidden])', bs => bs.map(b => b.dataset.add))).includes('ws'), 'searching "websocket" does not find the gateway');
  await page.fill('#bd-pal-q', '');

  /* the model, straight from RigModel: deterministic numbers for small designs */
  const R = await X(() => {
    const S = (nodes, edges, rps, reads, extra) => window.LR_RIG.RigModel.solve(Object.assign({ nodes, edges, rps, reads }, extra || {}));
    const u = { id: 'u', kind: 'client' }, out = {};
    const srch = (n, shards, rps, reads) => S([u, { id: 'a', kind: 'app', n: 40 }, { id: 's', kind: 'search', n, shards }, { id: 'd', kind: 'sql', replicas: 2 }], [['u', 'a'], ['a', 's'], ['a', 'd']], rps, reads);
    out.s24 = srch(2, 4, 5000, .9); out.s44 = srch(4, 4, 5000, .9); out.s28 = srch(2, 8, 5000, .9);
    out.t2 = srch(4, 2, 1500, .99); out.t16 = srch(4, 16, 1500, .99);
    out.w1 = srch(4, 2, 30000, .02); out.w4 = srch(4, 8, 30000, .02);
    const ws = (n, poll, viaWs) => S(viaWs ? [u, { id: 'g', kind: 'ws', n, poll }, { id: 'a', kind: 'app', n: 50 }, { id: 'd', kind: 'nosql', n: 6 }] : [u, { id: 'a', kind: 'app', n: 50 }, { id: 'd', kind: 'nosql', n: 6 }],
      viaWs ? [['u', 'g'], ['g', 'a'], ['a', 'd']] : [['u', 'a'], ['a', 'd']], 50000, .95);
    out.ws2 = ws(2, 5, true); out.ws3 = ws(3, 5, true); out.ws3p10 = ws(3, 10, true); out.noWs = ws(0, 5, false);
    const st = (win, keys, viaStream) => S([u, { id: 'a', kind: 'app', n: 20 }, { id: 'k', kind: 'kafka' }, viaStream ? { id: 'f', kind: 'stream', n: 2, win, keys } : { id: 'f', kind: 'worker', n: 80 }, { id: 'd', kind: 'sql' }],
      [['u', 'a'], ['a', 'k'], ['k', 'f'], ['f', 'd']], 20000, 0);
    out.st10 = st(10, 1000, true); out.st1 = st(1, 1000, true); out.stBig = st(1, 1000000, true); out.noSt = st(0, 0, false);
    const ex = (cap, queued, down, withExt) => S(queued
      ? [u, { id: 'a', kind: 'app', n: 10 }, { id: 'q', kind: 'queue' }, { id: 'w', kind: 'worker', n: 3 }, { id: 'x', kind: 'ext', cap, down }, { id: 'd', kind: 'sql', replicas: 1 }]
      : [u, { id: 'a', kind: 'app', n: 10 }, { id: 'x', kind: 'ext', cap, down }, { id: 'd', kind: 'sql', replicas: 1 }],
      queued ? [['u', 'a'], ['a', 'q'], ['q', 'w'], ['w', 'x'], ['a', 'd']] : (withExt ? [['u', 'a'], ['a', 'x'], ['a', 'd']] : [['u', 'a'], ['a', 'd']]), 2000, .5);
    out.exNone = ex(1000, false, 0, false); out.exSync = ex(5000, false, 0, true); out.exOver = ex(500, false, 0, true); out.exQ = ex(1000, true, 0); out.exOut = ex(5000, false, 1, true);
    const au = (mode, down) => S([u, { id: 'g', kind: 'gateway', n: 2 }, { id: 'au', kind: 'auth', n: 2, mode, down }, { id: 'a', kind: 'app', n: 20 }, { id: 'd', kind: 'sql', replicas: 2 }],
      [['u', 'g'], ['g', 'au'], ['au', 'a'], ['a', 'd']], 8000, .9);
    out.auS = au('session', 0); out.auT = au('token', 0); out.auSd = au('session', 2); out.auTd = au('token', 2);
    const pick = M => ({ err: M.errPct, p50: M.p50, p95: M.p95, p99: M.p99, node: Object.fromEntries(Object.entries(M.node).map(([k, r]) => [k, { offered: r.offered, failed: r.failed, util: r.util, held: r.held, facts: r.facts }])) });
    return Object.fromEntries(Object.entries(out).map(([k, M]) => [k, pick(M)]));
  });
  /* search index */
  ok(R.s24.node.s.util > 1 && R.s24.err > 5, `search: 4.5k queries/s on 2 copies (4k capacity) should overload: ${R.s24.node.s.util}, ${R.s24.err}%`);
  ok(R.s44.node.s.util < 1 && R.s44.err < 1, `search: 4 copies should carry it: ${R.s44.node.s.util}, ${R.s44.err}%`);
  ok(R.s28.node.s.util > 1, `search: more shards must not add query capacity: ${R.s28.node.s.util}`);
  ok(R.t16.p99 > R.t2.p99, `search: 16 shards should have a longer tail than 2: p99 ${R.t2.p99} vs ${R.t16.p99}`);
  ok(R.w1.node.s.util > 1 && R.w4.node.s.util < 1, `search: indexing capacity should grow with shards: ${R.w1.node.s.util} -> ${R.w4.node.s.util}`);
  /* WebSocket gateway */
  ok(R.ws2.err > 5 && R.ws3.err < 1, `ws: 237.5k users online need 3 instances of 100k connections: ${R.ws2.err}% vs ${R.ws3.err}%`);
  ok(Math.abs(R.ws3.node.a.offered - 2500) < 1 && Math.abs(R.noWs.node.a.offered - 50000) < 1, `ws: only messages should reach the app (${R.ws3.node.a.offered}/s, without ws ${R.noWs.node.a.offered}/s)`);
  ok(R.ws3p10.node.g.util > 1, `ws: a 10 s poll interval doubles users online and should overload 3 instances: ${R.ws3p10.node.g.util}`);
  ok(R.ws3.p50 < R.noWs.p50, `ws: checks answered over the connection should be faster: ${R.ws3.p50} vs ${R.noWs.p50}`);
  /* stream processor */
  ok(Math.abs(R.st10.node.d.offered - 100) < 1 && Math.abs(R.st1.node.d.offered - 1000) < 1, `stream: 1,000 keys should write 100/s with a 10 s window and 1,000/s with 1 s: ${R.st10.node.d.offered}, ${R.st1.node.d.offered}`);
  ok(Math.abs(R.stBig.node.d.offered - 20000) < 1, `stream: never more writes than events: ${R.stBig.node.d.offered}`);
  ok(R.noSt.node.d.util > 1 && R.st10.node.d.util < .1, `stream: workers writing every event should overload the database and the processor should not: ${R.noSt.node.d.util}, ${R.st10.node.d.util}`);
  /* external API */
  ok(R.exSync.p95 > R.exNone.p95 + 100 && R.exSync.err < 1, `ext: a synchronous provider call should add about 120 ms to writes: p95 ${R.exNone.p95} -> ${R.exSync.p95}`);
  ok(Math.abs(R.exOver.node.x.failed - 500) < 1 && R.exOver.err > 20, `ext: 1,000 calls/s on a 500/s quota should refuse 500/s: ${R.exOver.node.x.failed}, ${R.exOver.err}%`);
  ok(R.exQ.err < 1 && R.exQ.node.q.held > 0, `ext: a queue with workers sized to the quota should hold the excess, not fail: ${R.exQ.err}%, held ${R.exQ.node.q.held}`);
  ok(R.exOut.err > 40, `ext: a provider outage should fail the writes: ${R.exOut.err}%`);
  /* auth service */
  ok(Math.abs(R.auS.node.au.util - .8) < .01 && Math.abs(R.auT.node.au.util - .008) < .001, `auth: session lookup checks every request, tokens 1 in 100: ${R.auS.node.au.util}, ${R.auT.node.au.util}`);
  ok(R.auSd.err > 99 && R.auTd.err < 2, `auth down: sessions fail everything, tokens only sign-ins: ${R.auSd.err}%, ${R.auTd.err}%`);
  ok(R.auT.p50 < R.auS.p50, `auth: tokens should skip the auth hop for most requests: ${R.auS.p50} vs ${R.auT.p50}`);

  /* wiring rules, in the editor */
  const W = await X(() => {
    const L = window.LR_BUILD, B = L.state.B;
    B.nodes = [{ id: 'users', kind: 'client', x: 80, y: 280 }]; B.edges = [];
    const add = (k, x, y) => { L.state.sel = null; L.add(k, x, y, false); return L.state.sel; };
    const id = { lb: add('lb', 200, 280), app: add('app', 340, 280), k: add('kafka', 480, 200), f: add('stream', 620, 200), c: add('cache', 480, 380), s: add('search', 620, 380), x: add('ext', 620, 480), g: add('ws', 200, 120), au: add('auth', 340, 120) };
    const can = (a, b) => L.canLink(id[a] || a, id[b] || b).ok;
    return { kStream: can('k', 'f'), appStream: can('app', 'f'), streamApp: can('f', 'app'), streamSearch: can('f', 's'), cacheSearch: can('c', 's'), lbExt: can('lb', 'x'), appExt: can('app', 'x'),
      searchAny: can('s', 'app'), extAny: can('x', 'app'), wsApp: can('g', 'app'), authApp: can('au', 'app'), id };
  });
  [['kStream', true], ['appStream', false], ['streamApp', false], ['streamSearch', true], ['cacheSearch', true], ['lbExt', false], ['appExt', true], ['searchAny', false], ['extAny', false], ['wsApp', true], ['authApp', true]]
    .forEach(([k, v]) => ok(W[k] === v, `wiring rule ${k} should be ${v}`));

  /* side panel: each part shows its own settings, and they change the model */
  const choose = async id => { await page.click(`#bd-bars [data-pick="${id}"]`); };
  for (const [k, need] of [['s', ['n', 'shards']], ['g', ['n', 'poll']], ['f', ['n', 'win', 'keys']], ['x', ['cap']], ['au', ['n']]]) {
    await choose(W.id[k]);
    const sets = await page.$$eval('#bd-side [data-set]', rs => rs.map(r => r.dataset.set));
    ok(need.every(x => sets.includes(x)) && sets.length === need.length, `side panel for ${k} shows ${sets}, expected ${need}`);
  }
  await choose(W.id.x);
  ok(!(await page.$$eval('#bd-side [data-set="n"]', r => r.length)) && (await page.textContent('#bd-kill')).includes('Provider outage'), 'the external API should have no instances slider and an outage button');
  await choose(W.id.au);
  await page.click('#bd-side [data-amode="token"]');
  ok((await X(i => window.LR_BUILD.state.B.nodes.find(n => n.id === i).mode, W.id.au)) === 'token', 'choosing signed tokens did not set the auth mode');
  ok((await page.getAttribute('#bd-side [data-amode="token"]', 'aria-checked')) === 'true', 'the signed tokens button is not shown as chosen');
  await choose(W.id.g);
  await page.$eval('#bd-side [data-set="poll"]', r => { r.value = 12; r.dispatchEvent(new Event('input', { bubbles: true })); });
  ok((await X(i => window.LR_BUILD.state.B.nodes.find(n => n.id === i).poll, W.id.g)) === 12, 'the poll interval slider did not set poll');
  ok((await page.textContent('#bd-v-poll')) === '12 s', 'the poll interval label did not update');
  /* design files keep the new settings */
  const kept = await X(() => { const L = window.LR_BUILD; const v = L.check({ nodes: [{ id: 'u', kind: 'client', x: 80, y: 280 }, { id: 'g', kind: 'ws', poll: 9 }, { id: 'a', kind: 'app' }, { id: 'k', kind: 'kafka' }, { id: 'f', kind: 'stream', win: 30, keys: 10000 }, { id: 'x', kind: 'ext', cap: 2500 }, { id: 'au', kind: 'auth', mode: 'token' }, { id: 's', kind: 'search', n: 3, shards: 4 }],
    edges: [['u', 'g'], ['g', 'a'], ['a', 'k'], ['k', 'f'], ['f', 's'], ['a', 'x']] });
    const by = Object.fromEntries(v.design.nodes.map(n => [n.id, n])); return [by.g.poll, by.f.win, by.f.keys, by.x.cap, by.au.mode, by.s.shards, v.design.edges.length, v.dropped]; });
  ok(kept.join() === '9,30,10000,2500,token,4,6,0', 'a design file lost settings of the new parts: ' + kept);

  /* tooltips explain the new numbers */
  await page.focus(`#bd-rig .rig-n[data-id="${W.id.g}"]`); await page.waitForTimeout(150);
  const tip = await page.textContent('#bd-rig .rig-tip');
  ok(/Users online/.test(tip) && /Open connections/.test(tip), 'the WebSocket gateway tooltip does not show users online and connections: ' + tip.slice(0, 200));

  /* challenge scenarios: a zone loss leaves an outside API alone; a slow dependency slows search and outside APIs */
  const sc = await X(() => {
    const E = window.LR_CH_ENGINE, T = { rps: 2000, peak: 2000, spike: 2000, reads: .5 };
    const D = { nodes: [{ id: 'u', kind: 'client' }, { id: 'a', kind: 'app', n: 6 }, { id: 'x', kind: 'ext', cap: 2000 }, { id: 's', kind: 'search', n: 3, shards: 2 }, { id: 'd', kind: 'sql', replicas: 1 }], edges: [['u', 'a'], ['a', 'x'], ['a', 's'], ['a', 'd']] };
    const z = E.run(D, T, 'zone'), n = E.run(D, T, 'normal'), s = E.run(D, T, 'slowdep');
    return { zoneExtDown: z.D.nodes.find(q => q.id === 'x').down || 0, zoneSearchDown: z.D.nodes.find(q => q.id === 's').down || 0, p99n: n.p99, p99s: s.p99, line: E.scen.slowdep.line(T) };
  });
  ok(sc.zoneExtDown === 0 && sc.zoneSearchDown === 1, `zone loss: outside API should stay up and the search index lose a copy: ${sc.zoneExtDown}, ${sc.zoneSearchDown}`);
  ok(sc.p99s > sc.p99n + 200, `slow dependency should slow the outside API and the index: p99 ${sc.p99n} -> ${sc.p99s}`);
  ok(/search index/.test(sc.line) && /outside API/.test(sc.line), 'slow dependency story does not mention the new parts: ' + sc.line);

  /* phone width: the library still lists every part */
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(200);
  ok((await page.$$eval('.bd-part', bs => bs.length)) === parts.length, 'the library lost parts at phone width');

  if (errors.length) bad.push(...errors.map(e => 'page error: ' + e));
  await browser.close();
  console.log('Playground parts: search index, WebSocket gateway, stream processor, external API and auth service modelled, wired, configured, saved and scenario-tested');
  if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
})();
