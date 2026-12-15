// Shared set-up for browser suites: serves the built site from the repository over http (so /assets works:
// PGlite for SQL), blocks web fonts, and serves Skulpt/Pyodide from SKULPT_DIR / PYODIDE_DIR when set (offline runs).
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm',
  '.json': 'application/json', '.txt': 'text/plain', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };

/* Phase 2 B4: with LR_CSP=1 every suite that serves the split site sends the live site's report-only content policy
   (read from infra/aws/learnersroom-hosting.yaml, accounts API off), and each violation the browser reports, in the
   page or in a worker, is appended to LR_CSP_LOG (default /tmp/lr-csp.log) as one JSON line. check_csp.cjs and
   run_all.cjs --csp use it; nothing is sent anywhere. */
const CSP_ON = !!process.env.LR_CSP;
const CSP_LOG = process.env.LR_CSP_LOG || '/tmp/lr-csp.log';
let cspPolicy = null;
function csp() {
  if (cspPolicy == null) {
    const t = fs.readFileSync(path.join(ROOT, 'infra', 'aws', 'learnersroom-hosting.yaml'), 'utf8');
    const m = /Header: Content-Security-Policy-Report-Only[\s\S]*?\n\s+- "(default-src[^"]+)"/.exec(t);
    if (!m) throw new Error('no report-only policy in the hosting template');
    cspPolicy = m[1];
  }
  return cspPolicy;
}
const cspHeaders = () => CSP_ON ? { 'content-security-policy-report-only': csp() } : {};
/* Phase 2B: the Python runner frame (assets/run/) is always served with the headers the hosting template prepares for
   it (RunFrameHeaders: enforced sandboxing policy, SAMEORIGIN framing, no referrer), so every suite that runs Python
   runs it under them. */
let runPolicy = null;
function runFrameHeaders() {
  if (runPolicy == null) {
    const t = fs.readFileSync(path.join(ROOT, 'infra', 'aws', 'learnersroom-hosting.yaml'), 'utf8');
    const block = t.slice(t.indexOf('  RunFrameHeaders:'));
    const m = /ContentSecurityPolicy: \{ ContentSecurityPolicy: "([^"]+)", Override: true \}/.exec(block);
    if (!m) throw new Error('no RunFrameHeaders policy in the hosting template');
    runPolicy = { 'content-security-policy': m[1], 'x-frame-options': 'SAMEORIGIN', 'referrer-policy': 'no-referrer',
      'x-content-type-options': 'nosniff', 'cross-origin-resource-policy': 'same-origin' };
  }
  return runPolicy;
}
const headersFor = file => /[\\/]assets[\\/]run[\\/]/.test(file) ? runFrameHeaders() : file.endsWith('.html') ? cspHeaders() : {};
function cspNote(where, text) {
  fs.appendFileSync(CSP_LOG, JSON.stringify({ suite: path.basename(process.argv[1] || ''), where, text: String(text).slice(0, 400) }) + '\n');
}

