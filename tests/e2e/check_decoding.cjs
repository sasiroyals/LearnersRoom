// Compressed page decoding in every browser engine (Phase 2 A8; audit findings LR2-PERF-001, LR2-PERF-002).
// tools/precompress.py builds the deploy folder with the .br and .gz copies; an HTTPS server answers with the
// hosting template's own viewer-request function (copied from infra/aws/learnersroom-hosting.yaml and run here), so
// each browser gets the copy its real Accept-Encoding asks for. Then the same page is forced as Brotli, gzip and
// plain. For each engine (BROWSERS=chromium,firefox,webkit) and each way:
//   - the page decodes to exactly the built index.html (Navigation Timing decodedBodySize = its size in bytes) and
//     the app starts (the learner menu is drawn);
//   - PGlite's pglite.data (also served pre-compressed) decodes and the SQL engine answers a query;
//   - the coding each browser asked for and the coding it got are reported.
const fs = require('fs');
const path = require('path');
const https = require('https');
const os = require('os');
const { execFileSync } = require('child_process');
const pw = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const DIST = fs.mkdtempSync(path.join(os.tmpdir(), 'lr-dist-'));
execFileSync('python3', [path.join(ROOT, 'tools', 'precompress.py'), '--out', DIST], { stdio: 'ignore' });
const KEY = path.join(DIST, 'k.pem'), CRT = path.join(DIST, 'c.pem');
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', KEY, '-out', CRT, '-days', '1', '-subj', '/CN=localhost'], { stdio: 'ignore' });

// the template's function, as deployed
const yaml = fs.readFileSync(path.join(ROOT, 'infra', 'aws', 'learnersroom-hosting.yaml'), 'utf8');
const code = yaml.split('FunctionCode: !Sub |')[1].split('\n\n')[0];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.data': 'application/octet-stream', '.json': 'application/json' };

(async () => {
  let mode = 'auto', host = '';
  const seen = [];
  const server = https.createServer({ key: fs.readFileSync(KEY), cert: fs.readFileSync(CRT) }, (req, res) => {
    const u = new URL(req.url, 'https://x');
    let uri = u.pathname === '/' ? '/index.html' : u.pathname;
    const ae = req.headers['accept-encoding'] || '';
    const fn = new Function('event', code.replace(/\$\{DomainName\}/g, host) + '\nreturn handler(event);');
    const out = fn({ request: { uri, querystring: {}, headers: { host: { value: req.headers.host }, 'accept-encoding': { value: ae } } } });
    let file = out.uri, enc = /\.br$/.test(file) ? 'br' : /\.gz$/.test(file) ? 'gzip' : '';
    const base = file.replace(/\.(br|gz)$/, '');
    if (mode !== 'auto' && fs.existsSync(path.join(DIST, base + '.br'))) { enc = mode === 'plain' ? '' : mode; file = base + (mode === 'br' ? '.br' : mode === 'gzip' ? '.gz' : ''); }
    const p = path.join(DIST, file);
    if (!p.startsWith(DIST) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
    if (fs.existsSync(path.join(DIST, base + '.br'))) seen.push({ uri: base, ae, enc: enc || 'none' });
    res.writeHead(200, Object.assign({ 'content-type': TYPES[path.extname(base)] || 'application/octet-stream', vary: 'Accept-Encoding' }, enc ? { 'content-encoding': enc } : {}));
    fs.createReadStream(p).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  host = `localhost:${server.address().port}`;
  const B = `https://${host}`;
  const size = fs.statSync(path.join(DIST, 'index.html')).size;
  const bad = [], rows = [];
  for (const name of (process.env.BROWSERS || 'chromium,firefox,webkit').split(',')) {
    const browser = await pw[name].launch();
    for (const m of ['auto', 'br', 'gzip', 'plain']) {
      mode = m; seen.length = 0;
      const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
      await ctx.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
      const page = await ctx.newPage();
      const errs = []; page.on('pageerror', e => errs.push(String(e)));
      const where = `${name} ${m}`;
      try {
        await page.goto(B + '/', { timeout: 60000 });
        await page.waitForSelector('#acct > *', { timeout: 60000 });
        const nav = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return n ? { decoded: n.decodedBodySize, encoded: n.encodedBodySize } : null; });
        await page.evaluate(() => lrNeed('sql'));   // the SQL bundle (b/), then its engine
        const x = await page.evaluate(() => window.LR_SQL.lab('', async db => (await db.query('select 41 + 1 as x')).rows[0].x));
        const html = seen.find(s => s.uri === '/index.html'), data = seen.find(s => /pglite\.data$/.test(s.uri));
        if (!nav || nav.decoded !== size) bad.push(`${where}: the page decoded to ${nav && nav.decoded} bytes, not ${size}`);
        if (x !== 42) bad.push(`${where}: the SQL engine answered ${x}`);
        if (!data) bad.push(`${where}: pglite.data was not fetched`);
        if (m === 'auto' && html && html.enc === 'none' && /br|gzip/.test(html.ae)) bad.push(`${where}: asked for ${html.ae} and got the plain page`);
        rows.push(`${where.padEnd(15)} asked "${html ? html.ae : '?'}" -> page ${html ? html.enc : '?'} (${nav ? nav.encoded.toLocaleString('en') : '?'} bytes on the wire, ${nav ? nav.decoded.toLocaleString('en') : '?'} decoded), pglite.data ${data ? data.enc : 'not fetched'}, SQL ${x}`);
      } catch (e) { bad.push(`${where}: ${e.message.split('\n')[0]}`); }
      errs.forEach(e => bad.push(`${where}: page error ${e}`));
      await ctx.close();
    }
    await browser.close();
  }
  server.close(); fs.rmSync(DIST, { recursive: true, force: true });
  console.log(rows.join('\n'));
  if (bad.length) { console.log('FAIL check_decoding\n  ' + bad.join('\n  ')); process.exit(1); }
  console.log('ok check_decoding: Brotli, gzip and plain pages and pglite.data decode and run in every engine');
})().catch(e => { console.log('FAIL check_decoding\n  ' + e.stack); process.exit(1); });
