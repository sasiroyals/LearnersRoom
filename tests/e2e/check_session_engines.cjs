// Sign-in survives a reload in every browser engine, with the real cookie (Phase 2 A7/A8, LR-SEC-003).
// check_accounts.cjs answers the site and the API with Playwright routes; WebKit does not store a cookie that a
// routed (fulfilled) response sets, so that harness cannot show WebKit's real cookie handling. Here nothing is routed:
// the browser goes through a local proxy to one HTTPS server that plays CloudFront for https://lr.test (the page,
// /config/accounts.json, and /api/* passed to the session Lambda), Cognito (auth.lr.test) and the API (api.lr.test),
// all backed by tests/e2e/accounts_backend.py (the real session and progress Lambdas). For each engine
// (BROWSERS=chromium,firefox,webkit):
//   - Continue with Google signs in; the refresh cookie lr_rt is HttpOnly, Secure, SameSite=Strict, host-only on
//     lr.test, Path=/api/v1/session; no token is kept in localStorage;
//   - a reload, and a second tab, are still signed in (the page gets new tokens from the cookie);
//   - a page on another site (https://evil.test) that posts to the refresh endpoint gets no tokens, and its request
//     reaches the server without the cookie;
//   - log out ends it: after a reload the learner is a guest and the refresh endpoint answers 401.
const fs = require('fs');
const os = require('os');
const net = require('net');
const path = require('path');
const http = require('http');
const https = require('https');
const { spawn, execFileSync } = require('child_process');
const pw = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'));
const CFG = { site: 'https://lr.test', authDomain: 'auth.lr.test', clientId: 'test-client', api: 'https://api.lr.test', session: '/api/v1/session' };
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'lr-sess-'));
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', TMP + '/k.pem', '-out', TMP + '/c.pem', '-days', '1', '-subj', '/CN=lr.test',
  '-addext', 'subjectAltName=DNS:lr.test,DNS:auth.lr.test,DNS:api.lr.test,DNS:evil.test'], { stdio: 'ignore' });
const BPORT = 8000 + Math.floor(Math.random() * 900);

