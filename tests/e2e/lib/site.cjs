// Shared set-up for browser suites: serves the built site from the repository over http (so /assets works:
// PGlite for SQL), blocks web fonts, and serves Skulpt/Pyodide from SKULPT_DIR / PYODIDE_DIR when set (offline runs).
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm',
  '.json': 'application/json', '.txt': 'text/plain', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };

async function serve() {
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = path.join(ROOT, p === '/' ? 'index.html' : p);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  return { base: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

async function context(browser, opts = {}) {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', ...opts });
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
  if (/^\/(b|assets)\//.test(p)) {
    const file = path.join(ROOT, p);
    if (file.startsWith(ROOT) && fs.existsSync(file) && fs.statSync(file).isFile()) return file;
  }
  return path.join(ROOT, 'index.html');
}
function fulfillSite(r) {
  const f = siteFile(r.request().url());
  return r.fulfill({ path: f, contentType: TYPES[path.extname(f)] || 'application/octet-stream' });
}
async function routeSite(target, origin) {
  await target.route(origin.replace(/\/$/, '') + '/**', fulfillSite);
}
/* every bundle fetched, for suites that drive a track's functions directly rather than through its address */
const loadAll = page => page.evaluate(() => LR_BUNDLES ? Promise.all(Object.keys(LR_BUNDLES).map(lrNeed)) : null);
/* in place of page.setContent(the one-file page): open the split site at http://lr.test/<hash> with every bundle */
async function openSite(page, hash = '', opts = {}) {
  await routeSite(page, 'http://lr.test');
  await page.goto('http://lr.test/' + hash);
  if (opts.all !== false) await loadAll(page);
}
/* the whole split site as text: index.html and every bundle (for checks that scan what the site ships) */
function siteText() {
  const b = path.join(ROOT, 'b');
  return [path.join(ROOT, 'index.html'), ...(fs.existsSync(b) ? fs.readdirSync(b).sort().map(f => path.join(b, f)) : [])].map(f => fs.readFileSync(f, 'utf8')).join('\n');
}

module.exports = { ROOT, serve, context, singleHtml, fulfillSite, routeSite, openSite, loadAll, siteText };
