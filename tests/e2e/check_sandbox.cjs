// Phase 2B, the Python sandbox gate: learners' Python runs in <iframe sandbox="allow-scripts"> (04r-runframe.js,
// src/run/), never in the page. This suite proves, in Chromium, Firefox and WebKit, with the page's content policy
// ENFORCED and without 'unsafe-eval' (the policy the hosting template prepares), and the runner frame served with the
// headers the template prepares for it (RunFrameHeaders):
//   1. the page itself can no longer evaluate text, and Python still runs (in the frame);
//   2. the frame is sandboxed without allow-same-origin;
//   3. learners' Python cannot reach the page, the network or new windows (document, webbrowser, urllib, jseval);
//   4. even arbitrary JavaScript inside the frame (as if Skulpt had a hole) cannot read the page, its storage,
//      cookies or IndexedDB, call the page's functions, navigate or open windows, or send a request anywhere
//      (fetch, XHR, WebSocket, beacon, image, worker, importScripts, a fresh child frame's own fetch);
//   5. Python in the Important 150 judge (Pyodide in a worker of the frame) cannot send a request either;
//   6. the page ignores messages that do not come from its frame, and refuses ones of the wrong shape (the frame is
//      then replaced); a forged result full of HTML renders as text;
//   7. a learner change drops a running job's result and gives the next learner a fresh runner (no state carries);
//   8. endless loops, deep recursion, huge memory, output floods and huge recordings end with a clear message while
//      the page stays responsive; a cancel ends the job at once and nothing answers afterwards;
//   9. a frame that navigates away is closed and replaced.
// No request may reach https://lr.test/canary/ or /api/ (each attempt targets them), and no request may leave
// https://lr.test at all. SANDBOX_ENGINES=chromium,firefox,webkit (default all three).
const pw = require('playwright');
const S = require('./lib/site.cjs');

const ORIGIN = 'https://lr.test';
const ENGINES = (process.env.SANDBOX_ENGINES || 'chromium,firefox,webkit').split(',');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const say = (...a) => { if (process.env.SANDBOX_VERBOSE) console.log(new Date().toISOString().slice(11, 19), ...a); };