(async () => {
  const backend = spawn('python3', [path.join(__dirname, 'accounts_backend.py'), String(BPORT)], { stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, no) => { backend.stdout.once('data', ok); backend.once('exit', c => no(new Error('backend exited ' + c))); });
  const refreshes = [];   // every refresh request: from which site, with or without the cookie
  const relay = (req, res, body) => {
    const headers = Object.assign({}, req.headers); delete headers.host;
    const r = http.request({ host: '127.0.0.1', port: BPORT, path: req.url, method: req.method, headers }, up => {
      const h = Object.assign({}, up.headers);
      // the session Lambda answers CORS only for the site; API Gateway's CORS does the rest (none for other sites)
      res.writeHead(up.statusCode, h); up.pipe(res);
    });
    r.end(body);
  };
  const front = https.createServer({ key: fs.readFileSync(TMP + '/k.pem'), cert: fs.readFileSync(TMP + '/c.pem') }, (req, res) => {
    const chunks = []; req.on('data', c => chunks.push(c)); req.on('end', () => {
      const body = Buffer.concat(chunks), host = (req.headers.host || '').split(':')[0], u = new URL(req.url, 'https://x');
      if (host === 'lr.test') {
        if (u.pathname.startsWith('/api/')) {
          if (u.pathname === '/api/v1/session/refresh') refreshes.push({ origin: req.headers.origin || '', cookie: /(^|;\s*)lr_rt=/.test(req.headers.cookie || '') });
          return relay(req, res, body);
        }
        if (u.pathname === '/config/accounts.json') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(CFG)); }
        if (u.pathname === '/' || u.pathname === '/index.html') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(html); }
        if (/^\/b\/[\w.-]+\.js$/.test(u.pathname) && fs.existsSync(path.join(ROOT, u.pathname))) { res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(fs.readFileSync(path.join(ROOT, u.pathname))); }   // the track bundles
        res.writeHead(404); return res.end();
      }
      if (host === 'auth.lr.test' || host === 'api.lr.test') return relay(req, res, body);
      if (host === 'evil.test') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<!doctype html><title>another site</title>'); }
      res.writeHead(404); res.end();
    });
  });
  await new Promise(r => front.listen(0, '127.0.0.1', r));
  const proxy = http.createServer((req, res) => { res.writeHead(403); res.end(); });
  proxy.on('connect', (req, sock, head) => {
    const host = req.url.split(':')[0];
    if (!['lr.test', 'auth.lr.test', 'api.lr.test', 'evil.test'].includes(host)) { sock.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return; }
    const up = net.connect(front.address().port, '127.0.0.1', () => { sock.write('HTTP/1.1 200 Connection Established\r\n\r\n'); up.write(head); up.pipe(sock); sock.pipe(up); });
    up.on('error', () => sock.destroy()); sock.on('error', () => up.destroy());
  });
  await new Promise(r => proxy.listen(0, '127.0.0.1', r));
  const post = (p, form) => fetch(`http://127.0.0.1:${BPORT}${p}`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(form) });

  const bad = [], rows = [];
  for (const name of (process.env.BROWSERS || 'chromium,firefox,webkit').split(',')) {
    const browser = await pw[name].launch({ proxy: { server: `http://127.0.0.1:${proxy.address().port}` } });
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
    const tag = m => bad.push(`${name}: ${m}`);
    const errs = [];
    try {
      await post('/test/next', { json: JSON.stringify({ next: { sub: 'g-' + name, email: name + '@gmail.com', name: 'Learner ' + name } }) });
      const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); if (process.env.DEBUG) { p.on('console', m => console.log('console', m.text().slice(0, 200))); p.on('requestfailed', q => console.log('failed', q.url().slice(0, 100), q.failure().errorText)); }
      await p.goto('https://lr.test/#/login'); if (process.env.DEBUG) { await p.waitForTimeout(3000); console.log(await p.evaluate(async () => [location.href, document.querySelector('#au-google') && JSON.stringify(document.querySelector('#au-google').getBoundingClientRect()) + ' auth hidden=' + document.querySelector('#auth').hidden + ' body=' + document.body.className, await (await fetch('/config/accounts.json')).text()].join(' | '))); }
      await p.waitForSelector('#au-google:not([hidden])', { timeout: 30000 });
      await Promise.all([p.waitForURL(/^https:\/\/lr\.test\/(\?code=|#)/, { timeout: 30000 }), p.click('#au-google')]);
      await p.waitForSelector('#acct-btn', { timeout: 20000 });
      const c = (await ctx.cookies('https://lr.test/api/v1/session/refresh')).find(x => x.name === 'lr_rt');
      if (!c) tag('no lr_rt cookie after signing in');
      else if (!c.httpOnly || !c.secure || c.sameSite !== 'Strict' || c.path !== '/api/v1/session' || c.domain !== 'lr.test') tag('lr_rt is ' + JSON.stringify(c));
      const ls = await p.evaluate(() => JSON.stringify(Object.entries(localStorage)));
      if (/refresh_token|access_token|id_token|"h\.ey/.test(ls)) tag('a token is in localStorage');
      await p.reload(); const kept = await p.waitForSelector('#acct-btn', { timeout: 20000 }).then(() => true, () => false);
      if (!kept) tag('signed out by a reload');
      const p2 = await ctx.newPage(); await p2.goto('https://lr.test/');
      const tab2 = await p2.waitForSelector('#acct-btn', { timeout: 20000 }).then(() => true, () => false);
      if (!tab2) tag('a second tab is not signed in');
      // another site tries to use the cookie
      const before = refreshes.length;
      const ev = await ctx.newPage(); await ev.goto('https://evil.test/');
      const got = await ev.evaluate(async () => { try { const r = await fetch('https://lr.test/api/v1/session/refresh', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: '{}' }); return r.status + ' ' + (await r.text()).slice(0, 60); } catch (e) { return 'blocked: ' + e.message; } });
      const theirs = refreshes.slice(before).filter(r => r.origin === 'https://evil.test');
      if (/access_token/.test(got)) tag('another site got tokens: ' + got);
      if (theirs.some(r => r.cookie)) tag('another site\'s request carried the refresh cookie');
      // log out
      await p.bringToFront(); await p.click('#acct-btn');
      await Promise.all([p.waitForURL(/^https:\/\/lr\.test\//, { timeout: 30000 }), p.click('#acct-out')]);
      await p.waitForTimeout(800); await p.goto('https://lr.test/'); await p.waitForSelector('#acct [data-go="login"], #acct-btn', { timeout: 20000 });
      const guest = !(await p.$('#acct-btn'));
      const after = await p.evaluate(async () => (await fetch('/api/v1/session/refresh', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status);
      if (!guest) tag('still signed in after logging out');
      if (after !== 401) tag('the refresh endpoint answers ' + after + ' after logging out');
      rows.push(`${name.padEnd(9)} cookie ${c ? `HttpOnly=${c.httpOnly} Secure=${c.secure} SameSite=${c.sameSite} Path=${c.path} host=${c.domain}` : 'missing'}; reload ${kept ? 'signed in' : 'SIGNED OUT'}; 2nd tab ${tab2 ? 'signed in' : 'NOT'}; other site: "${got.slice(0, 40)}" (${theirs.length} reached the server, ${theirs.filter(r => r.cookie).length} with the cookie); after log-out: ${guest ? 'guest' : 'signed in'}, refresh ${after}`);
    } catch (e) { tag('the check stopped: ' + (process.env.DEBUG ? e.stack : e.message.split('\n')[0])); }
    errs.forEach(e => tag('page error ' + e));
    await browser.close();
  }
  proxy.close(); front.close(); backend.kill(); fs.rmSync(TMP, { recursive: true, force: true });
  console.log(rows.join('\n'));
  if (bad.length) { console.log('FAIL check_session_engines\n  ' + bad.join('\n  ')); process.exit(1); }
  console.log('ok check_session_engines: sign-in survives reloads and tabs, the cookie stays first-party, log-out ends it, in every engine');
})().catch(e => { console.log('FAIL check_session_engines\n  ' + e.stack); process.exit(1); });
