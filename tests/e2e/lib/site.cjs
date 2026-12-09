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

module.exports = { ROOT, serve, context };