async function serve() {
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = path.join(ROOT, p === '/' ? 'index.html' : p);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', ...headersFor(file) });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  return { base: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

async function context(browser, opts = {}) {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', ...opts });
  if (CSP_ON) {
    await ctx.exposeBinding('__lrCspNote', (src, where, text) => cspNote(where, text));
    await ctx.addInitScript(() => document.addEventListener('securitypolicyviolation', e =>
      window.__lrCspNote(location.hash || '/', `${e.disposition} ${e.effectiveDirective} ${e.blockedURI} ${e.sourceFile}:${e.lineNumber} ${e.sample || ''}`)));
    const watch = p => p.on('worker', w => w.on('console', m => { if (/Content Security Policy/i.test(m.text())) cspNote('worker ' + w.url().slice(0, 80), m.text()); }));
    ctx.pages().forEach(watch);
    ctx.on('page', watch);
  }
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.route(/cdn\.jsdelivr\.net/, r => {
    const url = r.request().url(), name = url.split('/').pop().split('?')[0];
    const dir = /skulpt/.test(url) ? process.env.SKULPT_DIR : /pyodide/.test(url) ? process.env.PYODIDE_DIR : null;
    const file = dir && path.join(dir, name);
    if (file && fs.existsSync(file)) return r.fulfill({ path: file, contentType: TYPES[path.extname(file)] || 'application/octet-stream', headers: { 'access-control-allow-origin': '*' } });
    return r.abort();
  });
  return ctx;
}

/* The whole site as one page (python build.py --single): suites that load the page from a string (setContent, or a
   route that answers every request with the page) use it, so every track is there at once. Suites that serve the
   repository (serve()) get the real split site: the shell in index.html and the track bundles in b/, fetched as
   pages open. Built once per suite process. */
let single = null;
function singleHtml() {
  if (single == null) single = require('child_process').execFileSync('python3', [path.join(ROOT, 'build.py'), '--single', '--stdout'], { encoding: 'utf8', maxBuffer: 64 << 20 });
  return single;
}

/* The split site (index.html + the bundles in b/) answered from the repository on a made-up origin such as
   https://lr.test, for suites that need a fixed origin. Any path that is a file under b/ or assets/ is that file;
   everything else is the page (as when every request got the one-file page). */
function siteFile(url) {
  const p = decodeURIComponent(new URL(url).pathname);
  if (/^\/(b|p|assets)\//.test(p)) {
    const file = path.join(ROOT, p);
    if (file.startsWith(ROOT) && fs.existsSync(file) && fs.statSync(file).isFile()) return file;
  }
  return path.join(ROOT, 'index.html');
}
function fulfillSite(r) {
  const f = siteFile(r.request().url());
  return r.fulfill({ path: f, contentType: TYPES[path.extname(f)] || 'application/octet-stream', headers: headersFor(f) });
}
async function routeSite(target, origin) {
  await target.route(origin.replace(/\/$/, '') + '/**', fulfillSite);
}
/* every bundle fetched, for suites that drive a track's functions directly, those of the second manifest (Phase 2B: System Design's lesson bundles, 00c-loader.js lrMore) too */
const loadAll = page => page.evaluate(() => LR_BUNDLES ? lrMore().then(() => Promise.all(Object.keys(LR_BUNDLES).map(lrNeed))) : null);
/* in place of page.setContent(the one-file page): open the split site at https://lr.test/<hash> with every bundle */
async function openSite(page, hash = '', opts = {}) {
  await routeSite(page, 'https://lr.test');
  await page.goto('https://lr.test/' + hash);
  if (opts.all !== false) await loadAll(page);
}
/* the whole split site as text: index.html and every bundle (for checks that scan what the site ships) */
function siteText() {
  const dirs = ['b', 'p'].map(d => path.join(ROOT, d)).filter(d => fs.existsSync(d));   // p/: premium lessons (LR-SEC-004)
  return [path.join(ROOT, 'index.html'), ...dirs.flatMap(d => fs.readdirSync(d).sort().map(f => path.join(d, f)))].map(f => fs.readFileSync(f, 'utf8')).join('\n');
}

/* a value build.py generated, as the site ships it: src/js/gen/<module>.js holds `export const NAME = <JSON>;` (run
   python build.py first). esbuild reprints the bundles' code, so read the data here, not out of b/. */
function genValue(name) {
  const dir = path.join(ROOT, 'src', 'js', 'gen'), re = new RegExp('^export const ' + name + ' = (.*);$', 'm');
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.js')).sort()) {
    const m = re.exec(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (m) return JSON.parse(m[1]);
  }
  throw new Error(name + ' is not in src/js/gen (run python build.py)');
}

module.exports = { ROOT, TYPES, csp, runFrameHeaders, headersFor, CSP_LOG, serve, context, singleHtml, fulfillSite, routeSite, openSite, loadAll, siteText, genValue };