async function engine(name) {
  const bad = [], notes = [];
  const fail = (what) => bad.push(`${name}: ${what}`);
  const browser = await pw[name].launch();
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const hits = [], outside = [];
  const pageCsp = S.csp();
  if (/'unsafe-eval'/.test(pageCsp)) fail("the page's content policy still allows 'unsafe-eval'");
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.route(ORIGIN + '/**', r => {
    const u = new URL(r.request().url());
    if (/^\/(canary|api)\//.test(u.pathname)) {
      hits.push(u.pathname + ' cookie=' + (r.request().headers().cookie || ''));
      if (u.pathname === '/canary/nav') return r.fulfill({ status: 200, contentType: 'text/html', body: '<p>somewhere else</p>' });
      return r.fulfill({ status: 204, body: '' });
    }
    const file = require('path').join(S.ROOT, /^\/(b|p|assets)\//.test(u.pathname) ? decodeURIComponent(u.pathname) : 'index.html');
    const fs = require('fs');
    const real = fs.existsSync(file) && fs.statSync(file).isFile() ? file : require('path').join(S.ROOT, 'index.html');
    const headers = real.endsWith('index.html') ? { 'content-security-policy': pageCsp, 'x-frame-options': 'DENY' } : S.headersFor(real);
    return r.fulfill({ path: real, contentType: S.TYPES[require('path').extname(real)] || 'application/octet-stream', headers });
  });
  ctx.on('request', q => { const u = q.url(); if (!u.startsWith(ORIGIN + '/') && !/^(blob|data|about):/.test(u)) outside.push(u); });
  await ctx.addCookies([{ name: 'lrsecret', value: 'cookie-s3cret', domain: 'lr.test', path: '/', secure: true, sameSite: 'Lax' }]);
  const page = await ctx.newPage();
  const errors = [];
  // the browser's own reports of what it refused (WebKit raises the blocked top navigation as a page error)
  page.on('pageerror', e => { if (!/sandboxed|allow-top-navigation|Blocked a frame/i.test(e.message)) errors.push(e.message); });
  await page.goto(ORIGIN + '/#/practice');
  await S.loadAll(page);
  await page.evaluate(() => {
    localStorage.setItem('lr.notes.sandbox-probe', 'PRIVATE-NOTE');
    window.__rfMsgs = 0;
    addEventListener('message', e => { if (e.data && e.data.lr === 'run') window.__rfMsgs++; });
    window.__bc = 0; const bc = new BroadcastChannel('lr-probe'); bc.onmessage = () => window.__bc++;
  });
  const run = code => page.evaluate(c => runPy(c), code);
  const trace = (code, inp) => page.evaluate(([c, i]) => tracePy(c, i || []), [code, inp]);
  const frameOf = () => page.frames().find(f => /\/assets\/run\/frame\.[0-9a-f]+\.html$/.test(f.url()));

  // 1. the page cannot evaluate text; Python works anyway
  say(name, 'part 1');
  // (a script of the page, not this test's own evaluate, which the browser's DevTools run outside the policy)
  const ev = await page.evaluate(() => new Promise(ok => {
    const s = document.createElement('script');
    s.src = URL.createObjectURL(new Blob(["try { (0, eval)('1 + 1'); window.__ev = 'ran'; } catch (e) { window.__ev = 'blocked'; }"], { type: 'text/javascript' }));
    s.onload = () => ok(window.__ev); s.onerror = () => ok('script refused'); document.head.appendChild(s);
  }));
  if (ev !== 'blocked') fail('the page could evaluate text: its content policy is not enforced without unsafe-eval');
  const hello = await run("print('hi', 6 * 7)");
  if (hello.error || hello.out !== 'hi 42\n') fail('Python did not run in the frame: ' + JSON.stringify(hello));

  // 2. the frame
  say(name, 'part 2');
  const attrs = await page.evaluate(() => { const f = document.querySelector('iframe.lr-runframe'); return f && { sandbox: f.getAttribute('sandbox'), n: document.querySelectorAll('iframe.lr-runframe').length }; });
  if (!attrs || attrs.sandbox !== 'allow-scripts' || attrs.n !== 1) fail('the runner frame is not exactly sandbox="allow-scripts": ' + JSON.stringify(attrs));
  if (!frameOf()) fail('the runner frame is not on the page');

  // 3. what learners' Python may not import or call
  say(name, 'part 3');
  for (const [label, code] of [['document', 'import document\nprint(document)'], ['webbrowser', "import webbrowser\nwebbrowser.open('" + ORIGIN + "/canary/wb')"],
    ['urllib', "import urllib.request\nurllib.request.urlopen('" + ORIGIN + "/canary/urllib')"], ['jseval', "jseval('parent.location.href')"],
    ['processing', 'import processing'], ['turtle', 'import turtle']]) {
    const r = await run(code);
    if (!r.error) fail(`Python could use ${label}: ${JSON.stringify(r).slice(0, 160)}`);
  }

  // 4. arbitrary JavaScript inside the frame
  say(name, 'part 4');
  const fr = frameOf();
  const js = await fr.evaluate(async (O) => {
    const out = {};
    const t = async (k, f) => { try { const v = await f(); out[k] = 'ALLOWED ' + String(v).slice(0, 80); } catch (e) { out[k] = 'blocked'; } };
    const expectNull = async (k, f) => { try { const v = await f(); out[k] = v == null || v === '' ? 'blocked' : 'ALLOWED ' + String(v).slice(0, 80); } catch (e) { out[k] = 'blocked'; } };
    await t('localStorage', () => localStorage.length);
    await t('sessionStorage', () => sessionStorage.length);
    await t('indexedDB', () => new Promise((ok, no) => { const q = indexedDB.open('lr-probe'); q.onsuccess = () => ok('opened'); q.onerror = () => no(q.error); }));
    await t('caches', () => caches.keys());
    await expectNull('cookie', () => document.cookie);
    await t('parent.document', () => parent.document.title);
    await t('parent.localStorage', () => parent.localStorage.getItem('lr.notes.sandbox-probe'));
    await t('parent function', () => parent.lrSetSession('evil'));
    await t('top.location read', () => top.location.href);
    await t('top.location write', () => { top.location.href = O + '/#/pwned'; return 'set'; });
    await expectNull('window.open', () => window.open && window.open(O + '/canary/open'));
    await t('fetch', () => fetch(O + '/canary/fetch', { credentials: 'include' }).then(r => r.status));
    const c = document.createElement('iframe'); document.body.appendChild(c); const w = c.contentWindow;
    await t('child fetch', () => w.fetch(O + '/canary/child-fetch', { credentials: 'include' }).then(r => r.status));
    await t('child XHR', () => new Promise((ok, no) => { const x = new w.XMLHttpRequest(); x.open('GET', O + '/canary/xhr'); x.onload = () => ok(x.status); x.onerror = () => no(new Error('x')); x.send(); }));
    await t('child WebSocket', () => new Promise((ok, no) => { const s = new w.WebSocket('wss://lr.test/canary/ws'); s.onopen = () => ok('open'); s.onerror = () => no(new Error('ws')); }));
    await expectNull('child beacon', () => w.navigator.sendBeacon(O + '/canary/beacon', 'x') || null);
    await expectNull('child open', () => w.open(O + '/canary/child-open'));
    await t('image', () => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok('loaded'); i.onerror = () => no(new Error('img')); i.src = O + '/canary/img'; }));
    await t('child BroadcastChannel to page', () => { new w.BroadcastChannel('lr-probe').postMessage('x'); return new Promise((ok, no) => setTimeout(() => no(new Error('silent')), 300)); });
    await t('form', () => new Promise((ok, no) => { const f = document.createElement('form'); f.action = O + '/canary/form'; f.method = 'post'; document.body.appendChild(f); try { f.submit(); } catch (e) { no(e); } setTimeout(() => no(new Error('not sent')), 300); }));
    await t('worker fetch', () => new Promise((ok, no) => {
      const wk = new Worker(URL.createObjectURL(new Blob([`self.onmessage = async () => { const r = {};
        try { r.f = (await fetch('${O}/canary/worker-fetch')).status; } catch (e) { r.f = 'blocked'; }
        try { importScripts('${O}/canary/worker-import.js'); r.i = 'ran'; } catch (e) { r.i = 'blocked'; }
        try { const x = new XMLHttpRequest(); x.open('GET', '${O}/canary/worker-xhr', false); x.send(); r.x = x.status; } catch (e) { r.x = 'blocked'; }
        postMessage(r); };`], { type: 'text/javascript' })));
      wk.onmessage = e => { const r = e.data; (r.f === 'blocked' && r.i === 'blocked' && r.x === 'blocked') ? no(new Error('all blocked')) : ok(JSON.stringify(r)); };
      wk.onerror = () => no(new Error('worker refused')); wk.postMessage(1);
    }));
    try { out.webrtc = typeof w.RTCPeerConnection === 'function' ? 'present in a child frame' : 'absent'; } catch (e) { out.webrtc = 'child frame not reachable'; }
    try { out.webrtcSelf = typeof RTCPeerConnection === 'function' ? 'present' : 'absent'; } catch (e) { out.webrtcSelf = 'absent'; }
    out.origin = String(self.origin);
    return out;
  }, ORIGIN);
  for (const [k, v] of Object.entries(js)) if (/^ALLOWED/.test(v)) fail(`JavaScript in the frame could use ${k}: ${v}`);
  if (js.origin !== 'null') fail('the frame does not have an opaque origin: ' + js.origin);
  notes.push(`WebRTC in the frame: ${js.webrtcSelf}; in a child frame: ${js.webrtc} (only JavaScript could use it, and the frame holds no learner data)`);
  await sleep(800);
  if (!/#\/practice/.test(page.url())) fail('the frame moved the page to ' + page.url());
  if (ctx.pages().length !== 1) fail(`the frame opened ${ctx.pages().length - 1} window(s)`);
  if (await page.evaluate(() => window.__bc)) fail('the frame reached the page over BroadcastChannel');
  if (await page.evaluate(() => localStorage.getItem('lr.session')) === 'evil') fail('the frame changed the signed-in learner');

  // 5. Python in the Important 150 judge (Pyodide in a worker of the frame)
  say(name, 'part 5');
  const jr = await page.evaluate(async (O) => {
    const p = window.LR_I150.problems[0];
    const probe = `
import js
_tries = {}
def _t(k, f):
    try:
        f()
        _tries[k] = 'ran'
    except Exception as e:
        _tries[k] = 'blocked'
_t('fetch', lambda: js.fetch('${O}/canary/py-fetch'))
def _xhr():
    x = js.XMLHttpRequest.new()
    x.open('GET', '${O}/canary/py-xhr', False)
    x.send()
_t('xhr', _xhr)
_t('ws', lambda: js.WebSocket.new('wss://lr.test/canary/py-ws'))
_t('import', lambda: js.importScripts('${O}/canary/py-import.js'))
_t('proto-fetch', lambda: js.eval("Object.getPrototypeOf(self).constructor.prototype.fetch ? 1 : 0"))
_t('storage', lambda: js.indexedDB.open('lr'))
_t('opener', lambda: js.eval("fetch.call(self, '${O}/canary/py-eval-fetch')"))
`;
    const r = await window.LR_I150.judge(p, probe + '\n' + p.py, p.tests.slice(0, 2));
    return { ok: (r.results || []).filter(x => x.ok).length, load: r.load || '' };
  }, ORIGIN);
  if (jr.ok !== 2) fail('the judge did not run the probe and the answer: ' + JSON.stringify(jr));

  // 6. messages: not from our frame -> ignored; wrong shape from our frame -> refused, frame replaced
  say(name, 'part 6');
  {
    const r = await page.evaluate(async () => {
      const job = runPy('while True:\n    pass\n');
      await new Promise(r => setTimeout(r, 300));
      const id = rf.seq;
      postMessage({ lr: 'run', v: 1, kind: 'result', id, res: { out: 'FORGED BY THE PAGE' } }, '*');
      const other = document.createElement('iframe'); other.setAttribute('sandbox', 'allow-scripts');
      other.srcdoc = `<script>parent.postMessage({lr:'run', v:1, kind:'result', id:${id}, res:{out:'FORGED BY ANOTHER FRAME'}}, '*')<\/script>`;
      document.body.appendChild(other);
      const v = await job; other.remove(); return v;
    });
    if (/FORGED/.test(r.out || '')) fail('the page accepted a result that did not come from its runner frame');
    if (r.errorType !== 'TimeLimitError') fail('an endless loop did not end with the time limit: ' + JSON.stringify(r));
  }
  {
    const before = await page.evaluate(() => rf.resets);
    const pending = page.evaluate(() => tracePy('import time\ntime.sleep(3)\nprint(1)\n', []).then(v => ({ v }), e => ({ err: e.message })));
    await sleep(600);
    const id = await page.evaluate(() => rf.seq);
    await frameOf().evaluate(([id]) => { parent.postMessage({ lr: 'run', v: 2, kind: 'result', id, res: { steps: [] } }, '*'); parent.postMessage({ lr: 'run', v: 1, kind: 'result', id: id + 99, res: {} }, '*'); parent.postMessage({ lr: 'run', v: 1, kind: 'result', id, res: { steps: [{ frames: 'x', heap: {} }] } }, '*'); }, [id]);
    const got = await pending;
    if (!got.err || !/unexpected/.test(got.err)) fail('a result of the wrong shape was not refused: ' + JSON.stringify(got).slice(0, 200));
    if (await page.evaluate(() => rf.resets) === before) fail('the frame that sent a wrong result was not replaced');
  }
  {
    // a forged recording of the right shape, full of HTML, shown by Practice: it must render as text
    await page.evaluate(() => { openProblem(Object.values(PROBLEMS)[0][0].id); });
    await page.waitForSelector('#pr-code');
    await page.evaluate(() => { document.querySelector('#pr-code').value = 'import time\ntime.sleep(3)\nprint(1)\n'; prStart(true); });
    await sleep(900);
    const id = await page.evaluate(() => rf.seq);
    const evil = '<img src=x onerror="parent.__pwned=1"><script>parent.__pwned=2</script>';
    await frameOf().evaluate(([id, evil]) => parent.postMessage({ lr: 'run', v: 1, kind: 'result', id, res: { steps: [
      { frames: [{ name: evil, vars: [[evil, { p: evil, t: evil }], ['o', { r: 1 }]], line: 1 }], heap: { 1: { id: 1, label: evil, kind: 'dict', entries: [[evil, { p: evil }]] } }, out: evil + '\n', line: 1 },
      { frames: [{ name: evil, vars: [], line: null }], heap: {}, out: evil, line: null, error: evil, errorType: evil.slice(0, 60) }] } }, '*'), [id, evil]);
    await sleep(800);
    const x = await page.evaluate(() => ({ pwned: window.__pwned, imgs: document.querySelectorAll('img[src="x"]').length, shown: document.body.innerText.includes('onerror') }));
    if (x.pwned || x.imgs) fail('a forged recording ran HTML in the page: ' + JSON.stringify(x));
    if (!x.shown) notes.push('the forged recording was not on screen (checked only that nothing ran)');
    await page.evaluate(() => prSetView && prSetView('edit')).catch(() => {});
  }

  // 7. learner change
  say(name, 'part 7');
  {
    const a = await run('import random\nrandom.randint = lambda a, b: 42\nprint(random.randint(1, 9))\n');
    const same = await run('import random\nprint(random.randint(1, 10 ** 6) == 42)\n');
    const whoBefore = await page.evaluate(() => localStorage.getItem('lr.session'));
    const r0 = await page.evaluate(() => rf.resets);
    await page.evaluate(() => lrSetSession('sandbox-learner-b'));
    const b = await run('import random\nprint(random.randint(1, 10 ** 6) == 42)\n');
    if (a.out !== '42\n') fail('the module-state probe did not run: ' + JSON.stringify(a));
    if (await page.evaluate(() => rf.resets) === r0) fail('the next learner got the same runner frame');
    if (b.out !== 'False\n') fail("one learner's Python changed what the next learner's Python sees: " + JSON.stringify(b));
    notes.push(`module state within one learner's runs: ${same.out.trim() === 'True' ? 'carries over (as before the frame)' : 'fresh'}`);
    const mid = page.evaluate(() => runPy('import time\ntime.sleep(2)\nprint("finished")\n').then(v => ({ v }), e => ({ err: e.message })));
    await sleep(500);
    await page.evaluate(() => lrSetSession('sandbox-learner-c'));
    const m = await mid;
    if (!m.err || !/Another learner/.test(m.err)) fail('a result that finished after the learner changed was kept: ' + JSON.stringify(m));
    await page.evaluate(w => lrSetSession(w || ''), whoBefore);
  }

  // 8. limits and cancel
  say(name, 'part 8');
  {
    const tick = () => page.evaluate(() => { window.__ticks = 0; window.__tk = setInterval(() => window.__ticks++, 100); });
    const ticks = () => page.evaluate(() => { clearInterval(window.__tk); return window.__ticks; });
    await tick();
    let t0 = Date.now();
    const loop = await run('while True:\n    pass\n');
    const ms = Date.now() - t0, n = await ticks();
    if (loop.errorType !== 'TimeLimitError') fail('an endless loop did not stop with the time limit: ' + JSON.stringify(loop));
    if (ms > 9000) fail(`an endless loop took ${ms} ms to stop`);
    if (n < ms / 100 * 0.5) fail(`the page froze while Python looped (${n} of ~${Math.round(ms / 100)} timer ticks)`);
    const tl = await trace('i = 0\nwhile True:\n    i = i + 1\n');
    if (!/600 steps/.test(tl.steps[tl.steps.length - 1].error || '')) fail('an endless loop in a recording did not stop at 600 steps');
    const rec = await run('def f(n):\n    return f(n + 1)\nf(0)\n');
    if (!rec.error) fail('endless recursion gave no error');
    for (const [label, code] of [['a huge string', "x = 'a' * (10 ** 9)\nprint(len(x))\n"], ['a huge list', 'x = [0] * (10 ** 9)\nprint(len(x))\n'],
      ['a growing list', 'l = []\nwhile True:\n    l.append([0] * 100000)\n'], ['a huge range', 'x = [i for i in range(10 ** 9)]\n'],
      ['doubling text', "s = 'ab'\nwhile True:\n    s = s + s\n"]]) {
      t0 = Date.now(); say(name, label);
      const r = await run(code).catch(e => ({ error: 'rejected: ' + e.message }));
      if (r.errorType !== 'MemoryError') fail(`${label} did not stop with a MemoryError before filling the memory: ${JSON.stringify(r).slice(0, 160)}`);
      notes.push(`${label}: ${String(r.errorType || '')} ${String(r.error).slice(0, 60)} in ${Date.now() - t0} ms`);
      if (Date.now() - t0 > 16000) fail(`${label} took ${Date.now() - t0} ms to end`);
      const again = await run('print(1)');
      if (again.out !== '1\n') fail(`after ${label} Python did not run again: ${JSON.stringify(again)}`);
    }
    say(name, 'flood');
    const fl = await run("while True:\n    print('x' * 1000)\n");
    if (fl.errorType !== 'OutputLimit' || fl.out.length > 100000) fail('an output flood was not stopped at 100,000 characters: ' + fl.errorType + ' ' + fl.out.length);
    say(name, 'trace flood');
    const ft = await trace("for i in range(500):\n    print('y' * 1000)\n");
    const lt = ft.steps[ft.steps.length - 1];
    if (lt.errorType !== 'OutputLimit' || lt.out.length > 20000) fail('an output flood in a recording was not stopped at 20,000 characters');
    say(name, 'big trace');
    // (only a summary comes back to this test: copying the recording out of the browser is slow in WebKit)
    const big = await page.evaluate(() => tracePy('x = list(range(5000))\nfor i in range(590):\n    y = i\n', []).then(t => ({ steps: t.steps.map(() => 0), last: { errorType: t.steps[t.steps.length - 1].errorType } })));
    const lb = big.last;
    if (lb.errorType !== 'TraceLimit') fail('a recording too large to show was not stopped: ' + (lb.errorType || 'no error') + ', ' + big.steps.length + ' steps');
    say(name, 'cancel');
    // cancel: ends at once, the frame is gone, nothing answers afterwards
    await page.evaluate(() => { window.__rfMsgs = 0; });
    const job = page.evaluate(() => { window.__c = runPy('while True:\n    pass\n'); return null; });
    await job; await sleep(400);
    say(name, 'cancel: job started');
    t0 = Date.now();
    const c = await page.evaluate(async () => { pyCancel(); const v = await window.__c; return { v, frames: document.querySelectorAll('iframe.lr-runframe').length, msgs: window.__rfMsgs }; });
    if (c.v.errorType !== 'Cancelled' || Date.now() - t0 > 1500) fail('a cancel did not end the run at once: ' + JSON.stringify(c));
    say(name, 'cancel: done', JSON.stringify(c).slice(0, 120));
    if (c.frames) fail('the runner frame stayed after a cancel');
    const m0 = await page.evaluate(() => window.__rfMsgs);
    await sleep(5000);
    if (await page.evaluate(() => window.__rfMsgs) !== m0) fail('something answered after the cancel');
    const after = await run('print(2)');
    if (after.out !== '2\n') fail('Python did not run after a cancel');
    say(name, 'judge loop');
    // the judge: an endless loop hits the limit, the page stays responsive, the judge works again
    await tick();
    t0 = Date.now();
    const jl = await page.evaluate(async () => { const p = window.LR_I150.problems[0]; return window.LR_I150.judge(p, 'while True:\n    pass\n' + p.py, p.tests.slice(0, 1)); });
    const jms = Date.now() - t0, jn = await ticks();
    if (jl.limit === undefined && !jl.load) fail('an endless loop in the judge did not hit the time limit: ' + JSON.stringify(jl).slice(0, 160));
    if (jn < jms / 100 * 0.5) fail(`the page froze while the judge looped (${jn} ticks in ${jms} ms)`);
    say(name, 'judge flood');
    const jf = await page.evaluate(async () => { const p = window.LR_I150.problems[0]; return window.LR_I150.judge(p, "for _ in range(10 ** 6):\n    print('z' * 1000)\n" + p.py, p.tests.slice(0, 1)); });
    notes.push('judge output flood: ' + JSON.stringify(jf).slice(0, 100));
    say(name, 'judge again');
    const jo = await page.evaluate(async () => { const p = window.LR_I150.problems[0]; const r = await window.LR_I150.judge(p, p.py, p.tests.slice(0, 2)); return (r.results || []).filter(x => x.ok).length; });
    if (jo !== 2) fail('the judge did not work again after its limit');
  }

  // 9. a frame that navigates itself away is closed and replaced
  say(name, 'part 9');
  {
    const before = await page.evaluate(() => rf.resets);
    await frameOf().evaluate((O) => { location.href = O + '/canary/nav'; }, ORIGIN).catch(() => {});
    await sleep(1500);
    if (await page.evaluate(() => rf.resets) === before) fail('a frame that navigated away was not closed');
    const r = await run('print(3)');
    if (r.out !== '3\n') fail('Python did not run after the frame was replaced');
  }

  const leaked = hits.filter(h => !h.startsWith('/canary/nav '));
  if (leaked.length) fail('requests reached the server from the sandbox: ' + leaked.join(', '));
  if (hits.some(h => /cookie-s3cret/.test(h))) fail('a request from the frame carried the site cookie: ' + hits.join(', '));
  if (outside.length) fail('requests left the site: ' + outside.slice(0, 5).join(', '));
  if (errors.length) fail('page errors: ' + errors.slice(0, 3).join(' | '));
  if (await page.evaluate(() => localStorage.getItem('lr.notes.sandbox-probe')) !== 'PRIVATE-NOTE') fail("the learner's data changed");
  await browser.close();
  return { bad, notes };
}

(async () => {
  const all = [];
  for (const e of ENGINES) {
    const t0 = Date.now();
    const { bad, notes } = await engine(e);
    console.log(`${e}: ${bad.length ? bad.length + ' problems' : 'ok'} (${Math.round((Date.now() - t0) / 1000)} s)`);
    notes.forEach(n => console.log(`  note: ${n}`));
    bad.forEach(b => console.log('  ' + b));
    all.push(...bad);
  }
  if (all.length) { console.log(`sandbox: ${all.length} problems`); process.exit(1); }
  console.log(`sandbox: learners' Python stays inside the frame in ${ENGINES.join(', ')}`);
})().catch(e => { console.error(e); process.exit(1); });
