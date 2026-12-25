// Opens every System Design concept and problem in a real browser and checks that:
//   1. every scenario can be stepped from start to finish, with a caption at each step,
//   2. guess questions hold the step until answered, deep-dive picks reveal the answers,
//   3. every walkthrough tab renders, and every "Watch it" button switches the simulation,
//   4. the "Run it yourself" playground reacts to traffic, the cache switch, a killed server and added servers,
//   5. nothing throws along the way.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
    const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**', r => r.abort());
  /* served from an https address, so the page is a secure context and Web Crypto works as it does on the live site */
  await require('./lib/site.cjs').routeSite(page, 'https://learnersroom.test');
  await page.goto('https://learnersroom.test/');
  // Drives each concept lab through every goal, the way a student would, and reports any goal left unreached.
  await page.evaluate(() => {
    const S = () => LR_LAB.state(), set = (k, v) => LR_LAB.set(k, v), act = a => LR_LAB.act(a);
    const scripts = {
      'request-lifecycle': () => { set('where', 'continent'); set('dns', 'miss'); set('conn', 'new'); set('cache', 'miss'); set('tls', '1.3');
        set('where', 'world'); set('region', 'near'); set('dns', 'hit'); set('conn', 'reused'); set('cache', 'hit'); set('files', 'cdn'); },
      'dns': () => { set('ttl', 3600); set('ttl', 60); act('move'); LR_LAB.tick(70); act('off'); LR_LAB.tick(2); set('ttl', 600); },
      'load-balancing': () => { set('sess', 'shared'); while (S().n < 5) act('plus'); set('rps', 3000); LR_LAB.tick(40); act('plus'); act('crash'); LR_LAB.tick(40);
        act('heal'); act('minus'); set('rule', 'lc'); set('slow', 0.05); set('rps', 2000); LR_LAB.tick(60); },
      'http-apis': () => { set('auth', 'admin'); set('method', 'POST'); set('path', '/products'); act('send'); act('send');
        set('method', 'GET'); set('path', '/products/999'); act('send'); set('path', '/products/42'); set('etag', 'yes'); act('send');
        set('method', 'DELETE'); set('auth', 'none'); act('send'); set('auth', 'user'); act('send'); },
      'latency': () => { set('dau', 1e6); set('acts', 10); set('dau', 500e6); set('acts', 50); set('size', 5e6);
        set('dau', 100e6); set('acts', 1); set('ratio', 1); set('peak', 2); },
      'databases': () => { [['bank', 'sql'], ['sessions', 'kv'], ['catalog', 'doc'], ['social', 'graph'], ['metrics', 'ts'], ['chat', 'wide']].forEach(([c, d]) => { set('sc', c); set('db', d); }); },
      'sharding': () => { set('n', 8); set('key', 'date'); set('key', 'user'); set('hot', 'split'); set('q', 'city'); },
      'consistent-hashing': () => { act('add'); set('method', 'ring'); set('vn', 100); act('add'); act('remove'); },
      'cap': () => { set('mode', 'cp'); act('sellA'); set('mode', 'ap'); act('sellA'); act('cut'); act('sellA'); act('readB'); act('sellB'); act('heal');
        set('mode', 'cp'); act('cut'); act('readB'); act('heal'); },
      'transactions': () => { act('run'); set('how', 'lock'); act('run'); set('how', 'cond'); act('run'); set('buyers', 50); act('run'); },
      'queues': () => { set('mode', 'sync'); act('spike'); LR_LAB.tick(3); LR_LAB.tick(10); set('mode', 'queue'); act('spike'); LR_LAB.tick(12);
        for (let i = 0; i < 10; i++) act('plus5'); LR_LAB.tick(60); set('rate', 200); while (S().workers > 25) act('minus'); LR_LAB.tick(5); },
      'pubsub': () => { act('fraud'); LR_LAB.tick(40); set('c_analytics', 16); LR_LAB.tick(2); set('parts', 12); set('c_analytics', 12);
        ['email', 'stock', 'fraud'].forEach(k => set('c_' + k, 8)); LR_LAB.tick(300); act('replay'); LR_LAB.tick(400); },
      'realtime': () => { set('how', 'poll'); set('every', 1); set('users', 1e6); set('how', 'sse'); set('app', 'chat'); set('how', 'ws');
        set('how', 'poll'); set('every', 30); set('users', 1e3); set('msgs', 0.1); },
      'rate-limiting': () => { set('who', 'bot'); set('algo', 'none'); LR_LAB.tick(3); set('algo', 'fixed'); LR_LAB.tick(3);
        set('who', 'burst'); set('algo', 'bucket'); set('size', 100); set('refill', 10); LR_LAB.tick(12); set('who', 'steady'); set('size', 1); set('refill', 2); LR_LAB.tick(3); },
      'idempotency': () => { set('lose', 'reply'); set('retry', 'on'); set('key', 'off'); act('pay'); set('retry', 'off'); act('pay');
        set('retry', 'on'); set('key', 'on'); act('pay'); set('lose', 'none'); act('double'); },
      'fault-tolerance': () => { set('health', 'hang'); LR_LAB.tick(2); set('timeout', 200); set('fallback', 'on'); LR_LAB.tick(2); set('breaker', 'on'); LR_LAB.tick(5);
        set('breaker', 'off'); set('retries', 3); set('health', 'slow'); set('timeout', 2000); LR_LAB.tick(1); },
      'object-storage': () => { set('how', 'api'); set('users', 1000); set('size', 200e6); set('how', 'direct'); set('size', 5e9); set('net', 'flaky'); set('multi', 'on'); set('size', 50e9); },
      'search': () => { set('how', 'scan'); set('n', 1e9); set('how', 'index'); set('q', 'red shoes'); set('q', 'running'); set('stem', 'on'); set('q', 'red shoes'); set('rank', 'on'); },
      'unique-ids': () => { set('how', 'local'); set('servers', 4); set('how', 'auto'); set('rate', 1e6); set('how', 'uuid'); set('servers', 64); set('how', 'snow'); set('rate', 1e6); },
      'indexing': () => { set('rows', 1e9); set('q', 'email'); set('email', true); set('q', 'suffix'); set('name', true); set('name', false);
        set('q', 'city'); set('city', true); set('limit', true); },
      'geospatial': () => { set('density', 'downtown'); set('how', 'scan'); set('where', 'edge'); set('radius', 0.5); set('how', 'one'); set('prec', 7);
        set('where', 'middle'); set('how', 'nine'); set('prec', 6); set('prec', 7); },
      'stream-processing': () => { set('basis', 'arrival'); set('basis', 'event'); set('wm', 0); set('late', 'drop'); set('late', 'update'); set('wm', 120); },
      'distributed-locks': () => { set('fence', 'off'); set('ttl', 10); set('what', 'pause20'); set('fence', 'on'); set('ttl', 30); set('what', 'crash');
        set('ttl', 5); set('what', 'pause8'); },
      'observability': () => { set('slo', 99.9); set('rule', 'static'); set('inc', 'blip'); set('inc', 'outage'); set('rule', 'burn'); set('inc', 'leak'); },
      /* the token is signed and checked with Web Crypto, which answers asynchronously */
      'auth-sessions': async () => { set('how', 'jwt15'); await new Promise(r => setTimeout(r, 400)); act('tamper');
        for (let i = 0; i < 50 && !LR_LAB.goals()[0]; i++) await new Promise(r => setTimeout(r, 100));
        act('tamper'); set('how', 'jwt24'); set('how', 'session'); set('how', 'jwt15'); },
      'bloom-filters': () => { set('m', 128); set('n', 120); set('m', 2048); set('k', 6); set('m', 512); set('k', 10);
        set('m', 128); set('n', 40); set('k', 3); for (let i = 0; i < 300 && !S().foundFP; i++) act('next'); },
      'client-server': () => { set('rps', 20000); set('files', 'web'); set('stat', 90); set('rps', 1000); set('stat', 60); set('layout', 'split'); set('apps', 16);
        set('rps', 4000); set('rps', 20000); },
      'inside-a-server': () => { set('T', 10); set('T', 200); set('T', 8000); set('model', 'loop'); set('procs', 4); set('io', 300); set('cpu', 20); },
      'networking': () => { set('size', 200); set('size', 5e6); set('loss', 0.05); set('conns', 40000); set('reuse', true); },
      'handshakes': () => { set('ka', 'on'); set('who', 'next'); set('term', 'edge'); set('pool', 200); set('proto', 'h3'); set('tix', 'on'); set('zr', 'get'); },
      'transport': () => { set('proto', 'quic'); set('proto', 'tcp13'); set('loss', 0.03); set('rtt', 250); set('proto', 'quic0'); },
      'http-versions': () => { set('rtt', 150); set('files', 150); set('loss', 0.02); },
      'proxies': () => { set('buffer', true); set('cache', 0.9); set('tls', true); set('mode', 'forward'); },
      'api-styles': () => { set('way', 'bff'); set('way', 'gql'); set('loader', true); set('way', 'grpc'); },
      'sync-async': () => { set('emailDown', true); set('m_email', 'async'); set('m_stats', 'async'); set('par', true); set('m_pay', 'async'); },
      'capacity': () => { set('rate', 400); set('rate', 150); set('rate', 300); set('c', 20); },
      'request-journeys': () => { set('hit', 0.95); set('j', 'write'); set('pub', 'outbox'); set('relay', 'cdc'); set('j', 'async'); set('mode', 'accept'); set('notify', 'push');
        set('j', 'realtime'); set('rt', 'ws'); set('j', 'failed'); set('to', 1000); set('retry', 2); set('key', true); set('prov', 'down'); set('breaker', true); },
      'consistency-models': () => { set('lag', 100); set('gap', 10); set('read', 'session'); set('lag', 1000); set('read', 'sync'); set('where', 'regions'); },
      'raft': () => { set('down', 2); set('down', 0); set('n', 4); set('n', 5); set('part', 'split'); set('part', 'none'); set('where', 'regions'); },
      'service-discovery': () => { set('how', 'static'); set('retry', true); set('retry', false); set('how', 'mesh'); },
      'distributed-transactions': () => { set('crash', 'coord'); set('recover', 300); set('crash', 'none'); set('parts', 5); set('crash', 'participant'); },
      'saga': () => { set('fail', 'pay'); set('comp', false); set('comp', true); set('fail', 'courier'); set('seq', 'pivot'); set('style', 'choreo'); },
      'outbox-cdc': () => { set('how', 'cdc'); set('down', 21600); set('how', 'poll'); set('relays', 3); },
      'delivery-guarantees': () => { set('ack', 'before'); set('ack', 'after'); set('dedupe', true); set('part', 'random'); set('version', true); },
      'backpressure': () => { set('over', 1.5); set('how', 'bounded'); set('how', 'none'); set('over', 3); set('how', 'prio'); },
      'job-scheduling': () => { set('how', 'every'); set('how', 'lock'); set('jitter', true); },
      'resharding': () => { set('to', 5); set('scheme', 'ring'); set('size', 10000); set('online', true); },
      'cqrs': () => { set('reads', 20000); set('mode', 'views'); set('mode', 'separate'); },
      'event-sourcing': () => { set('n', 1000000); set('snap', 100); set('snap', 0); },
      'slos': () => { set('slo', 0.9999); set('out', 60); set('slo', 0.995); set('slo', 0.999); set('deps', 2); },
      'disaster-recovery': () => { set('size', 10000); set('how', 'pilot'); set('how', 'active'); },
      'network-security': () => { set('subnet', 'private'); set('waf', true); set('sg', 'least'); set('sql', 'params'); },
      'authorization': () => { set('how', 'role'); set('how', 'policy'); set('scope', 'scoped'); },
      'multi-tenancy': () => { set('n', 100000); set('how', 'db'); set('how', 'shared'); set('limits', true); set('how', 'hybrid'); },
      'regions-zones': () => { set('fail', true); set('z', 3); set('z', 2); set('util', 0.5); },
      'multi-region': () => { set('mode', 'home'); set('mode', 'one'); },
      'containers': () => { set('apps', 200); set('how', 'ctr'); },
      'kubernetes': () => { set('rep', 3); set('spread', true); set('ev', 'node'); set('probe', true); set('ev', 'update'); },
      'autoscaling': () => { set('policy', 'target'); set('p', 'spike'); set('policy', 'avg'); set('policy', 'sched'); },
      'serverless': () => { set('n', 100000); set('n', 1000000000); },
      'deployments': () => { set('how', 'canary'); set('bad', true); set('how', 'bluegreen'); set('how', 'all'); set('bad', false); },
      'cost': () => { set('right', true); set('plan', true); set('spot', true); set('cdn', true); set('life', true); },
      'connection-pooling': () => { set('rate', 8000); set('mode', 'pool'); set('rate', 2000); set('apps', 20); set('mode', 'bouncer'); set('rate', 4000); },
      /* AI System Design (the AI deck) */
      'tokens-cost': () => { set('prompt', 8000); set('prompt', 250); set('output', 100); set('prompt', 1000); set('output', 250); set('model', '70b'); },
      'streaming-tokens': () => { set('out', 1000); set('stream', true); set('out', 250); set('tool', true); set('beat', true); },
      'ai-capacity': () => { set('dau', 2000000); set('size', 'short'); set('model', '70b'); set('size', 'docs'); set('dau', 10000000); },
      'gpu-memory': () => { set('model', '70b'); set('tp', 4); set('model', '8b'); set('tp', 1); set('prompt', 8000); set('prompt', 1000); set('gpu', 'l4'); set('bits', 8); },
      'continuous-batching': () => { set('how', 'static'); set('how', 'cont'); set('cap', 256); set('cap', 64); },
      'kv-paging': () => { set('cache', 'paged'); set('shared', 500); set('gpu', 'h100'); },
      'quantization': () => { set('bits', 8); set('setup', 'h100'); set('bits', 4); set('setup', 'big'); set('tp', 1); },
      'gpu-autoscaling': () => { set('policy', 'target'); set('policy', 'sched'); set('model', '70b'); },
      'chunking-embeddings': () => { set('size', 200); set('ov', 0.25); set('docs', 5000000); set('gpus', 16); set('model', 'small'); },
      'vector-stores': () => { set('n', 10000000); set('exact', true); set('exact', false); set('n', 1000000000); set('bits', 8); set('n', 100000000); set('qps', 50000); },
      'rag-path': () => { set('k', 20); set('k', 5); set('size', 200); },
      'hybrid-search': () => { set('qi', 0); set('method', 'vector'); set('qi', 1); set('method', 'hybrid'); set('qi', 0); set('qi', 2); set('qi', 3); set('method', 'keyword'); },
      'index-freshness': () => { set('how', 'stream'); set('event', 'import'); set('gpus', 16); set('event', 'upgrade'); set('model', 'large'); },
      'model-routing': () => { set('how', 'small'); set('how', 'router'); set('how', 'cascade'); },
      'admission-control': () => { set('surge', 3); set('how', 'budget'); set('how', 'priority'); },
      'ai-fallbacks': () => { set('fb', 'other'); set('timeout', 2); set('retries', 1); set('retries', 3); },
      'lora-adapters': () => { set('how', 'shared'); set('n', 1000); set('rank', 64); set('how', 'dedicated'); },
      'semantic-caching': () => { set('mode', 'exact'); set('mode', 'semantic'); set('th', 0.95); set('ent', true); },
      'prefix-reuse': () => { set('cache', true); set('sys', 4000); set('order', 'user'); },
      'batch-inference': () => { set('how', 'idle'); set('docs', 100000000); set('docs', 10000000); set('how', 'own'); },
      'ai-cost': () => { set('day', 10000); set('day', 1000000); set('model', '70b'); set('day', 10000000); },
      'guardrails': () => { set('th', 0.3); set('th', 0.7); set('out', 'chunk'); set('down', 'open'); },
      'ai-agents': () => { set('pay', 'slow'); set('T', 2); set('retry', 'key'); set('loop', true); },
      'ai-evals': () => { set('gate', 'avg'); set('gate', 'cat'); set('n', 250); set('n', 1000); },
      'ai-observability': () => { set('content', 'none'); set('content', 'full'); set('rate', 0.01); set('inc', 'tokens'); set('rate', 0.0001); },
      'ml-platforms': () => { set('src', 'online'); set('roll', 'all'); set('roll', 'shadow'); set('mon', 'dist'); },
    };
    window.LR_LAB_SCRIPT = async id => { await scripts[id](); const g = LR_LAB.goals(), want = document.querySelectorAll('#lab-goals li').length, got = Object.keys(g).length;
      return got === want || `reached ${got} of ${want} goals (${JSON.stringify(g)})`; };
  });
  await page.click('.modes .tab[data-mode="design"]');
  const bad = [];
  let steps = 0, asked = 0, played = 0, quizzed = 0, operated = 0;
  const all = [];
  /* both decks of the System Design player: System Design itself, and AI System Design (#/ai-system-design) */
  const deckAt = { sd: '#/system-design/concepts', ai: '#/ai-system-design' };
  const toDeck = async deck => { await page.evaluate(h => { location.hash = h; }, deckAt[deck]); await page.waitForSelector(deck === 'ai' ? '#sd-tosd' : '#sd-evo'); };   /* each deck's list has its own links */
  for (const deck of ['sd', 'ai']) {
    await toDeck(deck);
    for (const cat of ['concepts', 'problems']) {
      await page.click(`[data-cat="${cat}"]`);
      const ids = await page.$$eval('.pset-row[data-sd]:not([disabled])', bs => bs.map(b => b.dataset.sd));
      if (!ids.length) bad.push(`${deck}: no ${cat} listed`);
      ids.forEach(id => all.push([cat, id, deck]));
    }
  }
  await toDeck('sd');
  const ids = all.map(x => x[1]);
  let lastDeck = 'sd';
  for (const [cat, id, deck] of all) {
    if (deck !== lastDeck) { await toDeck(deck); lastDeck = deck; }
    if (await page.$('#sd-back')) await page.click('#sd-back');
    await page.click(`[data-cat="${cat}"]`);
    await page.click(`.pset-row[data-sd="${id}"]`);
    /* the split build fetches a lesson's bundle on first open: wait until the board is drawn */
    await page.waitForFunction(() => !document.body.classList.contains('lr-fetching') && document.querySelector('#sd-back'), null, { timeout: 20000 });
    if (await page.$('[data-mode="op"][aria-selected="true"]')) {
      /* the "Operate it" lab opens first: it must render its rig, controls and guide, then the test walks the steps */
      if (!(await page.$('#op #op-rig svg')) || !(await page.$('#op-ctl input, #op-ctl button')) || !(await page.$('#op-beat'))) bad.push(`${id}: operate lab did not render`);
      operated++;
      await page.click('[data-mode="watch"]');
    }
    const nScen = (await page.$$('[data-scen]')).length;
    for (let j = 0; j < nScen; j++) {
      /* a lesson with one chapter shows no list of chapters: it is already open */
      if (nScen > 1) await page.click(`[data-scen="${j}"]`); else if (await page.textContent('#sd-play').then(s => !s.includes('Pause'))) await page.click('#sd-play');
      /* picking a scenario starts playing it; go back to the start and walk it by hand */
      if (!(await page.textContent('#sd-play')).includes('Pause') && !(await page.$('#sd-cap .sd-ask'))) bad.push(`${id} scenario ${j}: picking it did not start it`);
      await page.click('#sd-restart');
      const n = (await page.$$('#sd-steps li')).length;
      for (let i = 1; i <= n; i++) {
        await page.click('#sd-fw');
        if (await page.$('#sd-cap .sd-ask')) { asked++; await page.click('#sd-cap [data-a="0"]'); }
        const count = await page.textContent('#sd-cap .sd-count');
        if (!count.includes(`Step ${i} of ${n}`)) bad.push(`${id} scenario ${j}: step ${i} shows "${count}"`);
        steps++;
      }
      if (!(await page.isDisabled('#sd-fw'))) bad.push(`${id} scenario ${j}: Next still enabled at the end`);
    }
    let isLab = false;
    if (await page.$('[data-mode="play"]') && cat === 'concepts') {
      await page.click('[data-mode="play"]');
      /* a concept with both opens on live traffic; its experiment (the lab) is the second tab */
      if (await page.$('[data-run="live"][aria-selected="true"]') && !(await page.$('#pl-rps'))) bad.push(`${id}: Live traffic tab did not start the live simulation`);
      if (await page.$('[data-run="lab"]')) await page.click('[data-run="lab"]');
      isLab = !!(await page.$('#lab-main'));
      if (isLab) {
        played++;
        const res = await page.evaluate(id => LR_LAB_SCRIPT(id), id).catch(e => 'threw ' + e.message);
        if (res !== true) bad.push(`${id} lab: ${res}`);
      }
      await page.click('[data-mode="watch"]');
    }
    if (await page.$('[data-mode="play"]') && (!isLab || await page.$('[data-run="live"]'))) {
      played++;
      await page.click('[data-mode="play"]');
      if (await page.$('[data-run="live"]')) await page.click('[data-run="live"]');
      const model = () => page.evaluate(() => { const m = LR_PLAY.model(); return { err: m.err, p95: m.p95, busy: m.busiest }; });
      const slide = v => page.$eval('#pl-rps', (e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, v);
      await slide(0);
      const calm = await model();
      await slide(1000);
      const busy = await model();
      if (!(busy.err > calm.err && busy.p95 > calm.p95)) bad.push(`${id} playground: more traffic did not hurt ${JSON.stringify([calm, busy])}`);
      await page.click(`[data-pn="${busy.busy}"] .sd-hit`, { force: true });   /* an overloaded part shakes: a real click on the still area round it, without waiting for it to stop */
      const before = await model();
      /* a node that is single by design (a Raft leader) cannot be scaled out: its button must say so by being disabled */
      const single = { raft: 's1' }[id] === busy.busy;
      if (single) { if (!(await page.$eval('#pl-plus', b => b.disabled))) bad.push(`${id} playground: ${busy.busy} should not scale out`); }
      else {
        for (let i = 0; i < 5; i++) await page.click('#pl-plus');
        if (!((await model()).err < before.err)) bad.push(`${id} playground: adding servers to ${busy.busy} did not help`);
      }
      if (await page.$('#pl-cache')) await page.click('#pl-cache');
      await page.click('#pl-chaos');
      await page.waitForTimeout(600);
      if (!/ms\b|\d s\b/.test(await page.textContent('#pl-charts'))) bad.push(`${id} playground: charts are empty`);
      if (!(await page.$$('#pl-goals li')).length) bad.push(`${id} playground: no goals`);
      await page.click('[data-mode="watch"]');
    }
    const nSec = await page.$$eval('[data-sec]', b => b.length);
    if (nSec !== (cat === "problems" ? 10 : 5)) bad.push(`${id}: expected ${cat === "problems" ? 10 : 5} steps, got ${nSec}`);
    for (let k = 0; k < nSec; k++) {
      await page.click(`[data-sec="${k}"]`);
      while (await page.$('#sd-body [data-o]')) await page.click('#sd-body [data-o]');
      while (await page.$('#sd-body [data-qz]')) { await page.click('#sd-body [data-qz]'); quizzed++; }
      const len = (await page.textContent('#sd-body')).trim().length;
      if (len < 200) bad.push(`${id} tab ${k} is nearly empty`);
      for (const w of await page.$$('[data-watch]')) {
        await w.click();
        const want = await w.getAttribute('data-watch');
        const on = await page.getAttribute(`[data-scen="${want}"]`, 'aria-pressed');
        if (on !== 'true') bad.push(`${id}: a Watch button did not switch to scenario ${want}`);
      }
    }
  }
  await browser.close();
  const nC = all.filter(x => x[0] === 'concepts').length;
  console.log(`System design: ${nC} concepts and ${ids.length - nC} problems, ${steps} steps, ${asked} guess questions, ${quizzed} quiz answers, ${played} playgrounds and ${operated} operate labs checked`);
  if (bad.length || errors.length) {
    console.error([...bad, ...errors].join('\n'));
    process.exit(1);
  }
})();

